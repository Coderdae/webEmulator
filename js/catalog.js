// Every machine the launcher can start.
//
// engine "pc"    – runs here, on the bundled v86 emulator. `boot` is passed to v86.
// engine "mac"   – runs in an embedded Infinite Mac (infinitemac.org, made for embedding).
// engine "frame" – runs in another site's own web page, shown inside ours.
//
// `where`: "offline" = files are in this repo, "online" = streamed from the site in `source`.

const MB = 1024 * 1024;

const mac = (disk, machine, extra = "") =>
  `https://infinitemac.org/embed?disk=${encodeURIComponent(disk)}&machine=${encodeURIComponent(machine)}` +
  `&infinite_hd=true${extra}`;

// copy.sh runs the same emulator as this app and hosts these Windows disks itself.
// The disks belong to Microsoft, so they are not copied into this project.
const win = profile => `https://copy.sh/v86/?profile=${profile}&theatre=1`;

// A big disk cut into 1 MB pieces, fetched only when the old computer reads them.
const pieces = (url, size) => ({ url, size, async: true, fixed_chunk_size: MB, use_parts: true });
// A snapshot taken after start-up, so the machine opens at its desktop.
const snapshot = id => ({ url: `images/state/${id}.bin.zst` });

export const GROUPS = ["Windows", "Mac", "Linux", "DOS", "Unusual"];

