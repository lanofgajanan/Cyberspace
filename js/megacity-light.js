// A shared clock keeps newly streamed blocks and both viewers in sync.
// -1 = midnight, 0 = the authored palette, +1 = noon. The sky never uses it.
// Real seconds, independent of fixed Day/Night presets and vehicle playback.
export const ambientTime = { value: 0 };
export const cityLight = { value: 0 };
export const officeShift = { value: 0 };
export const marketShift = { value: 0 };
export const lightingModes = ["Cycle", "Day", "Night", "Original"];
export const cycleMs = 12 * 60 * 1000;

export const cityMinuteMs = cycleMs / 1440;

export function lightAt(mode, now) {
  if (mode === "Day") return 1;
  if (mode === "Night") return -1;
  if (mode !== "Cycle") return 0;
  return -Math.cos(2 * Math.PI * ((now % cycleMs) / cycleMs));
}

function ramp(hour, start, end) {
  const t = Math.min(1, Math.max(0, (hour - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

// Office and market schedules are asymmetric. Dawn and dusk can have
// identical ambient brightness while the streets are doing different things.
export function updateLighting(mode, now) {
  cityLight.value = lightAt(mode, now);
  const hour = mode === "Cycle" ? ((now % cycleMs) * 24) / cycleMs : mode === "Day" ? 12 : 0;
  officeShift.value = mode === "Original" ? 0 : 0.21 + 0.62 * ramp(hour, 6, 9) * (1 - ramp(hour, 17, 22));
  marketShift.value = mode === "Original" ? 0 : 0.14 + 0.86 * (1 - ramp(hour, 1, 5) + ramp(hour, 16, 20));
}

export function cityTime(now) {
  const minute = Math.floor((now % cycleMs) / cityMinuteMs);
  const pad = (v) => String(v).padStart(2, "0");
  return pad(Math.floor(minute / 60)) + ":" + pad(minute % 60);
}

// Keep bright paint, emissive signage and navigation lights legible while
// the darker concrete, steel and platforms follow the city clock.
export function lightSurfaces(shader) {
  shader.uniforms.cityLight = cityLight;
  // Leave the rift walls and their crossings on their own power.
  shader.vertexShader =
    "varying float clockWeight;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
     vec3 world = (modelMatrix*vec4(position,1.)).xyz;
     clockWeight=1.-smoothstep(9000.,9650.,world.x)*(1.-smoothstep(4050.,4700.,abs(world.z)));`,
    );
  shader.fragmentShader =
    "varying float clockWeight; uniform float cityLight;\n" +
    shader.fragmentShader.replace(
      "#include <color_fragment>",
      `#include <color_fragment>
     float paint = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
     float ambient = 1.0 + cityLight * clockWeight * (cityLight > 0.0 ? 1.05 : 0.65);
     diffuseColor.rgb *= mix(ambient, 1.0, smoothstep(0.10, 0.65, paint));`,
    );
}
