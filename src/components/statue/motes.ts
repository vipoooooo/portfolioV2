import { BufferAttribute, BufferGeometry, Points, ShaderMaterial, Vector3 } from "three";
import type { Spot } from "../shared/spotlight";

const COUNT = 80;
/** How quickly the air calms down again. */
const CALM = 1.5;

/** Specks all over the light of the lamp: three numbers for each. */
export const scatter = ({ from, to, radius }: Spot, random = Math.random) => {
  const down = to.clone().sub(from);
  const side = new Vector3(0, 1, 0).cross(down).normalize();
  const up = side.clone().cross(down).normalize();
  const places = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i++) {
    // Most of them where the picture shows the beam, which is its lower part.
    const along = 0.35 + 0.65 * random();
    const wide = 0.8 * radius * along * Math.sqrt(random());
    const angle = 2 * Math.PI * random();
    from.clone().addScaledVector(down, along)
      .addScaledVector(side, wide * Math.cos(angle))
      .addScaledVector(up, wide * Math.sin(angle))
      .toArray(places, i * 3);
  }
  return places;
};

const VERTEX = `uniform float time;uniform float high;varying float bright;
float h(float n){return fract(sin(n*91.7+3.1)*43758.5453);}
void main(){float id=float(gl_VertexID);vec3 at=position+.03*vec3(sin(time*(.5+h(id))+id),
.7*sin(time*(.4+h(id+.3))+id*2.),cos(time*(.6+h(id+.6))+id*3.));
gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);float big=pow(h(id+.5),6.);bright=(.14+.4*h(id+.8))*(1.-.6*big);
gl_PointSize=(.0022+.0045*big)*projectionMatrix[1][1]*high/gl_Position.w;}`;

const FRAGMENT = `uniform float lamp;varying float bright;
void main(){gl_FragColor=vec4(1.,.9,.76,lamp*bright*smoothstep(.5,.1,length(gl_PointCoord-.5)));}`;

/**
 * Fine dust that hangs in the beam. Every blow stirs it up; after that it comes
 * to rest, so that the scene can sleep.
 */
export const makeMotes = (spot: Spot) => {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(scatter(spot), 3));
  const uniforms = { time: { value: 0 }, lamp: { value: 0 }, high: { value: 1 } };
  const points = new Points(
    geometry,
    new ShaderMaterial({
      uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false,
    })
  );
  points.frustumCulled = false;
  points.renderOrder = 6;
  let stirred = 0;

  return {
    points,
    /** The height of the picture, in pixels. */
    fit: (height: number) => void (uniforms.high.value = height),
    light: (lamp: number) => {
      uniforms.lamp.value = lamp;
      points.visible = lamp > 0;
    },
    /** From 0 to 1, as hard as the blow. */
    stir: (strength: number) => void (stirred = Math.max(stirred, 0.4 + strength)),
    /** Nobody sees it by day. */
    get resting() {
      return !points.visible || stirred < 0.02;
    },
    step: (seconds: number) => {
      uniforms.time.value += 2.4 * stirred * seconds;
      stirred *= Math.exp(-CALM * seconds);
    },
    dispose: () => {
      geometry.dispose();
      points.material.dispose();
    },
  };
};
