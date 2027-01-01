// The PC engine: v86 plus touch-friendly input.
import { V86 } from "../vendor/v86/libv86.mjs";
import { SCANCODES } from "./keys.js";

const V = "vendor/v86/";

export class PC {
  constructor(stage, boot, { state, onProgress, onReady, onError }) {
    this.stage = stage;
    this.screen = document.createElement("div");
    this.screen.className = "pc-screen";
    // v86 looks for a text <div> and a <canvas> in this order.
    this.screen.append(document.createElement("div"), document.createElement("canvas"));
    stage.append(this.screen);

    this.emu = new V86({
      wasm_path: V + "v86.wasm",
      bios: { url: V + "seabios.bin" },
      vga_bios: { url: V + "vgabios.bin" },
      memory_size: 64 * 1024 * 1024,
      vga_memory_size: 4 * 1024 * 1024,
      screen: { container: this.screen, use_graphical_text: true },
      disable_mouse: true, // gestures in input.js replace v86's own mouse code
      autostart: true,
      ...boot,
      ...(state ? { initial_state: { buffer: state } } : {}),
    });
    this.emu.add_listener("download-progress", p => onProgress?.(p));
    this.emu.add_listener("download-error", e => onError?.(`Could not download ${e.file_name || "a file"}.`));
    this.emu.add_listener("emulator-started", () => { onReady?.(); this.fit(); });
    this.emu.add_listener("screen-set-size", () => setTimeout(() => this.fit(), 0));

    this.buttons = [false, false, false];
    this.scale = 1;
    this.dx = this.dy = 0;
    this.mouseTimer = null;
    this.resize = new ResizeObserver(() => this.fit());
    this.resize.observe(stage);
  }

  fit() {
    const c = this.screen.querySelector("canvas");
    if (!c || !c.width) return;
    // Old PCs filled a 4:3 monitor whatever the resolution was.
    const box = this.stage.getBoundingClientRect();
    const h = Math.min(box.height, box.width * 3 / 4), w = h * 4 / 3;
    c.style.width = w + "px";
    c.style.height = h + "px";
    c.style.imageRendering = w / c.width >= 2 ? "pixelated" : "auto";
    this.scale = w / c.width;
  }

  // Old systems expect mouse reports at a steady, modest pace, like a real mouse sends them:
  // a burst crashes Windows 3.1. So send about 80 a second.
  move(dx, dy) {
    this.dx += dx / this.scale;
    this.dy += dy / this.scale;
    this.mouseTimer ??= setInterval(() => this.report(), 12);
  }
  report() {
    const far = Math.max(Math.abs(this.dx), Math.abs(this.dy));
    if (far < 1) { clearInterval(this.mouseTimer); this.mouseTimer = null; return; }
    const part = Math.min(1, Math.max(4, far / 3) / far);
    const x = this.dx * part, y = this.dy * part;
    this.dx -= x; this.dy -= y;
    this.emu.bus.send("mouse-delta", [x, -y]);
  }
  button(n, down) {
    if (Math.max(Math.abs(this.dx), Math.abs(this.dy)) >= 1) { // arrive before clicking
      this.emu.bus.send("mouse-delta", [this.dx, -this.dy]);
      this.dx = this.dy = 0;
    }
    this.buttons[n] = down;
    this.emu.bus.send("mouse-click", [...this.buttons]);
  }
  wheel(d) { this.emu.bus.send("mouse-wheel", [d, 0]); }
  key(code, down) {
    const c = SCANCODES[code];
    if (!c) return;
    const low = (c & 0xff) | (down ? 0 : 0x80);
    this.emu.keyboard_send_scancodes(c > 0xff ? [c >> 8, low] : [low]);
  }
  type(text) { return this.emu.keyboard_send_text(text, 15); }
  save() { return this.emu.save_state(); }
  restart() { this.emu.restart(); }
  pause() { return this.emu.stop(); }
  resume() { return this.emu.run(); }
  async destroy() {
    this.resize.disconnect();
    clearInterval(this.mouseTimer);
    try { await this.emu.destroy(); } catch { /* still loading */ }
    this.screen.remove();
  }
}
