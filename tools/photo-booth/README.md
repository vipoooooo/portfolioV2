# Photo booth

The metal parts of the photo booth on Play: the window, the flash, the plate
with the button, the sign and the tray. `build.py` models them, works out the
soft shade between them, and writes every size the page needs to know.

There are two: `wide` for large screens, and `tall` for phones, where the tray
hangs below the camera and the view moves down to it.

```bash
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender
$BLENDER --background --python tools/photo-booth/build.py -- <folder> wide
$BLENDER --background --python tools/photo-booth/build.py -- <folder> tall
sh tools/photo-booth/pack.sh <folder>
```

Add `--quick` after the layout for a rough shade while you try things.

`pack.sh` needs gltfpack, and writes to `public/play/booth-*` and
`src/components/booth/sizes.json`.

- One unit is ten centimetres.
- The parts lie on their back: `x` runs along the wall, `y` up, `z` out of it.
- `booth` never moves. `button`, `lamp` and `flash` are parts of their own.
- The wall, the letters, the glass and the photos are drawn on the page.
- `shapes.py` and `shade.py` come from the record player next door.

## The second booth

`cabin.py` models the gold cabin on the other side, and works out the light of
its panel, its tubes and the ring of its tray, one in each colour of a picture.

```bash
$BLENDER --background --python tools/photo-booth/cabin.py -- <folder> wide
$BLENDER --background --python tools/photo-booth/cabin.py -- <folder> tall
sh tools/photo-booth/pack.sh <folder> cabin
```

It writes `public/play/cabin-*` and `src/components/cabin/sizes.json`. The
screens, the prints and the name are drawn on the page.

## The camera

- The site has to allow it: `Permissions-Policy` in `vercel.json` needs
  `camera=(self)`. With `camera=()` no visitor can use it.
- It is asked for after a press and goes off with the fourth photo. All of that
  is in `src/components/booth/scene.ts`, and `scene.test.ts` holds it to it.
- To try the booth without a camera, put a `getUserMedia` of your own in place
  that returns `canvas.captureStream()`.
