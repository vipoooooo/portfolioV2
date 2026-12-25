# The blurred previews

While a piece on Play is on its way, a tiny blurred picture of it stands in its
place (`src/components/shared/Arriving.tsx`). `pack.py` makes those pictures and
writes them into `src/components/shared/previews.ts`. Run it again when a piece
looks different.

It needs a screenshot of every card, without the words on its wall:

- `<piece>-<shape>-<light>.png`, such as `player-short-night.png`
- pieces: `booth`, `player`, `statue`, `clock`, `badge`
- shapes: `wide` (a window of 1440 by 900), `phone` (390 by 844) and `short`
  (390 by 690, a phone with the bars of its browser on the screen)
- light: `day` and `night`

```bash
pip install pillow
python3 tools/previews/pack.py <folder with the screenshots>
```
