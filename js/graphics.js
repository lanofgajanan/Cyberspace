import { cityTime, cityMinuteMs, cycleMs, updateLighting, lightingModes } from "./megacity-light.js";

// Quality determines the rendering budget. The optional facade scan is
// independent, so switching presets never replaces a district's art style.
export const presets = ["Auto", "Economy", "Balanced", "High", "Ultra", "Cinematic"];
export const levels = presets.slice(1);
const key = "cyberspace.graphics.v1";
const lightKey = "cyberspace.megacity.lighting.v1";

export function qualityPolicy(initial) {
  let mode, level, slow, fast, ceiling;
  function choose(next) {
    mode = presets.includes(next) ? next : "Auto";
    level = mode === "Auto" ? "Balanced" : mode;
    slow = fast = 0;
    ceiling = levels.indexOf("Ultra");
  }
  choose(initial);
  function sample(fps) {
    if (mode !== "Auto" || !Number.isFinite(fps) || fps <= 0) return false;
    slow = fps < 27 ? slow + 1 : 0;
    fast = fps > 53 ? fast + 1 : 0;
    const index = levels.indexOf(level);
    if (slow >= 4 && index > 0) {
      // Don't repeatedly retry an expensive supersampling level on this visit.
      if (index > 1) ceiling = index - 1;
      level = levels[index - 1];
    } else if (fast >= 14 && index < ceiling) level = levels[index + 1];
    else return false;
    slow = fast = 0;
    return true;
  }
  return {
    choose,
    sample,
    get mode() {
      return mode;
    },
    get level() {
      return level;
    },
  };
}

export function pixelScale(level, dpr, w, h, limit) {
  const requested = {
    Economy: Math.min(dpr, 0.85),
    Balanced: Math.min(dpr, 1.6),
    High: Math.min(2, Math.max(1.25, dpr)),
    Ultra: Math.min(2.25, Math.max(1.5, dpr * 1.15)),
    Cinematic: Math.min(3, Math.max(2, dpr * 1.5)),
  }[level];
  // Bound framebuffer area as well as either edge, including on ultrawide displays.
  const budget = [2200000, 5000000, 6400000, 8500000, 12000000][levels.indexOf(level)];
  return Math.min(requested, Math.sqrt(budget / Math.max(1, w * h)), limit / Math.max(w, h, 1));
}

const style = `
.graphics {--accent-color:#ff774e; display:flex;align-items:center;height:100%;font:12px/1.4 "DM Mono",monospace;color:#e5e8df}
.graphics.study {--accent-color:#8ff4e1;height:auto;flex:0 0 auto}
.graphics button.gfx-trigger{height:100%;display:flex;align-items:center;justify-content:center;gap:9px;padding:0 17px;font:500 11px/1.3 "DM Mono",monospace;letter-spacing:.035em;text-transform:uppercase;color:inherit;background:transparent;border:0;border-left:1px solid #ffffff26;cursor:pointer}
.graphics.study button.gfx-trigger{font-size:11px;min-height:31px;border:1px solid #40716b;border-radius:4px;padding:6px 9px;color:var(--accent-color)}
.graphics button.gfx-trigger:is(:hover,[aria-expanded=true]){background:#ffffff0d}
.graphics .gfx-trigger svg{display:block;color:var(--accent-color);flex-shrink:0}
.graphics [hidden]{display:none!important}
.gfx-trigger .gfx-scan,.gfx-trigger .gfx-clock{color:var(--accent-color)}
.gfx-trigger .gfx-clock{border-left:1px solid #ffffff35;padding-left:9px;font-variant-numeric:tabular-nums}
.gfx-panel .gfx-light{border-top:1px solid #ffffff20;padding:12px 17px 14px}
.gfx-light .gfx-label{display:flex;align-items:center;justify-content:space-between;margin-bottom:9px}
.gfx-light .gfx-time{font:11px "DM Mono",monospace;color:var(--accent-color)}
.gfx-light .gfx-switch{display:flex;gap:4px}
.graphics .gfx-switch button{flex:1;min-width:0;padding:8px 0;border-radius:3px;border:1px solid #ffffff28;color:inherit;background:transparent;cursor:pointer;font:12px/1.3 "Manrope",system-ui,sans-serif}
.graphics .gfx-switch button:is(:hover,:focus-visible){border-color:var(--accent-color)}
.graphics .gfx-switch button[aria-pressed=true]{color:#070c0e;background:var(--accent-color);border-color:var(--accent-color)}
@media(max-width:950px){.gfx-trigger .gfx-clock{display:none}}
.graphics .gfx-panel{box-sizing:border-box;position:fixed;margin:0;inset:auto 8px auto auto;z-index:99;width:min(344px,calc(100vw - 16px));overflow:auto;overscroll-behavior:contain;background:#0b1012;color:#e5e8df;border:1px solid #354043;border-radius:5px;box-shadow:0 14px 46px #000b;line-height:1.4;padding:0;text-align:left;font:13px/1.5 "Manrope",system-ui,sans-serif}
.graphics .gfx-head,.graphics .gfx-footer{padding:14px 17px;display:flex;justify-content:space-between;align-items:center;gap:8px}
.graphics .gfx-head{border-bottom:1px solid #ffffff20}
.gfx-head b{font-size:15px}
.gfx-head output,.gfx-footer{font:11px "DM Mono",monospace;color:#a5b6b7}
.gfx-head output{color:var(--accent-color)}
.gfx-panel .gfx-options{padding:6px}
.gfx-panel label{display:flex;align-items:center;gap:12px;cursor:pointer;min-height:42px;padding:8px 11px;border-radius:3px}
.gfx-panel label:hover{background:#ffffff0d}
.gfx-panel label:has(input:checked){background:#ffffff0a}
.gfx-panel label:focus-within{outline:1px solid var(--accent-color);outline-offset:-1px}
.gfx-panel input{margin:0;appearance:auto;width:15px;height:15px;accent-color:var(--accent-color);cursor:pointer;flex-shrink:0}
.gfx-panel label b{display:block;font-size:13px;font-weight:600}
.gfx-panel label small{display:block;margin-top:2px;font:12px/1.4 "Manrope",system-ui,sans-serif;color:#a7b2b3}
.gfx-panel label:first-child{margin-bottom:4px}
.gfx-panel .gfx-extra{border-top:1px solid #ffffff20;padding:8px 6px}
.gfx-panel .gfx-extra small{color:#efbb86}
.gfx-panel .gfx-footer{border-top:1px solid #ffffff20}
@media(max-width:760px){
 .graphics button.gfx-trigger,.graphics.study button.gfx-trigger{font-size:10px;padding-inline:8px;gap:5px}
 .graphics button.gfx-trigger svg:first-child{display:none}
 .topbar:has(.graphics) .repository-link{padding-inline:12px}
}
@media(max-width:450px){
 .topbar:has(.graphics) .brand__edition{display:none}
 .topbar:has(.gfx-scan:not([hidden])) .brand__name{display:none}
}
@media(max-width:360px){.topbar:has(.graphics) .brand__name{display:none}}
`;

