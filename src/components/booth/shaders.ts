import { Data3DTexture, ShaderChunk, Vector4, type MeshStandardMaterial, type Texture } from "three";
import { SIDE } from "./films";

const ENVIRONMENT = ShaderChunk.envmap_physical_pars_fragment;

type Uniforms = Record<string, { value: number | Vector4 | Texture | null }>;
const kindOf = (value: Uniforms[string]["value"]) => {
  if (typeof value === "number") return "float";
  if (value instanceof Data3DTexture) return "highp sampler3D";
  return value instanceof Vector4 ? "vec4" : "sampler2D";
};

/**
 * A reflection usually only knows directions, so a long flat edge would show
 * one even tone. Here the room is near: every point sees it from its own
 * place, and light runs along the edges.
 */
export const nearRoom = <T extends MeshStandardMaterial>(material: T, close = 0.085, light = "", uniforms: Uniforms = {}, last = "") => {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    const names = Object.entries(uniforms).map(([name, { value }]) => `uniform ${kindOf(value)} ${name};`);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vPlace;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvPlace = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vPlace;\n${names.join("\n")}`)
      .replace("#include <opaque_fragment>", `${light}\n#include <opaque_fragment>`)
      .replace("#include <tonemapping_fragment>", `#include <tonemapping_fragment>\n${last}`)
      .replace(
        "#include <envmap_physical_pars_fragment>",
        // The built-in part, with one step added after the direction is known.
        ENVIRONMENT.replace(
          "reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );",
          `reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
          reflectVec = normalize( reflectVec + vec3( ( vPlace.xy - cameraPosition.xy ) * ${close.toFixed(3)}, 0.0 ) );`
        )
      );
  };
  material.customProgramCacheKey = () => `near ${close} ${light}`;
  return material;
};

/**
 * Light that falls into the tray. It lies bright on the floor, climbs a little
 * up the back, and hardly reaches the top. The eye looks straight ahead, so
 * the direction of the surface in the picture is the one in the room.
 */
export const inTray = ([, y, , high]: number[]) => `
  float low = (vPlace.y - ${(y - high / 2).toFixed(3)}) / ${high.toFixed(3)};
  float upward = smoothstep(0.25, 0.95, normal.y);
  float shut = 1.0;
  #ifdef USE_AOMAP
    shut = ambientOcclusion;
  #endif
  outgoingLight *= mix(1.2, 0.36, smoothstep(0.0, 0.95, low));
  // The lines of the brush, which a strong light would wash out.
  outgoingLight *= 1.0 + (texture2D(map, vMapUv).r - 0.94) * 2.4;
  outgoingLight += diffuseColor.rgb * vec3(1.0, 0.975, 0.94) * day * shut * (1.25 * upward + 0.42 * exp(-low * 5.0));`;

/**
 * One-way glass: a tall window somewhere behind whoever looks lies across it,
 * and slides over it when the eye moves. Whoever sits down appears in it in the
 * colours of the film, read from the same cube as in `develop`, with the count
 * over it.
 */
export const onGlass = ([x, y]: number[], [wide, high]: number[]) => `
  vec2 middle = vec2(${x.toFixed(3)}, ${y.toFixed(3)});
  vec2 size = vec2(${wide.toFixed(3)}, ${high.toFixed(3)});
  vec2 on = vPlace.xy - middle - (cameraPosition.xy - middle) * 0.55;
  vec2 spot = (vPlace.xy - middle) / size + 0.5;
  float across = on.x + on.y * 0.42;
  float pane = smoothstep(-1.8, -1.5, across) * (1.0 - smoothstep(-0.45, -0.15, across))
    + 0.6 * smoothstep(0.0, 0.12, across) * (1.0 - smoothstep(0.42, 0.54, across));
  vec2 side = abs(spot - 0.5) * 2.0;
  float edge = max(side.x, side.y);
  float fall = smoothstep(-1.1, 1.0, on.y / size.y * 2.0);
  float quiet = (1.0 - 0.8 * shown) * mix(0.3, 1.0, day);
  outgoingLight = mix(outgoingLight, vec3(0.0), shown * 0.9);
  outgoingLight += vec3(0.05, 0.048, 0.047) * pane * fall * quiet;
  outgoingLight += vec3(0.05, 0.026, 0.014) * smoothstep(0.55, 1.0, edge) * quiet;
  vec3 sitter = vec3(0.0);
  if (shown > 0.0) {
    vec2 from = part.xy + vec2(mix(spot.x, 1.0 - spot.x, mirrored), spot.y) * part.zw;
    vec3 tone = texture2D(live, from).rgb;
    if (raw > 0.5) {
      tone = clamp((tone - levels.x) / (levels.y - levels.x), 0.0, 1.0);
      // From the middle of its first dot to the middle of its last one.
      tone = texture(film, (tone * ${SIDE - 1}.0 + 0.5) / ${SIDE}.0).rgb;
      vec2 dots = floor(spot * vec2(840.0, 1120.0)) + moment;
      tone += (fract(sin(dot(dots, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * grain;
    }
    vec4 over = texture2D(mark, spot);
    vec3 seen = mix(tone, over.rgb, over.a * marked);
    seen = pow(max(seen, 0.0), vec3(2.2)) * vec3(1.0, 0.985, 0.955);
    sitter = seen * (1.0 - 0.45 * smoothstep(0.8, 1.05, edge)) * 0.96 * shown;
  }`;

/**
 * The sitter comes on top once the light of the room is worked out. Going
 * through that too would change the colours, and the paper would not match.
 */
export const BEHIND_GLASS = "gl_FragColor.rgb += sitter;";
