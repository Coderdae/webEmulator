// Keyboard scan codes (PC “set 1”) by the browser's name for each key.
export const SCANCODES = {
  Escape: 0x01, Backspace: 0x0e, Tab: 0x0f, Enter: 0x1c, ControlLeft: 0x1d, ShiftLeft: 0x2a,
  AltLeft: 0x38, Space: 0x39, KeyC: 0x2e, Delete: 0xe053, MetaLeft: 0xe05b,
  ArrowUp: 0xe048, ArrowLeft: 0xe04b, ArrowRight: 0xe04d, ArrowDown: 0xe050,
  Home: 0xe047, End: 0xe04f, PageUp: 0xe049, PageDown: 0xe051,
  F1: 0x3b, F2: 0x3c, F3: 0x3d, F4: 0x3e, F5: 0x3f, F6: 0x40,
  F7: 0x41, F8: 0x42, F9: 0x43, F10: 0x44, F11: 0x57, F12: 0x58,
};

// The strip of keys an iPad keyboard does not have. `hold` keys latch until the next key.
const arrows = [
  { code: "ArrowLeft", label: "←", name: "Left" }, { code: "ArrowUp", label: "↑", name: "Up" },
  { code: "ArrowDown", label: "↓", name: "Down" }, { code: "ArrowRight", label: "→", name: "Right" },
];
export const PC_KEYS = [
  { code: "Escape", label: "Esc" }, { code: "Tab", label: "Tab" },
  { code: "ControlLeft", label: "Ctrl", hold: true }, { code: "AltLeft", label: "Alt", hold: true },
  { code: "ShiftLeft", label: "Shift", hold: true }, { code: "MetaLeft", label: "Win", hold: true },
  ...arrows, { code: "Enter", label: "Enter" }, { code: "Space", label: "Space" }, { code: "Delete", label: "Del" },
  { code: "PageUp", label: "PgUp" }, { code: "PageDown", label: "PgDn" }, { code: "Home", label: "Home" }, { code: "End", label: "End" },
  ...Array.from({ length: 12 }, (_, i) => ({ code: `F${i + 1}`, label: `F${i + 1}` })),
];
export const MAC_KEYS = [
  { code: "Escape", label: "Esc" }, { code: "Tab", label: "Tab" },
  { code: "MetaLeft", label: "⌘", name: "Command", hold: true }, { code: "AltLeft", label: "Option", hold: true },
  { code: "ControlLeft", label: "Ctrl", hold: true }, { code: "ShiftLeft", label: "Shift", hold: true },
  ...arrows, { code: "Enter", label: "Return" }, { code: "Space", label: "Space" }, { code: "Backspace", label: "Delete" },
];
