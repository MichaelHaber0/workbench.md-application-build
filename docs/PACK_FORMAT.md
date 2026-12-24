# Part pack format, version 1

A pack is one JSON file with parts, devices, materials, drawing symbols and tests. It holds data only. It cannot carry scripts, and the program refuses a file that tries.

The working example is `examples/shape-memory.workbench-pack.json`. Open it with “Technology packs”, then “Open a pack file”. To write your own from parts you drew, use the “Make a pack” tab in the same window.

## Top level

| Key | Needed | Meaning |
| --- | --- | --- |
| `format` | yes | `"workbench-pack"` |
| `version` | yes | `1` |
| `id` | yes | 2 to 41 lowercase letters, digits or dashes |
| `name`, `author`, `license`, `description` | yes | Short texts |
| `rev` | yes | Whole number from 1. Raise it when you change the pack |
| `parts` | yes | 1 to 200 part definitions |
| `materials` | no | Extra materials: `name`, `density` in kg/m³, `color` as `#rrggbb`, `roughness`, `metalness`, `opacity` |
| `symbols` | no | Schematic symbols, each one SVG path |
| `presets` | no | Whole devices in the project format |
| `tests` | no | Checks that run before the pack is installed |
| `assets` | no | Triangle meshes used by the parts |

Any other key is an error.

## A part

| Key | Meaning |
| --- | --- |
| `id`, `rev`, `name`, `cat`, `fam`, `syn` | Identity and how it is found. A built-in id cannot be reused |
| `what`, `how` | One sentence on what it does, one on how |
| `cap` | `functional` (it calculates something), `mechanical` (shape, fit and mass) or `visual` |
| `lic`, `author`, `ev` | License, maker, and evidence: what is `documented`, `estimated`, `calculated`, `teaching` or `visual` |
| `params` | Settings: `k`, `label`, `dim`, `unit`, `v`, `min`, `max`, `opts`. Values are in SI units: metres, kelvin, ohms |
| `geo` | Bodies. Each has a material and a list of steps in millimetres: `box`, `cyl`, `sph`, `tube`, `tor`, `ext`, `rev`, `gear`, `bevel`, `rack`, `pulley`, `spring`, `thread`, `shell`, `sketch`, `mesh`. A step adds, cuts or keeps the overlap |
| `ports` | Where things join: `elec`, `data`, `shaft`, `gear`, `belt`, `thermal`, `fluid`, `optical`, `net`, `air`. `conn` names the connector family, plug or socket, and key |
| `frames` | Mounting points for mates |
| `rem` | Which way it comes off, with which tool |
| `sim` | The model: circuit elements, states, turning parts, heat, flow, decision blocks and readings |
| `faults` | What can go wrong and what that changes |

Numbers may be formulas, such as `"L-8"` or `"V(a,b)/R"`. They know the part's settings and a fixed list of functions. Nothing else can run.

## What is checked before anything is installed

1. The file is valid JSON, below 60 MB, and uses no reserved names.
2. Every id, unit, material, symbol, port and formula is valid. A formula that refers to itself is refused.
3. Every part builds to a closed solid within the size limits.
4. The pack's own tests run in the real simulator. One failed test stops the installation.

If anything fails, nothing is installed and the message says what to change.

## A test

```json
{ "id": "t1", "name": "The wire gets warm", "read": { "inst": "wire", "r": "T" }, "t": 5, "op": ">", "v": 330 }
```

`op` is `>`, `<`, `~` (within `tol`), `known` or `unknown`. `t` is the simulated time in seconds.
