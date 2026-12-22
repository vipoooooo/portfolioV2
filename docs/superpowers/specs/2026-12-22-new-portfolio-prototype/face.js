/* The face: the picture stretched over a height map, drawn in WebGL, turning towards the pointer.
   Only a pointer close by is noticed. The eyes go first and furthest; the head follows a little.
   One hidden renderer draws every copy. Without WebGL, or with reduced motion, the flat picture stays. */
const Face = (() => {
  const TEX = '@@TEX', MAP = '@@MAP', EYES = '@@EYES', N = 112,
    YAW = .27, PITCH = .13,       // furthest the head turns, in radians
    EX = 15, EY = 4.5,            // furthest the eyes move, in picture pixels
    NEAR = 170, LEAVE = 210;      // notice the pointer this close to the edge of the face; lose it a little later
  const all = new Set(); let gl, cv, loc, gaze, count, ok = false, raf = 0, last = 0, px = null, py = 0;
  const VS = `attribute vec3 p;attribute vec3 n;attribute vec2 t;uniform vec3 r;varying vec2 v;varying vec3 q;varying vec3 o;
mat3 turn(){float a=cos(r.x),b=sin(r.x),c=cos(r.y),d=sin(r.y);return mat3(a,0.,-b,0.,1.,0.,b,0.,a)*mat3(1.,0.,0.,0.,c,-d,0.,d,c);}
void main(){mat3 m=turn();vec3 w=m*(p-vec3(0.,0.,.1))+vec3(0.,0.,.1);v=t;q=m*n;o=n;float k=1.0+w.z*.22;gl_Position=vec4(w.xy*2.*r.z*k,-w.z*.8,1.);}`;
  const FS = `precision highp float;uniform sampler2D s;uniform sampler2D e;uniform vec2 g;varying vec2 v;varying vec3 q;varying vec3 o;
vec3 eye(vec2 p,float row){vec2 u=clamp((p-vec2(220.,470.))/vec2(512.,64.),.012,.988);return texture2D(e,vec2(u.x,(u.y+row)*.5)).rgb;}
void main(){vec4 c=texture2D(s,v);if(c.a<.5)discard;vec2 k=v*970.-10.;float lid=eye(k,1.).r;
c.rgb=mix(c.rgb,eye(k-g,0.),eye(k-g,1.).b*lid);c.rgb=mix(c.rgb,vec3(.93,.92,.95),eye(k-g*.7,1.).g*lid);vec3 l=normalize(vec3(.35,.5,.8)),n=normalize(q);
float d=dot(n,l)-dot(normalize(o),l),g=pow(max(dot(reflect(-l,n),vec3(0.,0.,1.)),0.),36.)*.16;gl_FragColor=vec4(c.rgb*(1.+.55*d)+g,1.);}`;
  const load = s => new Promise((y, x) => { const i = new Image(); i.onload = () => y(i); i.onerror = x; i.src = s; });
  async function start() {
    const [tex, map, eyes] = await Promise.all([load(TEX), load(MAP), load(EYES)]);
    cv = document.createElement('canvas'); gl = cv.getContext('webgl', { antialias: true, alpha: true, preserveDrawingBuffer: true }); if (!gl) return;
    const c = document.createElement('canvas'); c.width = map.width; c.height = map.height; const x = c.getContext('2d'); x.drawImage(map, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data, W = c.width;
    const at = (u, v) => { const X = Math.min(Math.max(u * W - .5, 0), W - 1.001), Y = Math.min(Math.max(v * W - .5, 0), W - 1.001), i = X | 0, j = Y | 0, f = X - i, g = Y - j, k = (a, b) => d[(b * W + a) * 4]; return ((k(i, j) * (1 - f) + k(i + 1, j) * f) * (1 - g) + (k(i, j + 1) * (1 - f) + k(i + 1, j + 1) * f) * g) / 255 * .42; };
    const V = [], I = [], e = 1.5 / N;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const u = i / N, v = j / N, nx = (at(u - e, v) - at(u + e, v)) / (2 * e), ny = (at(u, v + e) - at(u, v - e)) / (2 * e), k = Math.hypot(nx, ny, 1); V.push(u - .5, .5 - v, at(u, v), nx / k, ny / k, 1 / k, u, v); }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    count = I.length; const pr = gl.createProgram();
    [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(pr, h); });
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return; gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW);
    [['p', 3, 0], ['n', 3, 12], ['t', 2, 24]].forEach(([n, z, o]) => { const l = gl.getAttribLocation(pr, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, z, gl.FLOAT, false, 32, o); });
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tex); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, eyes); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.uniform1i(gl.getUniformLocation(pr, 'e'), 1);
    gaze = gl.getUniformLocation(pr, 'g'); loc = gl.getUniformLocation(pr, 'r'); gl.enable(gl.DEPTH_TEST);
    cv.addEventListener('webglcontextlost', () => { ok = false; all.forEach(f => f.host.classList.remove('live')); });
    ok = true; all.forEach(f => f.dirty = true); wake();
  }
  function draw(f) {
    const s = Math.round(f.host.offsetWidth * Math.min(devicePixelRatio || 1, 3)); if (!s) return false;
    const big = Math.min(s * 2, 1024); if (f.cv.width !== s) f.cv.width = f.cv.height = s; if (cv.width !== big) cv.width = cv.height = big;
    gl.viewport(0, 0, big, big); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniform3f(loc, f.x, -f.y, .96 * f.s); gl.uniform2f(gaze, f.ex * EX, f.ey * EY); gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
    const c = f.cv.getContext('2d'); c.imageSmoothingQuality = 'high'; c.clearRect(0, 0, s, s); c.drawImage(cv, 0, 0, s, s); f.host.classList.add('live'); return true;
  }
  /* Smooth follow without overshoot. Runs only while something moves. */
  function tick(t) {
    const dt = Math.min((t - last) / 1000 || .016, .04); last = t; let live = false;
    for (const f of all) {
      if (!f.host.isConnected) { all.delete(f); continue; }
      let gx = 0, gy = 0;                                    // where to look, -1 to 1
      if (f.busy) { gx = Math.sin(t / 420) * .9; gy = Math.cos(t / 420) * .7; live = true; }
      else if (px !== null) {
        const r = f.host.getBoundingClientRect(), dx = px - r.x - r.width / 2, dy = py - r.y - r.height / 2, d = Math.hypot(dx, dy) - r.width / 2;
        f.near = d < (f.near ? LEAVE : NEAR); if (f.near) { gx = dx / Math.hypot(dx, dy, 70); gy = dy / Math.hypot(dx, dy, 70); }
      } else f.near = false;
      const ease = (k, to, by) => { const d = to - f[k]; f[k] += d * (1 - Math.exp(-dt * by)); if (Math.abs(d) > .002) { f.dirty = live = true; } };
      ease('x', gx * YAW, 6); ease('y', gy * PITCH, 6); ease('ex', gx, 17); ease('ey', gy, 17); ease('s', f.down ? .9 : 1, 22);
      if (f.dirty && draw(f)) f.dirty = false;
    }
    raf = live ? requestAnimationFrame(tick) : 0;
  }
  const wake = () => { if (ok && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  function add(host, busy) {
    if (still) return; const f = { host, busy, cv: document.createElement('canvas'), x: 0, y: 0, ex: 0, ey: 0, near: false, s: 1, down: false, dirty: true };
    f.cv.setAttribute('aria-hidden', 'true'); host.append(f.cv); all.add(f);
    const press = host.closest('a,button') || host; press.addEventListener('pointerdown', () => { f.down = true; wake(); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(e => press.addEventListener(e, () => { f.down = false; wake(); }));
    new ResizeObserver(() => { f.dirty = true; wake(); }).observe(host); wake();
  }
  if (!still) {
    start().catch(() => {});
    let away = 0; const to = e => { clearTimeout(away); px = e.clientX; py = e.clientY; wake(); }; addEventListener('pointermove', to, { passive: true }); addEventListener('pointerdown', to, { passive: true });
    const lift = e => { if (e.pointerType !== 'mouse') { clearTimeout(away); away = setTimeout(() => { px = null; wake(); }, 1200); } }; addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
    addEventListener('scroll', wake, { passive: true }); document.documentElement.addEventListener('pointerleave', () => { px = null; wake(); });
    document.querySelectorAll('.face').forEach(h => add(h));
  }
  return { add, each(fn) { all.forEach(f => { fn(f); draw(f); }); }, pose(x, y) { all.forEach(f => { f.x = x; f.y = y; draw(f); }); } };
})();
const FACE = '<span class="face"><img src="a/face.webp" alt=""></span>';
