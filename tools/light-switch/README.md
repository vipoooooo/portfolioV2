# The light switch

Makes the pictures of the switch beside the name: a nickel toggle, photographed from up to down, by day and at night. Its round base is as tall as the u of "Viphou", 11 pixels, so it is a strip of pictures and not live 3D. One unit is a centimetre.

- `parts.py`: the knurled nut and the lever. It uses the shapes of the record player (`../record-player/shapes.py`). The lever is thicker than a real one, so that people see at a glance which way it points.
- `materials.py`: nickel.
- `light.py`: the camera, a window for the day and a small warm lamp for the night. The wall is not in the picture, only the shadow on it.
- `build.py`: makes the pictures. `pack.sh` puts them into one strip.

You need Blender 3.1 or newer and Python with Pillow.

```sh
blender --background --python tools/light-switch/build.py -- /tmp/switch
sh tools/light-switch/pack.sh /tmp/switch
```

Add `day` or `night` after the folder to make only that half again, and `--look` for four large, rough pictures to judge the model by (in another folder).

The strip goes to `public/site/light-switch.webp`. It has 13 pictures of 160 pixels below each other, day on the left and night on the right. The lever rests in the second and the last but one, and shoots past into the first and the last. `FRAMES` in `src/components/switch/LightSwitch.tsx` has to match.
