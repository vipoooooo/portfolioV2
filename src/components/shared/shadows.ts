import {
  BasicShadowMap,
  Camera,
  DepthTexture,
  LessEqualCompare,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  UnsignedIntType,
  WebGLRenderTarget,
  type WebGLRenderer,
} from "three";

/**
 * Whether the graphics card can say by itself what is further away, which soft
 * shadows need. Some cannot, the iPhone simulator among them, and answer that
 * everything is in the shadow: no lamp would shine there. So it is asked once
 * about a picture in which nothing is.
 */
const canCompare = (renderer: WebGLRenderer) => {
  const far = new WebGLRenderTarget(1, 1);
  far.depthTexture = new DepthTexture(1, 1, UnsignedIntType);
  far.depthTexture.compareFunction = LessEqualCompare;
  const answer = new WebGLRenderTarget(1, 1);
  const question = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      uniforms: { far: { value: far.depthTexture } },
      vertexShader: "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `
        uniform highp sampler2DShadow far;
        void main() { gl_FragColor = vec4(texture(far, vec3(0.5))); }`,
      depthTest: false,
    })
  );
  question.frustumCulled = false;
  const pixel = new Uint8Array(4);
  renderer.setRenderTarget(far);
  renderer.clear();
  renderer.setRenderTarget(answer);
  renderer.render(question, new Camera());
  renderer.readRenderTargetPixels(answer, 0, 0, 1, 1, pixel);
  renderer.setRenderTarget(null);
  far.depthTexture.dispose();
  for (const used of [far, answer, question.geometry, question.material]) used.dispose();
  return pixel[0] > 127;
};

let soft: boolean | null = null;

/** Lets the lamps throw shadows: soft ones, or hard ones where those fail. */
export const throwShadows = (renderer: WebGLRenderer) => {
  soft ??= canCompare(renderer);
  renderer.shadowMap.enabled = true;
  if (!soft) renderer.shadowMap.type = BasicShadowMap;
};
