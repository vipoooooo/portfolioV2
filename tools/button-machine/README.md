# The button machine

Makes the white machine on the Play page. It is the sibling of the record player and uses its shapes and its shade (`../record-player/shapes.py`, `shade.py`). One unit is ten centimetres.

- `build.py`: the body, the knob and the key, in two layouts. `wide` has the controls beside the button; `tall`, for phones, has them below it, large enough for a thumb.
- `pack.sh`: packs both for the page.

You need Blender 3.1 or newer, Python with Pillow, and Node.

```sh
for layout in wide tall; do
  blender --background --python tools/button-machine/build.py -- /tmp/machine $layout
done
sh tools/button-machine/pack.sh /tmp/machine
```

Add `--quick` after the layout for a rough bake. `pack.sh` writes to `public/play/button-*` and puts all measures in `src/components/button/panels.json`, so the page never repeats a number.

The button itself, its base, the paper and the picture on the screen are not in the model. The page makes them, because they change while someone turns the knobs.
