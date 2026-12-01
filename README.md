<p align="center">
  <img src="icon.svg" width="128" height="128" alt="DeskForge logo">
</p>

<h1 align="center">DeskForge</h1>

<p align="center">Design your own desk organizer in the browser and 3D print it. No supports needed.</p>

<p align="center">
  <a href="https://ipepis.github.io/deskforge/"><b>Open DeskForge</b></a>
</p>

<p align="center">
  <a href="https://www.buymeacoffee.com/sgeo"><img src="https://img.buymeacoffee.com/button-api/?text=Buy%20me%20a%20Coffee&emoji=%E2%98%95&slug=sgeo&button_colour=FFDD00&font_colour=000000&font_family=Cookie&outline_colour=000000&coffee_colour=ffffff" alt="Buy me a Coffee" height="48"></a>
</p>

---

## What it does

- **Build your organizer.** Add boxes in columns, move them around, and set how tall and long each one is.
- **Size it to your stuff.** Tap any number on the plan and type the inside size in millimetres.
- **Download and print.** You get an STL file that prints upright on any FDM printer, with no supports.

Too big for your printer? DeskForge tells you, and you can cut it into parts that slide together (Advanced).

## How to get it

| Option | Best for | What to do |
| --- | --- | --- |
| **Use it online** | Most people | Open **[ipepis.github.io/deskforge](https://ipepis.github.io/deskforge/)** on a computer, tablet or phone. Nothing to install or sign up for. |
| **Download and run it** | Using it on your own computer | Click **Code → Download ZIP** at the top of this page, unzip it and open `index.html` in your browser. The 3D preview needs an internet connection; the plan and the STL download work offline. |
| **Make your own copy** | Changing the code or hosting your own version | Click **Fork**, then turn on GitHub Pages in your copy (see [Put it online](#put-it-online-with-github-pages)). Your copy must follow the [license](#license). |

Your designs are saved in your own browser and never uploaded anywhere.

## Simple and Advanced

Pick a version at the top of the app.

| | Simple | Advanced |
| --- | :---: | :---: |
| Add, move and remove boxes, set sizes, download | ✓ | ✓ |
| Split into parts that slide together | | ✓ |
| Tabs and pockets to add parts later | | ✓ |
| Hexagon hole patterns on the walls | | ✓ |

## How to use it

1. Choose **Simple** or **Advanced**, then a starting layout.
2. Change the design on the plan:
   - **Tap a number to change it.** The bold number is a box's wall height, ↕ is its length (back to front), and the numbers above the columns are the column widths.
   - **+ Add compartment:** tap a **+** on the plan to put a new box there: between two boxes, at either end of a column, or as a new column on the right.
   - **✥ Move compartment:** drag a box and let go where you want it. It snaps into an empty space, between two boxes, onto the end of a column or into a new column.
   - **− Remove compartment:** tap a box to remove it. Its place is left empty, so nothing else moves.
   - **Columns − / +** removes the last column or adds one on the right.
3. Tap a box to select it and change its name, height, length or column width in the editor below the plan.
4. Choose your printer.
5. Press **Download**. You get a zip with the STL file and a page of print settings.

Every box is its own compartment, so neighbouring boxes always have a wall between them.

**Moving around the 3D view:** drag to rotate, scroll or pinch to zoom in on the spot under your cursor or fingers, and right-drag, Shift-drag or drag with two fingers to move the view. Double-click or press **Reset view** to see the whole model again.

### Split into parts (Advanced)

Use this to print a big organizer in pieces, or to wrap around a desk corner.

- **Cut:** tap or drag along the walls between boxes where you want to split. Parts get T-shaped connectors and slide together from above.
- **Add tab / Add pocket:** put a connector on an outside wall now, so a part you design later can clip on.
- In the 3D view, **Apart** puts every part on its own plate, so you can see that each one fits your printer.
- Each part has its own **Download** button, so you can print one now and the rest later.

### Hexagon walls (Advanced)

- **Whole project:** turn on hexagons in the **Wall pattern** step and use the slider to make the holes bigger or smaller. The slider keeps the holes in a size range your printer can handle.
- **Single walls:** open the **Wall patterns** tab, tap a box on the plan, choose **This box only**, then tap the walls you want. Drag the **Holes start above the floor** slider to move the holes on the last wall you tapped, and the 3D view updates as you drag.

## Print settings

| Setting | Use |
| --- | --- |
| Layer height | Half your nozzle size (0.2 mm for a 0.4 mm nozzle) |
| Walls (perimeters) | At least 3 |
| Supports | Off |
| Brim | Off |

**Getting a brim you didn't ask for?** DeskForge files don't include one. OrcaSlicer and Bambu Studio set **Brim type** to **Auto** by default, which adds a brim to tall parts on its own. Set **Others → Brim type** to **No brim**.

## Put it online with GitHub Pages

1. In the repository, go to **Settings → Pages**.
2. Set the source to **Deploy from a branch**, choose `main` and `/ (root)`, and press **Save**.
3. Leave **Custom domain** empty.
4. After a minute or two, your site is at `https://ipepis.github.io/deskforge/`.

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

## Support DeskForge

If DeskForge saved you some time or filament, you can support it here:

<a href="https://www.buymeacoffee.com/sgeo"><img src="https://img.buymeacoffee.com/button-api/?text=Buy%20me%20a%20Coffee&emoji=%E2%98%95&slug=sgeo&button_colour=FFDD00&font_colour=000000&font_family=Cookie&outline_colour=000000&coffee_colour=ffffff" alt="Buy me a Coffee" height="48"></a>
