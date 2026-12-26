import {
  AddEquation,
  ConeGeometry,
  CustomBlending,
  DoubleSide,
  Mesh,
  MeshLambertMaterial,
  OneFactor,
  PlaneGeometry,
  Quaternion,
  ShaderChunk,
  ShaderMaterial,
  SpotLight,
  Vector2,
  Vector3,
  type Material,
} from "three";

/** Adds light to whatever is behind the picture, and hides nothing of it. */
const adding = {
  transparent: true,
  depthWrite: false,
  blending: CustomBlending,
  blendEquation: AddEquation,
  blendSrc: OneFactor,
  blendDst: OneFactor,
  blendSrcAlpha: OneFactor,
  blendDstAlpha: OneFactor,
} as const;
/** Browsers leave out what is fully clear, even when it holds light. */
const HARDLY = 1.01 / 255;

export interface Spot {
  /** Where the lamp hangs, and the point that it shines on. */
  from: Vector3;
  to: Vector3;
  /** How wide the circle of light is around that point. */
  radius: number;
  /** How bright it is where it lands. */
  bright: number;
  /** How well the light is seen in the air: 0 is clean air, 4 is full of dust. */
  haze?: number;
  tint?: string;
  /** How much of the circle fades out, from 0 to 1. */
  soft?: number;
  /** How fine the shadows are. */
  shadow?: number;
  /** The colour of what the light falls on around the thing. */
  room?: string;
}

/**
 * A lamp in a dark room. Its light falls on the thing and on the floor (and on
 * the wall, if there is one at `wall`), with a real shadow, and is just seen in
 * the air. Put `things` in the scene, and call `set` with how bright it is.
 */
export const makeSpotlight = (spot: Spot, wall?: number) => {
  const { from, to, radius, bright, haze = 0.5, tint = "#ffe3bd", soft = 0.55, shadow = 2048, room = "#8d877c" } = spot;
  const far = from.distanceTo(to);
  // Without decay, `bright` means the same however far away the lamp is.
  const light = new SpotLight(tint, 0, 0, Math.atan(radius / far), soft, 0);
  light.position.copy(from);
  light.target.position.copy(to);
  light.castShadow = true;
  light.shadow.mapSize.set(shadow, shadow);
  light.shadow.radius = 5;
  light.shadow.bias = -0.0004;
  light.shadow.normalBias = 0.02;
  light.shadow.camera.near = far * 0.3;
  light.shadow.camera.far = far * 2;
  light.visible = false;

  /** From the lower edge of the picture up to here the light fades in, in its own dots. */
  const hem = { value: 0 };
  const fading = "(hem > 0.0 ? smoothstep(0.0, 1.0, gl_FragCoord.y / hem) : 1.0)";

  /** At both sides, too: how wide the picture is, and how much of that fades, in its own dots. */
  const sides = { value: new Vector2() };
  const narrowing = "(sides.y > 0.0 ? smoothstep(0.0, 1.0, min(gl_FragCoord.x, sides.x - gl_FragCoord.x) / sides.y) : 1.0)";

  // Only the lamp reaches these, so they are not there outside its circle. The
  // colours of film, which some scenes use, would turn so dim a light yellow.
  const lit = new MeshLambertMaterial({
    color: room, opacity: HARDLY, toneMapped: false, dithering: true, ...adding,
  });
  lit.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { hem, sides });
    shader.fragmentShader = `uniform float hem;\nuniform vec2 sides;\n${shader.fragmentShader}`
      .replace("#include <dithering_fragment>", `gl_FragColor.rgb *= ${fading} * ${narrowing};\n#include <dithering_fragment>`)
      .replace(
        "#include <lights_fragment_begin>",
        ShaderChunk.lights_fragment_begin.replace(/NUM_DIR_LIGHTS > 0/g, "0 > 1")
      )
      .replace(
        "#include <lights_fragment_end>",
        "#include <lights_fragment_end>\nreflectedLight.indirectDiffuse = vec3(0.0);"
      );
  };
  const floor = new Mesh(new PlaneGeometry(80, 60), lit);
  floor.rotation.x = -Math.PI / 2;
  const back = new Mesh(new PlaneGeometry(80, 60), lit);
  // They meet in the corner of the room.
  if (wall !== undefined) {
    floor.position.z = wall + 30;
    back.position.set(0, 30, wall);
  }
  const surfaces = wall === undefined ? [floor] : [floor, back];
  for (const surface of surfaces) {
    surface.receiveShadow = true;
    surface.renderOrder = -2;
    surface.visible = false;
  }

  const air = new ShaderMaterial({
    ...adding,
    side: DoubleSide,
    uniforms: { tint: { value: light.color }, strong: { value: 0 }, hem },
    vertexShader: `
      varying vec3 vLook;
      varying vec3 vOut;
      varying float vDown;
      void main() {
        vec4 at = modelViewMatrix * vec4(position, 1.0);
        vLook = -at.xyz;
        vOut = normalMatrix * normal;
        vDown = 1.0 - uv.y;
        gl_Position = projectionMatrix * at;
      }`,
    // Brightest through the middle, and gone at the edge and at the floor.
    fragmentShader: `
      uniform vec3 tint;
      uniform float strong;
      uniform float hem;
      varying vec3 vLook;
      varying vec3 vOut;
      varying float vDown;
      void main() {
        float across = pow(abs(dot(normalize(vLook), normalize(vOut))), 2.6);
        float down = smoothstep(0.0, 0.12, vDown) * pow(1.0 - vDown, 1.5);
        gl_FragColor = vec4(tint * across * down * strong * ${fading}, ${HARDLY});
      }`,
  });
  const beam = new Mesh(new ConeGeometry(radius * 0.86, far, 64, 1, true), air);
  beam.position.copy(from).lerp(to, 0.5);
  beam.quaternion.copy(
    new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), from.clone().sub(to).normalize())
  );
  beam.renderOrder = 5;
  beam.visible = false;

  return {
    light,
    things: [light, light.target, ...surfaces, beam],
    /** From 0, off, to 1. */
    set: (lamp: number) => {
      const on = lamp > 0;
      light.visible = beam.visible = on;
      for (const surface of surfaces) surface.visible = on;
      light.intensity = bright * lamp;
      air.uniforms.strong.value = 0.09 * haze * lamp;
    },
    /**
     * For a picture that ends in the middle of the page. A mask on the page would
     * cut the light off: it is too clear to be made clearer by parts.
     */
    fadeOut: (dots: number) => {
      hem.value = dots;
    },
    /** The same for the light on the floor at the left and right edge. */
    fadeSides: (width: number, dots: number) => {
      sides.value.set(width, dots);
    },
    dispose: () => {
      for (const mesh of [floor, back, beam]) {
        mesh.geometry.dispose();
        (mesh.material as Material).dispose();
      }
      light.shadow.map?.dispose();
    },
  };
};
