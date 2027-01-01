import { CATALOG, GROUPS, MB } from "./catalog.js";
import { PC_KEYS, MAC_KEYS } from "./keys.js";
import { savedIds, saveState, loadState, dropState, installedIds, putDisk, getDisk, dropDisk } from "./store.js";
import { attachPointer } from "./input.js";
import { Frame } from "./frame.js";

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

let run = null;        // { os, machine, detach } while a computer is on
let ownDisk = null;    // the catalog entry made from the user's file
const held = new Set();

// ---- launcher ------------------------------------------------------------

async function drawShelves() {
  const [saved, installed] = await Promise.all([savedIds(), installedIds()]);
  $("shelves").replaceChildren(...GROUPS.map(group => {
    const list = CATALOG.filter(o => o.group === group).sort((a, b) => a.year - b.year);
    if (!list.length) return "";
    return el("section", { className: "shelf" }, el("h2", { textContent: group }),
      el("div", { className: "cards" }, ...list.map(os => {
        const shot = os.shot
          ? el("img", { className: "shot", src: os.shot, alt: "", loading: "lazy" })
          : el("span", { className: "shot blank", ariaHidden: "true", textContent: os.icon || os.name[0] });
        const tags = el("span", { className: "tags" }, el("span", { textContent: os.where === "offline" ? "Works offline" : installed.has(os.id) ? "Installed" : "Needs internet" }));
        if (saved.has(os.id)) tags.append(el("span", { className: "saved", textContent: "Saved" }));
        const card = el("button", { className: "card", onclick: () => { location.hash = os.id; } }, shot,
          el("span", { className: "text" },
            el("span", {}, el("span", { className: "year", textContent: os.year }), el("b", { textContent: os.name })),
            el("small", { textContent: os.blurb }), tags));
        card.dataset.os = os.id;
        return card;
      })));
  }));
}

// ---- switching computers on and off ---------------------------------------

const say = text => { $("status").textContent = text || ""; };
let flashTimer;
const flash = text => { say(text); clearTimeout(flashTimer); flashTimer = setTimeout(say, 1800); };

async function start(entry) {
  await stop();
  let os = entry;
  if (os.install) {
    const disk = await getDisk(os.id).catch(() => null);
    if (disk) os = { ...os, engine: "pc", installed: true, tip: "", boot: { [os.install.drive]: { buffer: disk } } };
  }
  $("home").hidden = true;
  $("player").hidden = false;
  $("title").textContent = os.name;
  $("stage").className = os.engine;
  $("site").hidden = !os.source;
  if (os.source) $("site").href = os.source;
  const pcLike = os.engine === "pc", hasKeys = os.engine !== "frame";
  for (const id of ["save", "forget"]) $(id).hidden = !pcLike || os.own;
  for (const id of ["kbd", "keys-toggle", "paste"]) $(id).hidden = !hasKeys;
  $("install").hidden = !os.install || os.installed;
  $("uninstall").hidden = !os.installed;
  drawStrip(pcLike ? PC_KEYS : MAC_KEYS);
  say(`Starting ${os.name}…`);

  const me = run = { os, machine: null, detach: () => {} };
  const on = {
    onReady: () => { if (run === me) { say(""); if (!me.ready) { me.ready = true; keepOffline(os, me); } } },
    onError: m => { if (run === me) { clearTimeout(slow); say(`${m} Check your internet connection, then tap More and Restart.`); } },
    onProgress: p => {
      if (run !== me || !p.lengthComputable || !p.total) return;
      say(`Loading ${os.name}… ${Math.round(100 * p.loaded / p.total)}%`);
    },
  };
  const slow = setTimeout(() => {
    if (run === me && $("status").textContent.startsWith("Starting"))
      say(`Still waiting for ${new URL(os.url || os.source || location.href, location.href).hostname}. If nothing appears, that site may be down or blocked.`);
  }, 25000);

  try {
    if (pcLike) {
      const state = os.own ? null : await loadState(os.id).catch(() => null);
      const { PC } = await import("./pc.js");
      if (run !== me) return;
      me.machine = new PC($("stage"), os.boot, { ...on, state });
      me.detach = attachPointer($("stage"), me.machine, os.speed);
    } else {
      me.machine = new Frame($("stage"), os, on);
    }
  } catch (e) {
    console.error(e);
    say(`Could not start ${os.name}: ${e.message}`);
  }
  me.slow = slow;
  if (!localStorage.seenHelp) { localStorage.seenHelp = "1"; help(); }
}

// Quietly fetch the rest of a bundled disk, so that it also works without internet.
async function keepOffline(os, me) {
  const disk = Object.values(os.boot || {}).find(d => d?.use_parts);
  if (!disk || !navigator.serviceWorker?.controller) return;
  const cut = disk.url.indexOf("/.") + 1, step = disk.fixed_chunk_size;
  for (let i = 0; i < disk.size && run === me; i += step) {
    const res = await fetch(`${disk.url.slice(0, cut)}${i}-${i + step}${disk.url.slice(cut)}`).catch(() => null);
    if (!res) return;
    await res.arrayBuffer();
  }
}

