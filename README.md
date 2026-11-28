<p align="center">
  <img src="icon.svg" width="128" height="128" alt="DeskForge logo">
</p>

<h1 align="center">DeskForge</h1>

<p align="center">Design your own desk organizer in the browser and 3D print it. No supports needed.</p>

---

## What it does

- **Draw your organizer.** Paint boxes on a grid and set how tall each one is.
- **Size it to your stuff.** Type in the inside size of each pocket in millimetres.
- **Download and print.** You get an STL file that prints upright on any FDM printer, with no supports.

Too big for your printer? DeskForge splits it into parts that fit your build plate automatically.

## Simple and Advanced

Pick a version at the top of the app.

| | Simple | Advanced |
| --- | :---: | :---: |
| Draw boxes, set sizes, download | ✓ | ✓ |
| Split into parts that slide together | | ✓ |
| Tabs and pockets to add parts later | | ✓ |
| Hexagon hole patterns on the walls | | ✓ |

## How to use it

1. Choose **Simple** or **Advanced**, then a starting layout.
2. Pick a box from the list and paint it on the plan.
3. Change the box's name and wall height.
4. Set the sizes and choose your printer.
5. Press **Download**. You get a zip with the STL file and a page of print settings.

### Split into parts (Advanced)

Use this to print a big organizer in pieces, or to wrap around a desk corner.

- **Cut:** tap the lines between squares where you want to split. Parts get T-shaped connectors and slide together from above.
- **Add tab / Add pocket:** put a connector on an outside wall now, so a part you design later can clip on.
- Each part has its own **Download** button, so you can print one now and the rest later.

### Hexagon walls (Advanced)

- **Whole project:** turn on hexagons in the **Wall pattern** step and use the slider to make the holes bigger or smaller. The slider keeps the holes in a size range your printer can handle.
- **Single walls:** select a box, choose **This box only**, then tap the walls you want. Drag the **Holes start above the floor** slider to move the holes on the last wall you tapped, and the 3D view updates as you drag.

## Print settings

| Setting | Use |
| --- | --- |
| Layer height | Half your nozzle size (0.2 mm for a 0.4 mm nozzle) |
| Walls (perimeters) | At least 3 |
| Supports | Off |
| Brim | Off |

## Run it yourself

Download this repository and open `index.html` in your browser. That's it. Everything runs on your computer.

**Put it online for free with GitHub Pages:** go to **Settings → Pages**, set the source to **Deploy from a branch**, choose `main` and `/ (root)`, and press **Save**. Your site appears at `https://YOUR-USERNAME.github.io/deskforge/` after a minute or two.

## For developers

You need [Node.js](https://nodejs.org). There's nothing to install.

```bash
node build.js          # rebuild index.html after making changes
node test.js           # check the basic shapes
node test-parts.js     # check parts and connectors
node test-pattern.js   # check hexagon walls
```

Change `index.src.html` (the page) and `gen.js` (the 3D shapes), then run `node build.js`. Don't edit `index.html` directly, because the build overwrites it.

**Adding a new wall pattern:** add an entry to the `PATTERNS` list in `gen.js`. It needs a name and a function that returns the hole shapes for one wall. The menus pick it up automatically.

## License

DeskForge is free for personal, non-commercial use under the [PolyForm Noncommercial License 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0), with one extra rule. See [LICENSE](LICENSE) for the full terms.

**You can:** use it, change it, and print organizers for yourself or to give away for free.

**You need written permission to:**
- sell DeskForge or use it in a paid product or service
- sell STL files made with it
- sell prints made from those files

To ask, open an issue on this repository.
