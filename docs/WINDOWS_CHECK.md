# Checking Workbench on a real Windows computer

These checks need Windows and a graphics card. They have **not** been done yet. Everything below is for a normal user account; nothing asks for administrator rights.

Needs Node.js 22 or newer and Git. In a terminal, in the project folder:

```bash
npm ci
```

```bash
npm run check
```

```bash
node scripts/package.mjs win
```

## 1. By hand

Copy `release/Workbench-1.0.0-win-x64` to a new folder with a space in its name, for example `D:\Try out\Workbench`. Turn the network off. Start `Workbench.exe` with a double-click. The program is not signed, so Windows may ask first.

- [ ] The window opens and the iPhone 15 study stands on the bench.
- [ ] **Take apart** works, and **Put everything back** in the Tray puts it together again.
- [ ] The pocket flashlight lights when you press **Run**.
- [ ] **Save a copy** saves, and the project is there after closing and starting again.
- [ ] All of this works with the network off.

## 2. By machine

```bash
node tests/gates/run.mjs --target win
```

Up to an hour. Leave the mouse and keyboard alone. The launch and package gates start the `Workbench.exe` you would ship. The other gates use a copy in `.wbtools/win-test/` that differs in one byte: a switch that lets a test answer the Save and Open windows. Results are in `evidence/gates/win/`.

## 3. Speed and the back glass

```bash
node tests/gates/pc-bench.mjs
```

About two minutes. Writes `evidence/pc/benchmark.json` and two pictures of the back glass, one of them straight from above. Drawn without a graphics card, dark dots and thin lines from the parts underneath still show through the glass in a few places: dots near the charging port, and thin upright lines when seen from above. If your two pictures have none, a real graphics card does not have this fault. It refuses to count a computer that draws without a graphics card.

## Before you publish results

Account names, home folders and the computer's name are taken out of the results. Pictures are not checked. Test profiles are kept in `C:\Users\Public\Workbench tests`, so pictures should show no account name, but look at each one first. The art scripts leave folder paths out of the `.blend` files they write. A `.blend` you save by hand in Blender holds your home folder's path.
