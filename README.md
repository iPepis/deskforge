<p align="center">
  <img src="icon.svg" width="128" height="128" alt="DeskForge logo">
</p>

<h1 align="center">DeskForge</h1>

<p align="center">Custom desk organizers for FDM 3D printers, generated in your browser.</p>

A single-page web app that generates custom desk organizers for FDM 3D printers. Paint compartments on a top-down plan, set sizes in millimetres, add wall patterns, split the design into parts that slide together, and download print-ready STL files.

No install, no server, no build step needed to use it: open `index.html` in a browser.

## Features

The app has two versions, chosen in step 1.

**Simple**
- **Paint-to-design layout.** Up to 8 × 6 squares. Squares that touch and share a compartment join into one pocket. Empty squares give L-shapes and other outlines.
- **Per-compartment wall height.** A tall pen cup can sit next to a shallow tray.
- **Real-world sizing.** Set the overall footprint, or the inside size of each column and row so your things fit.
- **Printer-aware.** Choose build plate size, nozzle (0.4 / 0.6 / 0.8 mm), wall thickness in whole extrusion lines, floor thickness and material.
- **Automatic splitting.** An organizer too big for the plate gets cuts so every part fits.
- **Four starting templates.** Everyday, Phone dock, Drawer tray, Corner.

**Advanced** adds:
- **Split into parts.** Cut along any wall segment, including partway or around a corner.
- **Slide-together connectors.** Every cut gets T-shaped tabs and matching slots, with a Tight, Normal or Loose fit.
- **Tabs and pockets on outside walls,** so a part you design later can connect to one you already printed.
- **Print one part at a time.** Each part has its own download.
- **Wall patterns.** Hexagon holes for the whole project, or for single walls you pick on the plan, each with its own start height.

Everywhere:
- **Support-free by construction.** Walls and connectors are vertical prisms, and hexagon holes have flat tops that print as short bridges.
- **Watertight meshes.** Every edge is shared by exactly two triangles, and each part is one solid.
- **Estimates.** Filament weight and length, and a rough print time.

Switching from Advanced to Simple keeps cuts, connectors and patterns saved but leaves them out of the model. They come back when you switch to Advanced again.

## Using it

1. Open `index.html` (or host it, see below).
2. Pick **Simple** or **Advanced**, then a starting layout.
3. In step 2, choose a compartment and tap or drag on the plan to paint it. Adjust its name and wall height.
4. Set the sizes and match your printer. In Advanced, also set up parts and wall patterns (see below).
5. Press **Download all parts**, or the **Download** button next to a single part. You get a zip containing the STL file(s) and `print-notes.txt` with the settings.

### Splitting into parts (Advanced)

Switch step 2 to **Split into parts**. It has three tools:

| Tool | What it does |
| --- | --- |
| **Cut** | Tap or drag along the wall between two squares to cut it. A cut makes a new part once it runs from one outside edge to another, or all the way around a group of squares. An unfinished cut shows in yellow. Tap a cut again to remove it. |
| **Add tab** | Tap an outside wall to add a T-shaped tab that sticks out. |
| **Add pocket** | Tap an outside wall to add a T-shaped slot that a tab slides into. |

The preview's **Apart** and **Assembled** buttons show how the parts fit together.

**Assembly:** stand the part with the tabs on the desk and lower the other part onto it from above. If the parts bind, choose a looser fit or check for elephant's foot on the first layer.

### Connecting a part you make later

All connectors are the same size and are centred on their pocket's wall (two connectors on walls longer than about 52 mm). A new part fits an old one when:

- the facing walls are the same length, and
- one wall has a tab and the other has a pocket.

`print-notes.txt` lists every outside connector with its wall, pocket length and distance from the inside corner, so you can match it later.

### Wall patterns (Advanced)

**For the whole project:** step 4, **Wall pattern**, sets the pattern for every box and the hole size (Small 6 mm, Medium 9 mm or Large 12 mm across the flats). These holes start 5 mm above the floor and stop 4 mm below the rim. A wall shared by two boxes gets holes when both boxes would.

**For single walls:** select a box in step 2 and choose **This box only** under *Wall pattern for this box*.

1. Pick a pattern from its dropdown (Solid keeps a wall closed when the project uses holes).
2. Set **Holes start above the floor**, from 2 to 80 mm.
3. Tap walls of that box on the plan, or drag along several. Tap a wall again with the same settings to set it back to the project pattern.

Notes:
- The lowest row of holes sits exactly at the start height; any spare room is left at the top.
- If a picked wall is too low for holes at the chosen start, they drop to 2 mm above the floor so the pattern reaches as low as it can. If even that doesn't fit, the wall stays solid and the editor says so.
- Where a box spans several squares, the pattern runs continuously along its walls.
- Walls along cuts and walls carrying a connector stay solid.

### Suggested print settings

| Setting | Value |
| --- | --- |
| Layer height | Half the nozzle diameter (0.2 mm for a 0.4 mm nozzle) |
| Perimeters | At least the number of wall lines chosen in the app (default 3) |
| Supports | None |
| Brim | None |
| Orientation | Upright, as exported |

## Hosting on GitHub Pages

1. Push this folder to a GitHub repository.
2. In the repository, go to **Settings → Pages**.
3. Under **Source**, choose **Deploy from a branch**, select `main` and `/ (root)`.
4. The app will be live at `https://<your-username>.github.io/<repository-name>/`.

