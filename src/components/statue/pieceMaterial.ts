import {
  DataTexture,
  FloatType,
  MeshDepthMaterial,
  RGBADepthPacking,
  RGBAFormat,
  Vector4,
  type Mesh,
  type MeshStandardMaterial,
} from "three";

/**
 * Every vertex knows its piece (x), whether it lies on a broken face (y) and
 * how far it is from the nearest edge where pieces meet (z).
 */
const SHARED = `attribute vec4 _part;uniform sampler2D poses;uniform vec4 fit;
varying vec4 vTurn;varying vec4 vRest;varying vec2 vEdge;
vec3 spin(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){int row=int(_part.x+.5);vec4 turn=texelFetch(poses,ivec2(0,row),0);
vec4 place=texelFetch(poses,ivec2(1,row),0);vec3 rest=position*fit.w+fit.xyz;
vTurn=turn;vRest=vec4(rest,_part.y/255.);vEdge=vec2(_part.z/255.,place.w);`;

const FRAGMENT = `varying vec4 vTurn;varying vec4 vRest;varying vec2 vEdge;
vec3 spin(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float grain(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){`;

/** Fresh plaster on the inside, and dark cracks where a join is worn. */
const COLOUR = `#include <map_fragment>
float inner=step(.5,vRest.w);
float rough=grain(vRest.xyz*90.)*.6+grain(vRest.xyz*310.)*.4;
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.645,.615)*(.8+.32*rough),inner);
float crack=(1.-smoothstep(.04,.2+.1*rough,vEdge.x))*smoothstep(.25,.9,vEdge.y)*(1.-inner);
diffuseColor.rgb*=1.-.72*crack;`;

const NORMAL = `vec3 relief=texture2D(normalMap,vNormalMapUv).xyz*2.-1.;
vec3 bump=vec3(grain(vRest.xyz*170.),grain(vRest.xyz*170.+31.),grain(vRest.xyz*170.+67.))-.5;
normal=inner>.5?normalize(normalize(vNormal)+bump*.5):normalize(normalMatrix*spin(vTurn,relief));`;

/**
 * Lets one mesh be drawn as many loose pieces. Eight numbers a piece: how it
 * is turned (4), where it is (3) and how cracked it is around the edge (1).
 */
export const makePieces = (
  mesh: Mesh<Mesh["geometry"], MeshStandardMaterial>,
  count: number
) => {
  const poses = new Float32Array(count * 8);
  const texture = new DataTexture(poses, 2, count, RGBAFormat, FloatType);
  // The file stores places as whole numbers; this turns them into metres.
  const { x, y, z } = mesh.position;
  const uniforms = {
    poses: { value: texture },
    fit: { value: new Vector4(x, y, z, mesh.scale.x) },
  };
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
      .replace("#include <normal_fragment_maps>", NORMAL);
  };
  const depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
  depth.onBeforeCompile = start;
  mesh.customDepthMaterial = depth;

  return {
    poses,
    update: () => void (texture.needsUpdate = true),
    dispose: () => {
      texture.dispose();
      depth.dispose();
    },
  };
};