async function stop() {
  const was = run;
  run = null;
  if (!was) return;
  clearTimeout(was.slow);
  releaseHeld(was.machine);
  $("typing").blur();
  $("menu").hidden = true;
  was.detach();
  await was.machine?.destroy();
  $("stage").replaceChildren();
}

async function route() {
  const id = location.hash.slice(1);
  const os = id === "own-disk" ? ownDisk : CATALOG.find(o => o.id === id);
  if (os) return start(os);
  await stop();
  $("player").hidden = true;
  $("home").hidden = false;
  say("");
  drawShelves();
}

// ---- keyboard --------------------------------------------------------------

function releaseHeld(machine) {
  for (const code of held) machine?.key(code, false);
  held.clear();
  for (const b of $("strip").children) b.classList.remove("held");
}

function drawStrip(keys) {
  held.clear();
  $("strip").replaceChildren(...keys.map(k => {
    const b = el("button", { textContent: k.label });
    b.ariaLabel = k.name || k.label;
    b.addEventListener("click", () => {
      const m = run?.machine;
      if (!m) return;
      if (k.hold) {
        const down = !held.delete(k.code);
        if (down) held.add(k.code);
        b.classList.toggle("held", down);
        m.key(k.code, down);
      } else {
        m.key(k.code, true);
        setTimeout(() => { m.key(k.code, false); releaseHeld(m); }, 60);
      }
    });
    return b;
  }));
}

const typing = $("typing");
// On PCs v86 itself listens to this box. Macs get the letters through messages.
typing.addEventListener("input", e => {
  const mac = run?.os.engine === "mac";
  if (mac) {
    if (e.inputType === "deleteContentBackward") tapKey("Backspace");
    else if (e.inputType === "insertLineBreak") tapKey("Enter");
    else if (e.data) run.machine.type(e.data);
  }
  // Keep something in the box so that the Backspace key always has an effect.
  setTimeout(() => { typing.value = "  "; typing.setSelectionRange(2, 2); }, 0);
  if (held.size) setTimeout(() => releaseHeld(run?.machine), 90);
});
// Letters arrive through "input" above, which knows about capitals. Hide the raw key from v86 so it isn't typed twice.
for (const type of ["keydown", "keyup"]) typing.addEventListener(type, e => {
  if (run?.os.engine === "pc" && e.key?.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) e.stopPropagation();
});
typing.addEventListener("keydown", e => {
  if (run?.os.engine !== "mac" || !e.code || e.key === "Unidentified" || e.key.length === 1 || ["Backspace", "Enter"].includes(e.key)) return;
  e.preventDefault(); run.machine.key(e.code, true);
});
typing.addEventListener("keyup", e => {
  if (run?.os.engine === "mac" && e.code && e.key.length > 1 && !["Backspace", "Enter"].includes(e.key)) run.machine.key(e.code, false);
});
const tapKey = code => { const m = run.machine; m.key(code, true); setTimeout(() => m.key(code, false), 60); };

// A tap on a button must not take the focus away, or the iPad keyboard closes.
for (const id of ["kbd", "keys-toggle", "strip"]) for (const type of ["pointerdown", "mousedown"])
  $(id).addEventListener(type, e => e.preventDefault());
$("kbd").onclick = () => {
  if (document.activeElement === typing) return typing.blur();
  typing.value = "  ";
  typing.focus({ preventScroll: true });
};
typing.onfocus = () => $("kbd").setAttribute("aria-pressed", "true");
typing.onblur = () => $("kbd").setAttribute("aria-pressed", "false");

// The iPad keyboard covers the page instead of resizing it, so shrink the player to what is visible.
const vv = window.visualViewport;
const fitViewport = () => {
  $("player").style.setProperty("--vh", vv.height + "px");
  scrollTo(0, 0);
};
vv?.addEventListener("resize", fitViewport);

// ---- toolbar ---------------------------------------------------------------

$("back").onclick = () => { location.hash = ""; };
$("keys-toggle").onclick = () => {
  const show = $("strip").hidden;
  $("strip").hidden = !show;
  $("keys-toggle").setAttribute("aria-pressed", show);
  localStorage.strip = show ? "1" : "";
};
if (localStorage.strip) $("keys-toggle").click();

const toggleMenu = show => { $("menu").hidden = !show; $("more").setAttribute("aria-expanded", show); };
$("more").onclick = () => toggleMenu($("menu").hidden);
$("menu").addEventListener("click", () => toggleMenu(false));
$("stage").addEventListener("pointerdown", () => toggleMenu(false));

