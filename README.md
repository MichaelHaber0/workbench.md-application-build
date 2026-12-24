# WORKBENCH

A local, offline 3D engineering studio for Windows. Take devices apart and put them back together, build circuits and mechanisms from real parts, measure them, find faults, and invent your own parts. Built with Electron, React and Three.js. No account, key, subscription, telemetry or internet connection is needed to run it.

**Status: in progress.** The app runs and is being tested gate by gate. It is not a finished release. The Windows build has not been run on a real Windows computer yet.

## Run it from source

Needs Node 22 or newer.

```bash
npm ci
```

```bash
npm run dev
```

## Check it

```bash
npm run check
```

## What is here

| Folder | What it holds |
| --- | --- |
| `src/core` | Parts, assemblies, connections, geometry, units |
| `src/sim` | Circuit, motion, heat and fluid solving, and fault diagnosis |
| `src/content` | The part library, the devices, lessons, mystery repairs and sources |
| `src/io` | Import, export and part packs |
| `src/ui` | The program you see |
| `electron` | The desktop shell and safe file storage |
| `tests` | Unit tests, numeric fixtures and tests that drive the finished app |
| `WORKBENCH.md` | The full brief this is built from |

This project is not approved by or connected with Apple. The iPhone 15 study uses published sizes and public repair steps. Inner shapes are estimates.
