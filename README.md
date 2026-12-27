# WORKBENCH

A local, offline 3D engineering studio for Windows. Take devices apart and put them back together, build circuits and mechanisms from real parts, measure them, find faults, invent your own parts, and import real products from open sources. A learning mode starts at zero: fifteen hands-on lessons on the bench, fourteen repairs, and practice made from your own projects ([how it works](docs/LEARNING.md)). Built with Electron, React and Three.js. No account, key, subscription or telemetry.

![The phone study on the bench](docs/pictures/phone-open.jpg)

## Use it on Windows

Build the program (see below), then open `release/Workbench-1.2.0-win-x64/Workbench.exe`. Nothing is installed. The ZIP beside the folder holds the same files for moving it to another computer. [Getting started](docs/GETTING_STARTED.md) is one page.

The program works offline. It uses the internet for two things: updating itself when it opens, and “Import a real product” when you start an import.

**Updates.** Each time it opens, Workbench asks [the releases page](https://github.com/MichaelHaber0/workbench.md-application-build/releases) for the newest version. If there is one, a small window shows the download (about 14 MB), and the new version opens. “Open now” skips the waiting. Without internet, or if the answer takes longer than three seconds, the bench opens as it is. New versions are kept in `%APPDATA%\Workbench\versions`; the folder you unpacked stays unchanged. A version that does not start is dropped and the one before is used. You can turn updates off in Settings, or start once with `Workbench.exe --this-version` to use the version in the folder.

**Status.** The program is tested on Linux without a graphics card, and a copy of the Windows version is started there through Wine, without Chromium’s sandbox, which Wine cannot run. It has not been run on a real Windows computer yet. [Checking on Windows](docs/WINDOWS_CHECK.md) says how to do that. [docs/acceptance.json](docs/acceptance.json) holds the result of every release check, and what is still open.

## Build it from source

Needs Node 22 or newer.

```bash
npm ci
```

```bash
npm run package
```

## Publish a new version

1. Raise `version` in `package.json` and say what is new in `docs/news.json`.
2. Run the release check. It takes about an hour. Then commit and push.

   ```bash
   npm run verify:release
   ```

3. Put it on the releases page. Every Workbench from 1.1.0 on takes it the next time it opens. Needs the GitHub command line tool, signed in.

   ```bash
   npm run release -- --publish
   ```

Without `--publish` it only prepares the files. It refuses a version that did not pass the check, is not on `main`, or is not newer than the last one.

To work on it with live reload:

```bash
npm run dev
```

## Check it

Fast, a few seconds:

```bash
npm run check
```

Complete. It builds everything again and drives the finished program through all release gates, which takes about an hour:

```bash
npm run verify:release
```

## Read more

| Page | What it tells |
| --- | --- |
| [Getting started](docs/GETTING_STARTED.md) | One page for the first ten minutes |
| [Controls](docs/CONTROLS.md) | Mouse and keys |
| [What it can do](docs/CAPABILITIES.md) | Devices, models and file formats |
| [What it cannot do](docs/LIMITATIONS.md) | Simplifications and limits |
| [Importing real products](docs/IMPORT.md) | How it works, results, limits, privacy |
| [Numerical validation](docs/VALIDATION.md) | Results against hand calculations and ngspice |
| [Part packs](docs/PACK_FORMAT.md) | The file format, with an example in `examples/` |
| [Sources](docs/SOURCES.md), [credits and licenses](docs/CREDITS.md) | Where facts and components come from |
| [Progress](PROGRESS.md) | What is done and what is open |

## What is in the folders

| Folder | What it holds |
| --- | --- |
| `src/core` | Parts, assemblies, connections, geometry, units |
| `src/sim` | Circuit, motion, heat and fluid solving, and fault diagnosis |
| `src/content` | The part library, the devices, lessons, mystery repairs and sources |
| `src/import` | Finding a real product and rebuilding it from evidence |
| `src/io` | Import, export and part packs |
| `src/ui` | The program you see |
| `electron` | The desktop shell, safe file storage, updates and the only way to the internet |
| `art` | Scripts that draw the workbench and the workshop light in Blender |
| `tests` | Unit tests, numeric fixtures and gates that drive the finished app |
| `evidence` | Results of the last complete check |
| `WORKBENCH.md`, `IMPORT_TECHNOLOGY.md` | The briefs this is built from |

This project is not approved by or connected with Apple. The iPhone 15 study uses published sizes and public repair steps. Inner shapes are estimates.
