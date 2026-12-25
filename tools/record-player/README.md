# Record player model

Everything on the table of the "On repeat" section is made by these scripts, so
it can be changed and rebuilt. Nothing was downloaded.

- `shapes.py`: small helpers for turning, bevelling and joining shapes.
- `shade.py`: bakes the soft shade in corners and on the floor.
- `build.py`: the record player, the crate, the soft shade in their corners and
  the shadow under them. It also writes `deck.json`, the sizes that the page
  needs to know, such as where the arm turns.
- `pack.sh`: makes the files small and puts them where the page looks for them.

```bash
/Applications/Blender.app/Contents/MacOS/Blender --background --python tools/record-player/build.py -- /tmp/deck
sh tools/record-player/pack.sh /tmp/deck
```

Made with Blender 3.1.2 and gltfpack 0.24.0. Building takes about a minute;
add `--quick` after the folder for a rough version. `pack.sh` needs Python with
Pillow.

One unit is ten centimetres. The arm has the measures of a real one: 246 mm from
pivot to needle, with the head turned in by 23 degrees. If `deck.json` changes,
run the tests in `src/components/player`; they check that the needle still
reaches the first and the last groove.

Records and sleeves are not in the model. `src/components/player/record.ts`
makes them from `src/data/records.data.ts`.
