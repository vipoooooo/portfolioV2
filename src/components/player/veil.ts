import { Mesh, PlaneGeometry, ShaderMaterial } from "three";

/** What is drawn after this stays bright. */
export const VEIL = 4;

/**
 * Darkness over the whole picture, with a faint pool of light left where the
 * record in the middle stands.
 */
export const makeVeil = () => {
  const mesh = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: { strong: { value: 0 }, aspect: { value: 1 }, middle: { value: 0 } },
      vertexShader: `
        varying vec2 at;
        void main() {
          at = position.xy;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }`,
      fragmentShader: `
        uniform float strong, aspect, middle;
        varying vec2 at;
        float grain(vec2 p) {
          return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
        }
        void main() {
          vec2 far = vec2(at.x * aspect, at.y - middle);
          float light = exp(-dot(far, far) * 1.7);
          // The grain keeps so soft a slope from showing steps.
          float noise = (grain(gl_FragCoord.xy) - 0.5) / 128.0;
          vec3 room = mix(vec3(0.036, 0.034, 0.032), vec3(0.215, 0.2, 0.185), light);
          gl_FragColor = vec4(room + noise, strong * mix(0.982, 0.955, light));
        }`,
    })
  );
  // It covers the picture wherever the camera looks.
  mesh.frustumCulled = false;
  mesh.renderOrder = VEIL;
  mesh.visible = false;
  return mesh;
};