$("save").onclick = async () => {
  const me = run;
  if (!me?.machine?.save) return;
  say("Saving…");
  try {
    await saveState(me.os.id, await me.machine.save());
    flash("Saved. Next time it starts from here.");
  } catch (e) { flash(`Could not save: ${e.message}`); }
};
$("restart").onclick = () => { if (run?.machine) { if (run.os.engine === "pc") run.machine.restart(); else start(run.os); } };
const again = id => start(CATALOG.find(o => o.id === id));
$("forget").onclick = async () => { const id = run?.os.id; if (!id) return; await dropState(id).catch(() => {}); again(id); };
$("uninstall").onclick = async () => {
  const id = run?.os.id;
  if (!id) return;
  await stop();
  await Promise.all([dropState(id), dropDisk(id)]).catch(() => {});
  again(id);
};
$("install").onclick = () => {
  const { id, name, install } = run.os;
  const error = el("p", { className: "error" });
  const pick = el("input", { type: "file", hidden: true });
  pick.onchange = async () => {
    const file = pick.files[0];
    if (!file) return;
    if (file.size !== install.bytes) {
      error.textContent = `That is not the right file. Pick the one called ${install.file}.`;
      return;
    }
    try {
      await putDisk(id, await file.arrayBuffer());
      navigator.storage?.persist?.().catch(() => {});
    } catch (e) { error.textContent = `Could not store it: ${e.message}`; return; }
    $("dialog").close();
    again(id);
  };
  const size = install.bytes < 3 * MB ? "1.5 MB" : Math.round(install.bytes / 1e6) + " MB";
  show(`Install ${name}`,
    el("p", { textContent: "Installing gives you the trackpad, the special keys, saving and offline use. You do this once." }),
    el("ol", {},
      el("li", {}, el("a", { href: install.url, target: "_blank", rel: "noopener", textContent: `Download the disk (${size}, from copy.sh)` })),
      el("li", {}, "Come back here. ", el("label", { className: "button" }, `Choose ${install.file}`, pick))),
    error, el("p", { className: "note", textContent: "Windows is Microsoft’s. The disk stays on your device." }));
};
$("full").onclick = () => {
  const p = $("player");
  if (document.fullscreenElement) document.exitFullscreen();
  else if (p.requestFullscreen) p.requestFullscreen().catch(() => {});
  else flash("Add this page to your Home Screen for full screen.");
};
$("help").onclick = () => help();
$("paste").onclick = () => {
  const box = el("textarea", { ariaLabel: "Text to type" });
  show("Type some text", el("p", { textContent: "This is typed into the old computer as if you pressed the keys." }), box);
  $("dialog").addEventListener("close", () => { if (box.value) run?.machine.type(box.value); }, { once: true });
};

function show(title, ...body) {
  $("dialog-close").textContent = title.startsWith("Install") ? "Cancel" : "OK";
  $("dialog-title").textContent = title;
  $("dialog-body").replaceChildren(...body);
  if (!$("dialog").open) $("dialog").showModal();
}
function help() {
  const os = run?.os;
  if (!os) return;
  const li = (...x) => el("li", {}, ...x), b = t => el("b", { textContent: t });
  const body = [];
  if (os.tip) body.push(el("p", { textContent: os.tip }));
  if (os.engine === "pc") body.push(el("ul", {},
    li(b("Move the mouse: "), "slide one finger, like on a laptop trackpad."),
    li(b("Click: "), "tap. Tap twice to double-click."),
    li(b("Drag: "), "tap, then quickly touch again and slide."),
    li(b("Right-click: "), "tap with two fingers."),
    li(b("Keep your work: "), "tap Save. Otherwise changes are lost when you leave.")));
  if (os.install && !os.installed) body.push(el("p", { textContent: "Playing on an iPad? Tap “Install for touch” for a proper trackpad and keyboard." }));
  if (os.engine === "frame" && os.size) body.push(el("ul", {},
    li(b("Move and click: "), "slide to move the mouse, tap to click. Tapping also opens the keyboard."),
    li(b("Buttons in the way? "), "Tap “Hide UI” in the bottom corner.")));
  if (os.engine === "mac") body.push(el("ul", {},
    li(b("Click: "), "touch the screen directly. Tap twice to open something."),
    li(b("Menus: "), "keep your finger down, slide to an item, then let go.")));
  show(`Using ${os.name}`, ...body);
}

$("own-disk").onchange = e => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  const drive = { buffer: file };
  const boot = /\.iso$/i.test(file.name) ? { cdrom: drive, boot_order: 0x123 }
    : file.size <= 3 * MB ? { fda: drive } : { hda: drive };
  ownDisk = { id: "own-disk", own: true, name: file.name, engine: "pc", boot: { memory_size: 128 * MB, ...boot } };
  if (location.hash === "#own-disk") route(); else location.hash = "own-disk";
};

// Stop using the battery while the app is in the background.
document.addEventListener("visibilitychange", () => {
  const m = run?.machine;
  if (m) document.hidden ? m.pause() : m.resume();
});

addEventListener("hashchange", route);
route();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
window.retro = { get run() { return run; } }; // handy for debugging and tests
