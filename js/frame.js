// Machines that run on another site, shown in an <iframe>.
const CHARS = {
  " ": "Space", "-": "Minus", "=": "Equal", "[": "BracketLeft", "]": "BracketRight", ";": "Semicolon",
  "'": "Quote", "`": "Backquote", "\\": "Backslash", ",": "Comma", ".": "Period", "/": "Slash", "\n": "Enter",
};
const SHIFTED = {
  "!": "1", "@": "2", "#": "3", $: "4", "%": "5", "^": "6", "&": "7", "*": "8", "(": "9", ")": "0", _: "-", "+": "=",
  "{": "[", "}": "]", ":": ";", '"': "'", "~": "`", "|": "\\", "<": ",", ">": ".", "?": "/",
};
const codeFor = ch => CHARS[ch] || (/[a-z]/.test(ch) ? "Key" + ch.toUpperCase() : /[0-9]/.test(ch) ? "Digit" + ch : null);
const wait = ms => new Promise(r => setTimeout(r, ms));

export class Frame {
  constructor(stage, os, { onReady, onError }) {
    this.stage = stage;
    this.size = os.size;
    this.origin = new URL(os.url).origin;
    this.el = document.createElement("iframe");
    this.el.src = os.url;
    this.el.title = os.name;
    this.el.allow = "cross-origin-isolated; fullscreen; autoplay; clipboard-read; clipboard-write; gamepad";
    this.onMessage = e => {
      if (e.source !== this.el.contentWindow || e.origin !== this.origin) return;
      if (e.data?.type === "emulator_loaded") onReady?.();
      if (e.data?.type === "emulator_error") onError?.(String(e.data.error));
    };
    addEventListener("message", this.onMessage);
    // Macs say when they are ready; other pages show their own loading screen.
    this.el.addEventListener("load", () => { if (os.engine !== "mac") onReady?.(); });
    stage.append(this.el);
    this.resize = new ResizeObserver(() => this.fit());
    this.resize.observe(stage);
    this.fit();
  }

  fit() {
    if (!this.size) { this.el.className = "frame-full"; return; }
    // The iframe's size is the Mac's screen size, so scale it with CSS instead.
    const [w, h] = this.size, box = this.stage.getBoundingClientRect();
    const s = Math.min(box.width / w, box.height / h);
    Object.assign(this.el.style, {
      width: w + "px", height: h + "px", transform: `scale(${s})`,
      left: (box.width - w * s) / 2 + "px", top: (box.height - h * s) / 2 + "px",
    });
  }

  post(msg) { this.el.contentWindow?.postMessage(msg, this.origin); }
  key(code, down) { this.post({ type: down ? "emulator_key_down" : "emulator_key_up", code }); }
  async type(text) {
    for (const raw of text) {
      let ch = raw, shift = false;
      if (SHIFTED[ch]) { ch = SHIFTED[ch]; shift = true; }
      else if (/[A-Z]/.test(ch)) { ch = ch.toLowerCase(); shift = true; }
      const code = codeFor(ch);
      if (!code) continue;
      if (shift) this.key("ShiftLeft", true);
      this.key(code, true); await wait(30); this.key(code, false);
      if (shift) this.key("ShiftLeft", false);
      await wait(15);
    }
  }
  pause() { this.post({ type: "emulator_pause" }); }
  resume() { this.post({ type: "emulator_unpause" }); }
  restart() { this.el.src = this.el.src; }
  destroy() { removeEventListener("message", this.onMessage); this.resize.disconnect(); this.el.remove(); }
}