export function graphicsMenu(host, renderer, { study = false, onChange }) {
  let initial, lighting;
  try {
    initial = localStorage.getItem(key);
    lighting = localStorage.getItem(lightKey);
  } catch {}
  if (!lightingModes.includes(lighting)) {
    lighting = matchMedia("(prefers-reduced-motion: reduce)").matches ? "Original" : "Cycle";
  }
  const policy = qualityPolicy(initial);
  const box = document.createElement("div");
  box.className = "graphics" + (study ? " study" : "");
  box.innerHTML = `<style>${style}</style>
    <button type="button" class="gfx-trigger" accesskey="g" aria-haspopup="dialog" aria-expanded="false" aria-controls="gfx-panel" popovertarget="gfx-panel">
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M1 4h3m4 0h7M1 12h7m4 0h3"/><circle cx="6" cy="4" r="2"/><circle cx="10" cy="12" r="2"/></svg>
      <span class="gfx-level"></span><span hidden class="gfx-scan">LiDAR</span><span hidden class="gfx-clock" aria-hidden="true"></span>
      <svg aria-hidden="true" width="10" height="6" viewBox="0 0 10 6"><path d="m1 1 4 4 4-4" stroke="currentColor" fill="none"/></svg>
    </button>
    <section popover="auto" class="gfx-panel" id="gfx-panel" role="dialog" aria-label="Graphics quality">
      <div class="gfx-head"><b>Graphics quality</b><output></output></div>
      <div class="gfx-options" role="radiogroup" aria-label="Quality preset">${presets
        .map(
          (name) => `
        <label><input type="radio" name="quality" value="${name}"><span><b>${name}</b><small></small></span></label>`,
        )
        .join("")}</div>
      <div class="gfx-light" role="group" aria-label="City lighting">
        <div class="gfx-label"><b>City lighting</b><span class="gfx-time"></span></div>
        <div class="gfx-switch">${lightingModes.map((mode) => `<button type="button" data-light="${mode}">${mode}</button>`).join("")}</div>
      </div>
      <div class="gfx-extra"><label><input type="checkbox" aria-describedby="scan-warning"><span><b>LiDAR facades</b>
        <small id="scan-warning">Experimental · Replaces solid building surfaces with scan points. May reduce frame rate.</small></span></label></div>
      <div class="gfx-footer"><span>Render resolution</span><span class="gfx-size"></span></div>
    </section>`;
  host.append(box);
  const find = (s) => box.querySelector(s),
    trigger = find("button"),
    panel = find("section"),
    scan = find("input[type=checkbox]");
  const radios = Array.from(box.querySelectorAll("input[type=radio]"));
  let mega = false;
  const clock = find(".gfx-clock"),
    readout = find(".gfx-time");
  const lightButtons = box.querySelectorAll("[data-light]");
  let lastMinute;
  function updateLight() {
    if (!mega) return;
    const now = Date.now();
    updateLighting(lighting, now);
    if (lighting !== "Cycle") return;
    const minute = Math.floor(now / cityMinuteMs);
    if (lastMinute === minute) return;
    lastMinute = minute;
    clock.textContent = cityTime(now);
    readout.textContent = clock.textContent + " · " + cycleMs / 60000 + " min cycle";
  }
  function syncLighting() {
    find(".gfx-light").hidden = !mega;
    clock.hidden = !mega;
    for (const button of lightButtons)
      button.setAttribute("aria-pressed", String(button.dataset.light === lighting));
    clock.textContent = lighting;
    readout.textContent =
      lighting === "Original" ? "Original brightness" : lighting === "Day" ? "Noon" : "Midnight";
    lastMinute = undefined;
    if (mega) updateLight();
    else updateLighting("Original", 0);
  }
  for (const button of lightButtons)
    button.addEventListener("click", () => {
      lighting = button.dataset.light;
      try {
        localStorage.setItem(lightKey, lighting);
      } catch {}
      apply();
    });
  const gl = renderer.getContext();
  const maxEdge = Math.min(
    renderer.capabilities.maxTextureSize,
    gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),
    ...gl.getParameter(gl.MAX_VIEWPORT_DIMS),
  );
  function resize() {
    const canvas = renderer.domElement;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const scale = pixelScale(policy.level, window.devicePixelRatio || 1, w, h, maxEdge);
    if (renderer.getPixelRatio() !== scale) renderer.setPixelRatio(scale);
    find(".gfx-size").textContent = canvas.width + " × " + canvas.height;
  }
  function apply(notify = true) {
    const lidar = mega && scan.checked;
    const text = (policy.mode === "Auto" ? "Auto · " : "") + policy.level;
    find(".gfx-level").textContent = text;
    find(".gfx-scan").hidden = !lidar;
    syncLighting();
    trigger.title =
      "Graphics · " + text + (lidar ? " · LiDAR" : "") + (mega ? " · Lighting · " + lighting : "");
    trigger.setAttribute("aria-label", trigger.title);
    find("output").textContent = policy.level + " active";
    find(".gfx-extra").hidden = !mega;
    const descriptions = [
      "Follows sustained changes in frame rate",
      "Lower resolution for slower devices",
      "Standard resolution and city detail",
      mega ? "Sharper edges and local light halos" : "Sharper edges",
      mega ? "Deeper windows and flowing data" : "Extra sampling for fine details",
      "Maximum sampling · High GPU load",
    ];
    radios.forEach((r, i) => {
      r.checked = r.value === policy.mode;
      r.parentNode.querySelector("small").textContent = descriptions[i];
    });
    resize();
    if (notify) onChange(levels.indexOf(policy.level), lidar);
  }
  function place() {
    const top = trigger.getBoundingClientRect().bottom + 6;
    panel.style.top = top + "px";
    panel.style.maxHeight = "calc(100dvh - " + (top + 10) + "px)";
  }
  panel.addEventListener("beforetoggle", (e) => {
    trigger.setAttribute("aria-expanded", String(e.newState === "open"));
    if (e.newState === "open") {
      place();
      resize();
    }
  });
  box.addEventListener("keydown", (e) => e.stopPropagation());
  window.addEventListener("resize", place);
  box.addEventListener("change", (e) => {
    if (e.target.type === "radio") {
      policy.choose(e.target.value);
      try {
        localStorage.setItem(key, policy.mode);
      } catch {}
    }
    apply();
  });
  return {
    activate(isMega) {
      mega = isMega;
      if (!mega) scan.checked = false;
      policy.choose(policy.mode);
      apply();
    },
    // A study phase can hide the entire neighborhood layer. The caller
    // applies these flags when it builds or restores that layer.
    setNeighborhoods(available) {
      if (mega === available) return;
      mega = available;
      apply(false);
    },
    sample(fps) {
      if (!document.hidden && policy.sample(fps)) apply();
    },
    resize,
    updateLight,
    get cycling() {
      return mega && lighting === "Cycle";
    },
    get level() {
      return levels.indexOf(policy.level);
    },
    get lidar() {
      return mega && scan.checked;
    },
  };
}