export const CATALOG = [
  // ---- Windows ----
  {
    id: "windows1", group: "Windows", name: "Windows 1.0", year: 1985, engine: "frame", where: "online",
    blurb: "Microsoft’s first Windows. Try Reversi, Paint and the clock.",
    url: win("windows1"), size: [640, 480], tip: "To start a program, open its .EXE file.",
    install: { url: "https://i.copy.sh/windows101.img", file: "windows101.img", bytes: 1474560, drive: "fda" },
    source: "https://copy.sh/v86/?profile=windows1",
  },
  {
    id: "windows30", group: "Windows", name: "Windows 3.0", year: 1990, engine: "frame", where: "online",
    blurb: "The one that made Windows popular, with Solitaire and more games.",
    url: win("windows30"), size: [640, 480],
    install: { url: "https://i.copy.sh/windows30.img", file: "windows30.img", bytes: 25165824, drive: "hda" },
    source: "https://copy.sh/v86/?profile=windows30",
  },
  {
    id: "windows31", group: "Windows", name: "Windows 3.1", year: 1992, engine: "frame", where: "online",
    blurb: "Program Manager, Minesweeper and the famous start-up chime.",
    url: win("windows31"), size: [1024, 768], speed: 0.8, // it speeds the mouse up by itself
    install: { url: "https://i.copy.sh/win31.img", file: "win31.img", bytes: 34463744, drive: "hda" },
    source: "https://copy.sh/v86/?profile=windows31",
  },
  {
    id: "windows98", group: "Windows", name: "Windows 98", year: 1998, engine: "frame", where: "online",
    blurb: "Opens straight to the desktop, with Internet Explorer and the desktop sheep.",
    url: win("windows98"), size: [640, 480],
    source: "https://copy.sh/v86/?profile=windows98",
  },
  {
    id: "windows2000", group: "Windows", name: "Windows 2000", year: 2000, engine: "frame", where: "online",
    blurb: "Opens straight to a desktop full of programs. The heaviest one here.",
    url: win("windows2000"), size: [1024, 768],
    source: "https://copy.sh/v86/?profile=windows2000",
  },
  // ---- Linux ----
  {
    id: "elks", group: "Linux", name: "ELKS", year: 1995, engine: "pc", where: "offline",
    blurb: "Linux shrunk to fit 1980s PCs. Text only.",
    boot: { hda: pieces("images/elks/.img.zst", 32514048), initial_state: snapshot("elks"), memory_size: 16 * MB },
    tip: "Type a command and press Enter. Try: advent, matrix or ls.",
    source: "https://github.com/ghaerr/elks",
  },
  {
    id: "xwoaf", group: "Linux", name: "X on a Floppy", year: 1999, engine: "pc", where: "offline",
    blurb: "A whole Linux 2.2 desktop that once fitted on about a floppy disk.",
    boot: {
      cdrom: { url: "images/xwoaf_rebuild4.iso" }, initial_state: snapshot("xwoaf"),
      net_device: { type: "ne2k", relay_url: "fetch" },
    },
    tip: "If it ever asks you to log in: the name is root, the password is xwoaf, then type: cd /;startx",
    source: "http://pupngo.dk/xwinflpy/xwoaf_rebuild.html",
  },
  {
    id: "dsl", group: "Linux", name: "Damn Small Linux", year: 2005, engine: "pc", where: "offline",
    blurb: "A full desktop in 50 MB: browser, music player, paint and games.",
    boot: { cdrom: pieces("images/dsl/.iso", 52824064), initial_state: snapshot("dsl"), memory_size: 128 * MB },
    tip: "Right-click the empty desktop (tap with two fingers) for the menu.",
    source: "https://www.damnsmalllinux.org",
  },
  // ---- DOS ----
  {
    id: "freedos", group: "DOS", name: "FreeDOS", year: 1998, engine: "pc", where: "offline",
    blurb: "A free twin of MS-DOS, with a few small games.",
    boot: { fda: { url: "images/freedos722.img" } },
    tip: "Type a command and press Enter. Try: tetris, snake, invaders or dir.",
    source: "https://www.freedos.org",
  },
  // ---- Mac ----
  {
    id: "mac-system1", group: "Mac", name: "Mac System 1.0", year: 1984, engine: "mac", where: "online",
    blurb: "The very first Macintosh, in black and white.",
    url: mac("System 1.0", "Mac 128K").replace("&infinite_hd=true", ""), size: [512, 342],
    tip: "Menus only stay open while you hold: touch the menu, slide to an item, let go.",
    source: "https://infinitemac.org",
  },
  {
    id: "mac-system6", group: "Mac", name: "Mac System 6", year: 1988, engine: "mac", where: "online",
    blurb: "The classic 80s Mac desktop, with games and apps on the Infinite HD disk.",
    url: mac("System 6.0.8", "Mac Plus"), size: [512, 342],
    tip: "Open the “Infinite HD” disk for games and apps.",
    source: "https://infinitemac.org",
  },
  {
    id: "mac-system7", group: "Mac", name: "Mac System 7.5", year: 1994, engine: "mac", where: "online",
    blurb: "Colour Macs of the 90s. The best all-rounder for old Mac games.",
    url: mac("System 7.5.3", "Quadra 650"), size: [640, 480],
    tip: "Open the “Infinite HD” disk for games and apps.",
    source: "https://infinitemac.org",
  },
  {
    id: "mac-os8", group: "Mac", name: "Mac OS 8", year: 1997, engine: "mac", where: "online",
    blurb: "The grey “Platinum” look, from the first iMac days.",
    url: mac("Mac OS 8.1", "Quadra 650"), size: [800, 600],
    tip: "Open the “Infinite HD” disk for games and apps.",
    source: "https://infinitemac.org",
  },
  // ---- Unusual ----
  {
    id: "oberon", group: "Unusual", name: "Oberon", year: 1987, engine: "pc", where: "offline",
    blurb: "From the inventor of Pascal. Any word on the screen can be a command.",
    boot: { hda: pieces("images/oberon/.img.zst", 25165824), initial_state: snapshot("oberon") },
    tip: "Commands look like “System.Directory”. Oberon expects a three-button mouse: tap = left, two-finger tap = right, three-finger tap = middle. Middle runs a command.",
    source: "https://www.projectoberon.net",
  },
  {
    id: "kolibrios", group: "Unusual", name: "KolibriOS", year: 2004, engine: "pc", where: "offline",
    blurb: "A complete desktop with dozens of games and apps on one floppy disk.",
    boot: { fda: { url: "images/kolibri.img" }, initial_state: snapshot("kolibri") },
    source: "https://kolibrios.org",
  },
  {
    id: "templeos", group: "Unusual", name: "TempleOS", year: 2013, engine: "frame", where: "online",
    blurb: "Terry Davis’s one-man, 16-colour operating system, with its own language and games.",
    url: "https://templeosweb.netlify.app/",
    tip: "This one brings its own on-screen joystick and keyboard.",
    source: "https://github.com/ParkerrDev/TempleOS-Web",
  },
];

for (const os of CATALOG) if (os.id !== "templeos") os.shot = `shots/${os.id}.webp`;

export { MB };
