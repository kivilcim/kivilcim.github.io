/* Istanbul to London trajectory module: author's script, plus a bridge that flexes on take-off and a wheel that turns on landing. */
function startTrajectory() {
  let stopped = false;
  const svgNS = "http://www.w3.org/2000/svg";
  const svgEl = document.getElementById("trajectory-svg");
  const canvasFrame = document.getElementById("canvas-frame");
  const gridLayer = document.getElementById("grid-layer");
  const istanbulGroup = document.getElementById("istanbul-silhouette");
  const londonGroup = document.getElementById("london-silhouette");
  const arcEnvelope = document.getElementById("arc-envelope");
  const arcGuide = document.getElementById("arc-guide");
  const arcActive = document.getElementById("arc-active");
  const dropLine = document.getElementById("drop-line");
  const dropDot = document.getElementById("drop-dot");
  const planeNode = document.getElementById("plane-node");
  const telemetryReadout = document.getElementById("telemetry-readout");
  const metaItems = [
    document.getElementById("meta-0"),
    document.getElementById("meta-1"),
    document.getElementById("meta-2")
  ];

  function createEl(tag, attrs) {
    const el = document.createElementNS(svgNS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, v);
    }
    return el;
  }

  // 1. Computational Datum Horizon, Meridian Ticks & Geodesic Graticule
  const baselineY = 244;
  gridLayer.appendChild(createEl("line", {
    x1: 16, y1: baselineY, x2: 884, y2: baselineY,
    class: "line-muted"
  }));

  const tickCount = 32;
  for (let i = 0; i <= tickCount; i++) {
    const x = 24 + (i / tickCount) * 852;
    const isMajor = i % 8 === 0;
    gridLayer.appendChild(createEl("line", {
      x1: x.toFixed(1),
      y1: baselineY,
      x2: x.toFixed(1),
      y2: baselineY + (isMajor ? 6 : 3),
      class: "line-muted"
    }));
  }

  // Subtle top-center coordinate dot matrix
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 7; col++) {
      gridLayer.appendChild(createEl("circle", {
        cx: 414 + col * 12,
        cy: 16 + row * 11,
        r: 0.9,
        fill: "oklch(0.42 0.0033 80)"
      }));
    }
  }

  // 2. Algorithmic Istanbul Silhouette (Theodosian Walls, Galata Tower, Bosphorus Suspension Bridge)
  // Local coordinates relative to (24, 136), baseline at y = 108
  let drawBridge = () => {};
  function buildIstanbul() {
    const y0 = 108;

    // A. Theodosian Walls (crenellated ramparts + defensive bastion)
    const wallStart = 4;
    const crenellations = 4;
    let wallPath = `M ${wallStart} ${y0} L ${wallStart} 86 `;
    let cx = wallStart;
    for (let i = 0; i < crenellations; i++) {
      wallPath += `L ${cx} 82 L ${cx + 4} 82 L ${cx + 4} 86 L ${cx + 7} 86 `;
      cx += 7;
    }
    // Bastion tower
    wallPath += `L ${cx} 74 L ${cx + 12} 74 L ${cx + 12} ${y0}`;
    istanbulGroup.appendChild(createEl("path", { d: wallPath }));
    // Arched gateway portal inside bastion
    istanbulGroup.appendChild(createEl("path", {
      d: `M ${cx + 4} ${y0} L ${cx + 4} 95 A 2 2 0 0 1 ${cx + 8} 95 L ${cx + 8} ${y0}`,
      class: "line-muted"
    }));

    // B. Galata Tower (stone cylinder, arched observation gallery, conical roof + finial)
    const gx = 52;
    istanbulGroup.appendChild(createEl("path", {
      d: `M ${gx} ${y0} L ${gx} 46 L ${gx - 2} 44 L ${gx - 2} 40 L ${gx + 7} 22 L ${gx + 16} 40 L ${gx + 16} 44 L ${gx + 14} 46 L ${gx + 14} ${y0}`
    }));
    // Observation balcony ring & finial spire
    istanbulGroup.appendChild(createEl("line", { x1: gx - 2, y1: 40, x2: gx + 16, y2: 40 }));
    istanbulGroup.appendChild(createEl("line", { x1: gx, y1: 46, x2: gx + 14, y2: 46 }));
    istanbulGroup.appendChild(createEl("line", { x1: gx + 7, y1: 22, x2: gx + 7, y2: 15 }));

    // C. Bosphorus Bridge (twin A-frame pylons, catenary main cable, vertical suspenders, suspended deck)
    const t1 = 82;   // West pylon X
    const t2 = 148;  // East pylon X
    const topY = 36;
    const deckY = 82;

    // West & East A-frame pylons with cross-bracing
    [t1, t2].forEach(tx => {
      istanbulGroup.appendChild(createEl("path", {
        d: `M ${tx - 3} ${y0} L ${tx - 1.5} ${topY} L ${tx + 1.5} ${topY} L ${tx + 3} ${y0}`
      }));
      istanbulGroup.appendChild(createEl("line", { x1: tx - 2.2, y1: 54, x2: tx + 2.2, y2: 54 }));
      istanbulGroup.appendChild(createEl("line", { x1: tx - 2.6, y1: 70, x2: tx + 2.6, y2: 70 }));
    });

    // Road deck, main cable and hangers. Redrawn by drawBridge(dip) as the deck flexes.
    const deck = createEl("path", {});
    const cable = createEl("path", {});
    istanbulGroup.appendChild(deck);
    istanbulGroup.appendChild(cable);

    const sag = 34;
    const span = t2 - t1;
    const samples = 24;
    const hangers = [];
    for (let i = 1; i < 9; i++) {
      const line = createEl("line", { class: "line-muted" });
      istanbulGroup.appendChild(line);
      hangers.push({ line, u: i / 9 });
    }

    // Cable is the parabola y(u) = topY + sag * 4u(1-u). The dip is greatest at mid-span, zero at the pylons.
    const cableY = (u) => topY + sag * 4 * u * (1 - u);
    const flex = (u) => (1 - Math.cos(2 * Math.PI * u)) / 2;

    drawBridge = (dip) => {
      let deckD = `M 72 ${deckY} L ${t1} ${deckY} `;
      let cableD = `M 72 ${deckY} L ${t1} ${topY} `;
      for (let i = 1; i <= samples; i++) {
        const u = i / samples;
        const px = (t1 + u * span).toFixed(1);
        deckD += `L ${px} ${(deckY + dip * flex(u)).toFixed(2)} `;
        cableD += `L ${px} ${(cableY(u) + dip * flex(u)).toFixed(2)} `;
      }
      deck.setAttribute("d", deckD + `L 158 ${deckY}`);
      cable.setAttribute("d", cableD + `L 158 ${deckY}`);
      hangers.forEach(({ line, u }) => {
        const hx = (t1 + u * span).toFixed(1);
        line.setAttribute("x1", hx);
        line.setAttribute("x2", hx);
        line.setAttribute("y1", (cableY(u) + dip * flex(u)).toFixed(2));
        line.setAttribute("y2", (deckY + dip * flex(u)).toFixed(2));
      });
    };
    drawBridge(0);

    // Origin Node Marker
    istanbulGroup.appendChild(createEl("circle", {
      cx: 168, cy: deckY - 12, r: 2.5,
      fill: "oklch(0.18 0.0019 80)"
    }));
  }

  // 3. Algorithmic London Silhouette (Elizabeth Tower, London Eye, The Shard)
  // Local coordinates relative to (716, 126), baseline at y = 118
  let turnWheel = () => {};
  function buildLondon() {
    const y0 = 118;

    // Destination Node Marker
    londonGroup.appendChild(createEl("circle", {
      cx: 6, cy: y0 - 48, r: 2.5,
      fill: "oklch(0.18 0.0019 80)"
    }));

    // Elizabeth Tower / Big Ben
    londonGroup.appendChild(createEl("path", {
      d: `M 24 ${y0} L 24 46 L 29 34 L 31 18 L 33 34 L 38 46 L 38 ${y0}`
    }));
    londonGroup.appendChild(createEl("circle", { cx: 31, cy: 55, r: 3.5 }));

    // London Eye (16-spoke parametric wheel + A-frame support)
    const eyeCx = 76;
    const eyeCy = 80;
    const eyeR = 25;
    const wheel = createEl("g", {});
    londonGroup.appendChild(wheel);
    wheel.appendChild(createEl("circle", { cx: eyeCx, cy: eyeCy, r: eyeR }));
    wheel.appendChild(createEl("circle", { cx: eyeCx, cy: eyeCy, r: 3 }));
    for (let a = 0; a < 16; a++) {
      const theta = (a / 16) * Math.PI * 2;
      wheel.appendChild(createEl("line", {
        x1: (eyeCx + Math.cos(theta) * 3).toFixed(1),
        y1: (eyeCy + Math.sin(theta) * 3).toFixed(1),
        x2: (eyeCx + Math.cos(theta) * eyeR).toFixed(1),
        y2: (eyeCy + Math.sin(theta) * eyeR).toFixed(1),
        class: "line-muted"
      }));
    }
    turnWheel = (deg) => wheel.setAttribute("transform", `rotate(${deg.toFixed(2)} ${eyeCx} ${eyeCy})`);
    londonGroup.appendChild(createEl("path", {
      d: `M ${eyeCx - 13} ${y0} L ${eyeCx} ${eyeCy} L ${eyeCx + 13} ${y0}`
    }));

    // The Shard (faceted acute glass spire)
    londonGroup.appendChild(createEl("path", {
      d: `M 114 ${y0} L 127 10 L 140 ${y0}`
    }));
    londonGroup.appendChild(createEl("line", {
      x1: 127, y1: 10, x2: 127, y2: y0,
      class: "line-muted"
    }));
  }

  buildIstanbul();
  buildLondon();

  // 4. Quadratic Bezier Geodesic Trajectory & Harmonic Envelope
  const P0 = { x: 192, y: 206 };
  const P1 = { x: 457, y: 20 };
  const P2 = { x: 722, y: 196 };

  const pathD = `M ${P0.x} ${P0.y} Q ${P1.x} ${P1.y} ${P2.x} ${P2.y}`;
  const envD = `M ${P0.x} ${P0.y} Q ${P1.x} ${P1.y + 22} ${P2.x} ${P2.y}`;
  arcGuide.setAttribute("d", pathD);
  arcActive.setAttribute("d", pathD);
  arcEnvelope.setAttribute("d", envD);

  const totalLength = arcActive.getTotalLength();
  arcActive.style.strokeDasharray = totalLength;
  arcActive.style.strokeDashoffset = totalLength;

  function evalBezier(t) {
    const mt = 1 - t;
    const x = mt * mt * P0.x + 2 * mt * t * P1.x + t * t * P2.x;
    const y = mt * mt * P0.y + 2 * mt * t * P1.y + t * t * P2.y;
    const dx = 2 * mt * (P1.x - P0.x) + 2 * t * (P2.x - P1.x);
    const dy = 2 * mt * (P1.y - P0.y) + 2 * t * (P2.y - P1.y);
    const angle = Math.atan2(dy, dx) * (180 / Math.PI);
    return { x, y, angle };
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  // Linearly interpolate geographic coordinates between Istanbul (41.0082 N, 28.9784 E) & London (51.5074 N, -0.1278 W)
  function formatTelemetry(t) {
    const lat = 41.0082 + t * (51.5074 - 41.0082);
    const lon = 28.9784 + t * (-0.1278 - 28.9784);
    const lonDir = lon >= 0 ? "E" : "W";
    return `${lat.toFixed(4)}° N, ${Math.abs(lon).toFixed(4)}° ${lonDir}`;
  }

  // Interactive Scrubbing & Milestone Control
  let manualT = null;
  let resumeTimer = null;

  function updateVisualState(t) {
    const { x, y, angle } = evalBezier(t);
    planeNode.setAttribute("transform", `translate(${x.toFixed(2)}, ${y.toFixed(2)}) rotate(${angle.toFixed(2)})`);
    arcActive.style.strokeDashoffset = (totalLength * (1 - t)).toFixed(2);

    // Vertical plumb-line projection to datum horizon
    dropLine.setAttribute("x1", x.toFixed(2));
    dropLine.setAttribute("y1", (y + 11).toFixed(2));
    dropLine.setAttribute("x2", x.toFixed(2));
    dropLine.setAttribute("y2", baselineY);
    dropDot.setAttribute("cx", x.toFixed(2));
    dropDot.setAttribute("cy", baselineY);

    telemetryReadout.textContent = formatTelemetry(t);

    const activeIdx = t < 0.25 ? 0 : t < 0.78 ? 1 : 2;
    metaItems.forEach((el, idx) => {
      if (idx === activeIdx) {
        el.classList.add("active");
      } else {
        el.classList.remove("active");
      }
    });
  }

  // Pointer scrubbing across the trajectory span
  canvasFrame.addEventListener("pointermove", (e) => {
    const rect = svgEl.getBoundingClientRect();
    const svgX = ((e.clientX - rect.left) / rect.width) * 900;
    const clampedT = Math.max(0, Math.min(1, (svgX - P0.x) / (P2.x - P0.x)));
    manualT = clampedT;
    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(() => { manualT = null; }, 2200);
  });

  // Direct milestone jumping on footer click
  metaItems.forEach((item) => {
    item.addEventListener("click", () => {
      manualT = parseFloat(item.getAttribute("data-target"));
      clearTimeout(resumeTimer);
      resumeTimer = setTimeout(() => { manualT = null; }, 2600);
    });
  });

  // Landmarks react to the plane. Both follow its position, so scrubbing triggers them too.
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const TAKE_OFF = 0.05;  // the deck is pressed down until here, then let go
  const APPROACH = 0.85;  // the wheel starts to turn from here
  let dip = 0, dipSpeed = 0;
  let wheelAngle = 0, wheelSpeed = 0;
  let lastFrame = null;

  function updateLandmarks(t, timestamp) {
    const dt = lastFrame === null ? 0 : Math.min(0.05, (timestamp - lastFrame) / 1000);
    lastFrame = timestamp;
    if (calm.matches) {
      dip = dipSpeed = wheelAngle = wheelSpeed = 0;
      drawBridge(0);
      turnWheel(0);
      return;
    }

    // Damped spring: about 1.4 bounces a second, settled roughly 3 seconds after take-off
    const load = t < TAKE_OFF ? 7 * (t / TAKE_OFF) : 0;
    const steps = 4;
    for (let i = 0; i < steps; i++) {
      dipSpeed += ((load - dip) * 77 - dipSpeed * 2.6) * (dt / steps);
      dip += dipSpeed * (dt / steps);
    }
    drawBridge(dip);

    // Wheel eases up to speed on approach and coasts to a stop after the plane leaves
    const targetSpeed = t > APPROACH ? 80 : 0;
    wheelSpeed += (targetSpeed - wheelSpeed) * (1 - Math.exp(-dt / 0.6));
    wheelAngle = (wheelAngle + wheelSpeed * dt) % 360;
    turnWheel(wheelAngle);
  }

  // Continuous Animation Loop
  const cycleMs = 8500;
  const transitRatio = 0.7;
  let startTime = null;

  function renderFrame(timestamp) {
    if (stopped) return;
    if (!startTime) startTime = timestamp;

    let t;
    if (manualT !== null) {
      t = manualT;
    } else {
      const elapsed = (timestamp - startTime) % cycleMs;
      const rawProgress = elapsed / cycleMs;
      t = rawProgress < transitRatio ? easeInOutCubic(rawProgress / transitRatio) : 1;
    }

    updateVisualState(t);
    updateLandmarks(t, timestamp);
    requestAnimationFrame(renderFrame);
  }

  requestAnimationFrame(renderFrame);
  return () => { stopped = true; };
}

if (document.getElementById('trajectory-svg')) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startTrajectory);
  else startTrajectory();
}
