# The statue for phones

`lighten.mjs` makes `src/assets/play/statue-small.glb` from `statue.glb`: less than
half of the triangles, and smaller pictures. It keeps the seams between the pieces
exactly as they are, because the page finds the cracks by them. Ordinary tools drop
the number of the piece that each corner carries, so they cannot be used.

The page itself needs none of its packages, so they go into a folder of their own:

```bash
mkdir -p /tmp/statue && cp tools/statue/lighten.mjs /tmp/statue && cd /tmp/statue
npm install meshoptimizer@0.25 @gltf-transform/core@4 @gltf-transform/extensions@4 sharp
node lighten.mjs <repo>/src/assets/play/statue.glb <repo>/src/assets/play/statue-small.glb
```
