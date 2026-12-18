// Both viewers use one playhead. Seeking recomputes every vehicle before
// positioning the camera, even if the viewer jumps across several stops.
export function createManifest(journey, onExit, repaint = () => {}) {
  const reduced = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
  let playing = !reduced?.matches,
    time = 0,
    rate = 1,
    last = -1;
  let panel, slider, play, speed, stage, stamp, readout;
  const format = (t) => Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
  function tick(dt) {
    if (playing) time = Math.min(journey.duration, time + dt * rate);
    if (time === last) return;
    last = time;
    const { chapter, status } = journey.set(time);
    if (time >= journey.duration) playing = false;
    if (!panel) return;
    if (stage.selectedIndex !== chapter) stage.selectedIndex = chapter;
    if (readout.textContent !== status) readout.textContent = status;
    slider.setAttribute("aria-valuetext", format(time) + " · " + status);
    slider.value = time;
    const clock = format(time) + " / " + format(journey.duration);
    if (stamp.textContent !== clock) stamp.textContent = clock;
    const label = time >= journey.duration ? "Replay" : playing ? "Pause" : "Play";
    if (play.textContent !== label) play.textContent = label;
    if (speed.textContent !== rate + "×") speed.textContent = rate + "×";
  }
  if (typeof document !== "undefined") {
    panel = document.createElement("section");
    panel.className = "cargo-panel";
    panel.setAttribute("aria-label", journey.name ?? "Follow shipment C27");
    panel.innerHTML = `<style>
      .cargo-panel{position:absolute;top:14px;left:14px;z-index:8;width:min(328px,calc(100% - 28px));padding:10px 12px;box-sizing:border-box;background:#041216eb;color:#b0d7d9;font:12px/1.3 ui-monospace,monospace;border:1px solid #395760;border-radius:7px;box-shadow:0 5px 25px #0006;pointer-events:auto}
      .viewport-frame .cargo-panel{top:58px}
      .cargo-panel div{display:flex;align-items:center;gap:8px}
      .cargo-panel b{color:#80fff0;border-left:6px double;letter-spacing:1px;padding-left:7px;font-size:14px}
      .cargo-panel :is(button,select){font:inherit;color:#dbffff;background:#102830;border:1px solid #345963;padding:5px 8px;min-height:28px;border-radius:4px;cursor:pointer}
      .cargo-panel button:hover,.cargo-panel select:hover{background:#19434b}
      .cargo-panel select{flex:1;min-width:0;font-weight:600}
      .cargo-panel button:first-child{min-width:64px;color:#80fff0}
      .cargo-panel input[type=range]{display:block;appearance:auto;accent-color:#72e9db;width:100%;height:22px;cursor:pointer;margin:4px 0}
      .cargo-panel .cargo-status{display:block;color:#a6cace;margin:8px 0 0;letter-spacing:.03em}
      @media(max-height:580px){.cargo-panel .cargo-status{display:none}}
      .cargo-panel time{margin-left:auto;font-variant-numeric:tabular-nums}
      @media(max-height:480px){.cargo-panel,.viewport-frame .cargo-panel{top:4px;left:4px;transform:scale(.83);transform-origin:top left}}
    </style>
    <div><b>C27</b><select aria-label="Jump to shipment stage"></select><button aria-label="Exit shipment" title="Exit shipment">✕</button></div>
    <span class="cargo-status"></span>
    <input aria-label="Shipment timeline" type="range" min="0" step="any">
    <div><button></button><button aria-label="Change playback speed"></button><time></time></div>`;
    if (journey.code) {
      panel.querySelector("b").textContent = journey.code;
      panel.querySelector("select").setAttribute("aria-label", "Jump to chapter");
      panel.querySelector("input").setAttribute("aria-label", journey.name + " timeline");
      const close = panel.querySelector("button");
      close.title = "Exit " + journey.name;
      close.setAttribute("aria-label", close.title);
    }
    const [exit, toggle, cycle] = panel.querySelectorAll("button");
    play = toggle;
    speed = cycle;
    slider = panel.querySelector("input");
    slider.max = journey.duration;
    stamp = panel.querySelector("time");
    readout = panel.querySelector(".cargo-status");
    stage = panel.querySelector("select");
    journey.chapters.forEach(([start, name], i) =>
      stage.add(new Option(String(i + 1).padStart(2, "0") + " · " + name, start)),
    );
    function update() {
      last = -1;
      tick(0);
      repaint();
    }
    stage.onchange = () => {
      time = Number(stage.value);
      update();
    };
    slider.oninput = () => {
      playing = false;
      time = Number(slider.value);
      update();
    };
    speed.onclick = () => {
      rate = rate === 8 ? 1 : rate * 2;
      update();
    };
    play.onclick = () => {
      if (time >= journey.duration) time = 0;
      playing = !playing;
      update();
    };
    exit.onclick = onExit;
    panel.onkeydown = (e) => e.stopPropagation();
    document.querySelector("main").append(panel);
  }
  tick(0);
  return {
    tick,
    journey,
    get playing() {
      return playing;
    },
    follow: (aspect) => journey.follow(time, aspect),
    close() {
      panel?.remove();
      journey.release();
    },
  };
}
