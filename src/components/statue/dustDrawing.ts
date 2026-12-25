import {
  DynamicDrawUsage,
  IcosahedronGeometry,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  Vector2,
  Vector3,
  type SpotLight,
} from "three";
import { chipLook, dustLook, LIMITS, type Bit } from "./debris";

const DUST_VERTEX = `attribute vec3 place;attribute vec4 look;varying vec2 v;varying float a;varying float s;varying vec3 at;
void main(){v=position.xy*2.;a=look.y;s=look.w;float c=cos(look.z),d=sin(look.z);
vec4 p=viewMatrix*vec4(place,1.);vec2 o=mat2(c,d,-d,c)*position.xy*2.*look.x;p.xy+=o;
at=place+vec3(o,0.)*mat3(viewMatrix);gl_Position=projectionMatrix*p;}`;

/**
 * A soft, uneven puff: a round fade, broken up by a little noise. At night it
 * is only seen well where it drifts through the beam of the lamp.
 */
const DUST_FRAGMENT = `varying vec2 v;varying float a;varying float s;varying vec3 at;
uniform float dark;uniform float lamp;uniform vec3 from;uniform vec3 along;uniform vec2 cone;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=v*1.7+s*17.;float k=n(p)*.6+n(p*2.3)*.28+n(p*4.9)*.12;
float r=length(v)+(k-.5)*.75;float o=smoothstep(1.,.05,r)*a*smoothstep(1.,.8,length(v));if(o<.004)discard;
float beam=lamp*smoothstep(cone.x,cone.y,dot(normalize(at-from),along));
vec3 light=mix(vec3(1.),vec3(.2,.21,.23)+vec3(.86,.72,.54)*beam,dark);
gl_FragColor=vec4(mix(vec3(.71,.695,.67),vec3(.88,.87,.85),k)*light,o*.72);}`;

/** Draws every puff and chip in two calls. The spotlight shows the dust at night. */
export const makeDustDrawing = (spot: SpotLight) => {
  const puff = new PlaneGeometry(1, 1);
  const geometry = new InstancedBufferGeometry();
  geometry.index = puff.index;
  geometry.setAttribute("position", puff.getAttribute("position"));
  const place = new InstancedBufferAttribute(new Float32Array(LIMITS.dust * 3), 3);
  const look = new InstancedBufferAttribute(new Float32Array(LIMITS.dust * 4), 4);
  place.setUsage(DynamicDrawUsage);
  look.setUsage(DynamicDrawUsage);
  geometry.setAttribute("place", place);
  geometry.setAttribute("look", look);
  const uniforms = {
    dark: { value: 0 },
    lamp: { value: 0 },
    from: { value: spot.position },
    along: { value: spot.target.position.clone().sub(spot.position).normalize() },
    cone: { value: new Vector2(Math.cos(spot.angle), Math.cos(spot.angle * (1 - spot.penumbra))) },
  };
  const dust = new Mesh(
    geometry,
    new ShaderMaterial({
      uniforms,
      vertexShader: DUST_VERTEX,
      fragmentShader: DUST_FRAGMENT,
      transparent: true,
      depthWrite: false,
    })
  );
  dust.frustumCulled = false;
  dust.renderOrder = 2;

  const chips = new InstancedMesh(
    new IcosahedronGeometry(1, 0),
    new MeshStandardMaterial({
      color: "#b5b4b1",
      roughness: 0.95,
      flatShading: true,
    }),
    LIMITS.chip
  );
  chips.frustumCulled = false;
  chips.castShadow = true;

  const matrix = new Matrix4();
  const turn = new Quaternion();
  const axis = new Vector3(0.5, 0.3, 0.8).normalize();
  const scale = new Vector3();
  const update = (bits: Bit[]) => {
    let puffs = 0;
    let pieces = 0;
    for (const bit of bits) {
      const { x, y, z } = bit.position;
      if (bit.kind === "dust") {
        const { size, opacity } = dustLook(bit);
        place.setXYZ(puffs, x, y, z);
        look.setXYZW(puffs, size, opacity, bit.angle, bit.life % 1);
        puffs++;
      } else {
        const size = chipLook(bit);
        turn.setFromAxisAngle(axis, bit.angle);
        // Uneven, so that no two chips look like the same gem.
        scale.set(size, size * (0.5 + (bit.life % 0.5)), size * 0.75);
        chips.setMatrixAt(pieces++, matrix.compose(bit.position, turn, scale));
      }
    }
    geometry.instanceCount = puffs;
    dust.visible = puffs > 0;
    chips.count = pieces;
    place.needsUpdate = look.needsUpdate = chips.instanceMatrix.needsUpdate = true;
  };
  update([]);

  return {
    objects: [dust, chips],
    update,
    light: (dark: number, lamp: number) => {
      // The wall behind it fades more slowly at first; darker dust would be smoke.
      uniforms.dark.value = dark ** 2;
      uniforms.lamp.value = lamp;
      // The statue throws its shadow over the chips as well.
      chips.receiveShadow = dark === 1;
    },
    dispose: () => {
      puff.dispose();
      geometry.dispose();
      dust.material.dispose();
      chips.geometry.dispose();
      chips.material.dispose();
      chips.dispose();
    },
  };
};
