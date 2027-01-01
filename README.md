# Retro Machines

Old operating systems that run in your browser. Made for the iPad; works on any computer too.
There is nothing to build: it is a folder of plain web files.

## Put it online (once, from the iPad)

GitHub can host it for free, but on a free account the repository must be **public**.

1. On github.com open this repository → **Settings** → scroll to the bottom → **Change visibility** → **Public**.
2. **Settings** → **Pages** → under *Branch* pick the branch with these files, keep `/ (root)`, tap **Save**.
3. Wait a few minutes and reload that page. It shows your address, like `https://<your name>.github.io/webEmulator/`.

To keep the repository private, host it with a service that can read private repositories, such as
Cloudflare Pages or Netlify: connect the repository, leave the build command empty, and publish the root folder.

## Install it on the iPad

Open your address in **Safari** → Share button → **Add to Home Screen**. It then opens full screen like an app.

## Use it

| To do this | Do this |
| --- | --- |
| Move the mouse | Slide one finger, like on a laptop trackpad |
| Click / double-click | Tap / tap twice |
| Drag | Tap, then touch again quickly and slide |
| Right-click | Tap with two fingers |
| Type | **Keyboard**. For Esc, Ctrl, arrows and F-keys: **Special keys** |
| Keep your work | **Save** (systems marked “Works offline” or “Installed”) |
| Start over | **More** → **Delete save and start fresh** |

On the Macs you touch things directly instead. Keep your finger down on a menu, slide to an item, then let go.

**Windows 1.0, 3.0 and 3.1:** tap **Install for touch** once. You download the disk from copy.sh and choose it in the
app. After that it has the trackpad, keyboard and saving, and works offline.

**“Works offline”** systems need internet the first time you open them, and work without it after that.

**Saves live in the browser.** Clearing Safari's website data deletes them.

## What is inside

| System | Where it runs | Where it comes from |
| --- | --- | --- |
| FreeDOS, ELKS, X on a Floppy, Damn Small Linux, Oberon, KolibriOS | In this app; files are in `images/` | Free software. Disk images from [copy.sh](https://copy.sh/v86/) |
| Windows 1.0, 3.0, 3.1, 98, 2000 | copy.sh's own page, shown inside the app | [copy.sh](https://copy.sh/v86/) |
| Mac System 1, 6, 7.5, Mac OS 8 | Infinite Mac, which offers embedding | [infinitemac.org](https://infinitemac.org) |
| TempleOS | TempleOS-Web's own page, shown inside the app | [ParkerrDev/TempleOS-Web](https://github.com/ParkerrDev/TempleOS-Web) |

Windows and Mac OS still belong to Microsoft and Apple. Their disks are **not** in this repository; please don't add them,
especially if it is public.

Source code for the bundled systems: [FreeDOS](https://www.freedos.org), [ELKS](https://github.com/ghaerr/elks),
[X on a Floppy](http://pupngo.dk/xwinflpy/xwoaf_rebuild.html), [Damn Small Linux](https://www.damnsmalllinux.org),
[Oberon](https://www.projectoberon.net), [KolibriOS](https://github.com/KolibriOS/kolibrios).
The emulator is [v86](https://github.com/copy/v86) 0.5.553 (BSD, `vendor/v86/LICENSE`) with SeaBIOS (LGPL, `vendor/v86/COPYING.LESSER`).

## For developers

- `js/catalog.js` lists the systems; add one there. `js/pc.js` runs v86, `js/frame.js` shows embedded sites, `js/input.js` handles touch.
- `images/state/*.zst` are snapshots taken after start-up, so systems open at once. They only work with the bundled v86
  version and the memory size in the catalog. After updating v86, retake them with `save_state()`.
- After changing anything in `vendor/` or `images/`, raise `VERSION` in `sw.js`, or devices keep the old files.
- To run locally: `python3 -m http.server`, then open `http://localhost:8000`.
