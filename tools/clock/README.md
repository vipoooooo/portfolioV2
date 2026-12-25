# The clock

Makes the black table clock on the Play page, which shows the time in Phnom Penh. One unit is ten centimetres.

- `build.py`: the case with its feet, and the three hands. It uses the shapes and the shade of the record player (`../record-player/shapes.py`, `shade.py`), and also bakes how much of a wide window each spot on the dial sees, for a softer shadow than the page can make.
- `pack.sh`: packs it all for the page.

You need Blender 3.1 or newer, Python with Pillow, and Node.

```sh
blender --background --python tools/clock/build.py -- /tmp/clock
sh tools/clock/pack.sh /tmp/clock
```

Add `--quick` for a rough bake. `pack.sh` writes to `src/assets/play/clock*` and puts all measures in `src/components/clock/clock.json`.

The dial is not in the model: the page prints it (`src/components/clock/dial.ts`), so it stays sharp and uses the site's own typeface.