## Project files

| File | Purpose |
| --- | --- |
| `index.html` | The finished app. This is the only file needed to run it. |
| `icon.svg`, `icon.png` | The DeskForge logo, as a vector and as a 512 px image. |
| `LICENSE` | PolyForm Noncommercial License 1.0.0. |
| `index.src.html` | Page template: markup, styles and UI code. |
| `gen.js` | Geometry, wall patterns, part splitting, connectors, binary STL writer and zip writer. Pure functions, no DOM. |
| `build.js` | Inlines `gen.js` into the template to produce `index.html`. |
| `test.js` | Checks single-piece meshes are watertight and volumes are correct. |
| `test-parts.js` | Checks split parts: watertight, one solid each, no overlap when assembled, and that a later part's tab fits an earlier part's pocket. |
| `test-pattern.js` | Checks patterned walls: watertight, no degenerate triangles, removed volume equals hole area × wall thickness, per-wall settings, automatic lowering and continuous runs. |

## Development

Requires Node.js (any recent version). There are no npm dependencies.

```bash
node build.js          # rebuild index.html after editing gen.js or index.src.html
node test.js           # single-piece geometry checks
node test-parts.js     # part splitting and connector checks
node test-pattern.js   # wall pattern checks
```

Edit `index.src.html` and `gen.js`, not `index.html`, which is overwritten by the build.

The 3D preview loads [three.js](https://threejs.org/) r128 from cdnjs, and fonts from Google Fonts, so the preview needs an internet connection. The plan and the STL export work offline.

### Adding a wall pattern

Patterns live in the `PATTERNS` registry at the top of the wall-pattern section of `gen.js`:

```js
const PATTERNS = {
  none: { label: 'Solid', holes: () => [] },
  hex: { label: 'Hexagons', holes: hexHoles }
};
```

To add one, add an entry with a `label` and a `holes(s0, s1, z0, z1, opts)` function. It receives the area of one wall face available for holes (`s` runs along the wall, `z` is height, `opts.size` is the chosen hole size and `opts.web` the bar width between holes) and returns an array of holes, each a convex polygon `[[s, z], ...]` listed counter-clockwise. Holes must not overlap or leave the area. Start the lowest row at `z0` so the start height means what it says.

Nothing else needs changing: every dropdown lists the registry, and the mesh code cuts, triangulates and joins any convex holes. To print without supports, give holes a flat top or edges no flatter than 45°.

## How the geometry works

The plan is turned into a rectilinear grid: one strip per wall line and one cell per pocket interior. Each grid cell gets a height:

- pocket interior: the floor thickness
- wall between two different compartments (or a compartment and empty space): the taller neighbour's wall height
- strip between two squares of the same compartment: floor (the pockets merge)
- empty space: nothing

The solid is emitted as a heightfield: a top face and a bottom face per cell, and vertical faces wherever neighbouring cells differ in height. Vertical faces are split at every height level used in the model, so all edges match and the mesh is manifold.

**Parts.** Cuts are stored per wall segment. Squares joined by uncut segments form one part (union-find). Any wall line that carries a cut is doubled to two wall thicknesses, and on cut segments each part owns one half, so every part keeps a complete wall and the parts don't overlap. A grid cell only "sees" squares across a doubled line through an uncut edge, which keeps ownership consistent at corners.

**Connectors.** A tab is a 4 mm neck and an 8 mm head, 3 mm deep. A pocket is a housing inside the pocket with a matching T-shaped cavity cut through the wall and floor, enlarged by the chosen clearance. On cuts, the tab goes on the part with the taller wall, so the slot never leaves an open gap above the joint. Connectors are added to the heightfield as extra boxes (max height) and holes (height 0), then the grid is rebuilt.

**Wall patterns.** Each wall cell carries a pattern, start height and run id. Cells along one straight wall with the same settings, including the spot where two squares of the same box meet, share a run id and are drawn as one wall. For each run, the two long faces are replaced by:

- a frame of four convex pieces around the hole area, whose outer edges carry exactly the vertices the neighbouring faces have;
- the hole area cut into horizontal bands at every hole vertex height, giving convex pieces between the holes, each carrying its neighbours' corner points so there are no T-junctions;
- hole linings joining the two faces, split at the same band heights.

Every piece is fanned from its centre and each triangle is turned to face out of the solid.

## Limitations

- Rectangular boxes only: no rounded corners or sloped walls.
- A pocket connector needs roughly 15 mm of wall length and 10 mm of depth inside it. The app says when a connector doesn't fit.
- A cut needs a filled square on both sides. Cuts next to very small pockets get no connector and need gluing.
- Wall patterns go on straight walls between corners; they stop at corners, T-junctions, cuts and connectors.
- Filament and print-time figures are rough estimates. Your slicer has the real numbers.

## License

DeskForge is source-available under the [PolyForm Noncommercial License 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0), with one added condition. See [LICENSE](LICENSE).

**Allowed:** using, studying and changing DeskForge for noncommercial purposes, such as personal projects, hobby printing, research and education. Printing organizers for yourself, or giving them away for free, is fine.

**Needs written permission from the copyright holder:**
- selling DeskForge, or using it in a paid product or service;
- selling or charging for STL files made with DeskForge, or files derived from them;
- selling prints made from those files;
- offering a paid service that generates or prints DeskForge designs for others.

To ask for permission, open an issue on this repository.
