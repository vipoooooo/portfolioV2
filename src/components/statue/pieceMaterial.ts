import {
  BufferAttribute,
  DataTexture,
  FloatType,
  MeshDepthMaterial,
  RGBADepthPacking,
  RGBAFormat,
  Vector4,
  type Mesh,
  type MeshStandardMaterial,
  type Texture,
} from "three";
import type { Join } from "./cracks";
import { findSeams, gild } from "./seams";

/** A little higher than the statue, in metres. */
const POURED = 0.75;

/**
 * Every vertex knows its piece (x), whether it lies on a broken face (y) and
 * how far it is from the nearest edge where pieces meet (z).
 */
const SHARED = `attribute vec4 _part;attribute vec2 gold;varying vec2 vGold;uniform sampler2D poses;uniform vec4 fit;
varying vec4 vTurn;varying vec4 vRest;varying vec2 vEdge;
vec3 spin(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){int row=int(_part.x+.5);vec4 turn=texelFetch(poses,ivec2(0,row),0);
vec4 place=texelFetch(poses,ivec2(1,row),0);vec3 rest=position*fit.w+fit.xyz;
vTurn=turn;vRest=vec4(rest,_part.y/255.);vEdge=vec2(_part.z/255.,place.w);vGold=gold;`;

const FRAGMENT = `uniform float pour;varying vec2 vGold;varying vec4 vTurn;varying vec4 vRest;varying vec2 vEdge;
vec3 spin(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float grain(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){`;

/**
 * Fresh plaster on the inside, dark cracks where a join is worn, and gold where
 * it was mended. New gold has risen up to the height of `pour`.
 */
const COLOUR = `#include <map_fragment>
float inner=step(.5,vRest.w);
float rough=grain(vRest.xyz*90.)*.6+grain(vRest.xyz*310.)*.4;
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.645,.615)*(.8+.32*rough),inner);
float crack=(1.-smoothstep(.04,.2+.1*rough,vEdge.x))*smoothstep(.25,.9,vEdge.y)*(1.-inner);
float front=pour+.02*(rough-.5);
float filled=max(vGold.x,vGold.y*step(vRest.y,front));
float wide=.1+.1*grain(vRest.xyz*55.);
float seam=smoothstep(.4,.6,filled)*(1.-smoothstep(wide-.035,wide+.035,vEdge.x))*(1.-inner);
float hot=seam*step(.5,vGold.y)*smoothstep(.09,0.,front-vRest.y);
diffuseColor.rgb*=1.-.72*crack*(1.-seam);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.53,.12)*(.86+.2*rough),seam);`;

/** Only the gold reflects the room; the plaster keeps its own soft light. */
const REFLECT = `vec3 unlit=irradiance;
#include <lights_fragment_maps>
irradiance=mix(unlit,irradiance,seam);radiance*=seam;`;

const NORMAL = `vec3 relief=texture2D(normalMap,vNormalMapUv).xyz*2.-1.;
vec3 bump=vec3(grain(vRest.xyz*170.),grain(vRest.xyz*170.+31.),grain(vRest.xyz*170.+67.))-.5;
normal=inner>.5?normalize(normalize(vNormal)+bump*.5):normalize(normalMatrix*spin(vTurn,relief));`;

/**
 * Lets one mesh be drawn as many loose pieces. Eight numbers a piece: how it
 * is turned (4), where it is (3) and how cracked it is around the edge (1).
 */
export const makePieces = (
  mesh: Mesh<Mesh["geometry"], MeshStandardMaterial>,
  count: number,
  joins: Join[],
  reflections: Texture
) => {
  const poses = new Float32Array(count * 8);
  const texture = new DataTexture(poses, 2, count, RGBAFormat, FloatType);
  // The file stores places as whole numbers; this turns them into metres.
  const { x, y, z } = mesh.position;
  const uniforms = {
    poses: { value: texture },
    fit: { value: new Vector4(x, y, z, mesh.scale.x) },
    pour: { value: POURED },
  };
  mesh.material.envMap = reflections;
  mesh.material.envMapIntensity = 0.8;
  const { position, _part: part } = mesh.geometry.attributes;
  const each = <T>(read: (i: number) => T) =>
    Array.from({ length: position.count }, (_, i) => read(i));
  const seams = findSeams(
    {
      count: position.count,
      places: each((i) => [position.getX(i), position.getY(i), position.getZ(i)]).flat(),
      pieces: each((i) => part.getX(i)),
      inside: each((i) => part.getY(i) > 0),
    },
    joins
  );
  const gold = new BufferAttribute(new Uint8Array(position.count * 2), 2, true);
  mesh.geometry.setAttribute("gold", gold);
  mesh.position.set(0, 0, 0);
  mesh.scale.setScalar(1);
  mesh.frustumCulled = false;

  const start = (shader: { vertexShader: string; uniforms: object }) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", SHARED)
      .replace("#include <beginnormal_vertex>", "vec3 objectNormal=spin(turn,normal);")
      .replace("#include <begin_vertex>", "vec3 transformed=spin(turn,rest)+place.xyz;");
  };
  mesh.material.onBeforeCompile = (shader) => {
    start(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", FRAGMENT)
      .replace("#include <map_fragment>", COLOUR)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.36,seam);")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,1.,seam);")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.6,.2)*hot;")
      .replace("#include <lights_fragment_maps>", REFLECT)
      .replace("#include <normal_fragment_maps>", NORMAL);
  };
  const depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
  depth.onBeforeCompile = start;
  mesh.customDepthMaterial = depth;

  return {
    poses,
    update: () => void (texture.needsUpdate = true),
    /** Fills joins with gold. What was not there before still has to rise. */
    gild: (now: Uint8Array, before: Uint8Array) => {
      gild(seams, now, before, gold.array as Uint8Array);
      gold.needsUpdate = true;
    },
    /** How far new gold has risen, from 0 to 1. */
    pour: (part: number) => void (uniforms.pour.value = part * POURED),
    dispose: () => {
      texture.dispose();
      depth.dispose();
    },
  };
};
