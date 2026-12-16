// 지도, 장소 상태 (안 봄 / 봄 / 계획), 산타·루돌프 걷기
const MapView = (() => {
  // 장소 좌표는 Figma 지도 창 기준 (650 × 560). 서울 그림은 그보다 넓어서 왼쪽·위는 음수도 가능
  // 자리 정하는 순서: config의 pos → area에 적힌 구 → 아래 기본 자리
  const DEFAULT_POS = [[321, 211], [177, 194], [194, 304], [412, 301], [153, 139], [520, 170]];
  const HOME = [340, 303];
  const OFF = [330, 260];            // 좌표 원점이 서울 그림 안에서 있는 곳
  const W = 980, H = 833, MAX = 2.5; // 서울 그림 크기, 최대 배율
  let at = 0;   // 캐릭터가 선 길 번호 (화면을 바꿔도 기억)
  let busy = false;
  let view = null; // { s: 배율, x, y: 그림 왼쪽 위 } (화면을 바꿔도 기억)
  let back = null; // 전체 보기 전의 view

  const guOf = p => GU.find(([n]) => (p.area || "").includes(n));
  function pos(i) {
    const p = CFG.places[i], gu = guOf(p);
    if (p.pos || !gu) return p.pos || DEFAULT_POS[i % DEFAULT_POS.length];
    const [t, r, b, l] = gu[1].split(" ").map(parseFloat); // 구 이름 글자의 한가운데
    const same = CFG.places.slice(0, i).filter(q => !q.pos && guOf(q) === gu).length; // 같은 구면 조금씩 옆으로
    return [(l + 100 - r) / 200 * W - OFF[0] + [0, 34, -34][same % 3], (t + 100 - b) / 200 * H - OFF[1] + 14 + 24 * Math.ceil(same / 2)];
  }

  // Figma "서울 지도 (구 경계·한강)" 레이어 (inset: 위 오른쪽 아래 왼쪽)
  const LAYERS = [
    ["seoul-g1", "0.87% 0.04% -0.26% 0.08%"],
    ["seoul-g2", "6.91% 5.34% 5.07% 3.7%"],
    ["seoul-g3", "6.91% 5.34% 5.07% 3.7%", "-0.17% -0.14%"],
    ["river1", "38.72% -2.17% 33.54% -2.17%", "-4.67% -1.05% -4.66% -1.05%"],
    ["river2", "38.72% -2.17% 33.54% -2.17%", "-1.91% -0.43%"]
  ];
  const GU = [
    ["강동구", "53.53% 10.48% 44.31% 85.85%"], ["송파구", "70.12% 16.88% 27.72% 79.45%"],
    ["강남구", "73.06% 27.37% 24.78% 68.85%"], ["서초구", "80.82% 35.23% 17.02% 61.1%"],
    ["관악구", "80.59% 55.47% 17.25% 40.75%"], ["동작구", "70.82% 54.93% 27.02% 41.4%"],
    ["영등포구", "63.18% 63.05% 34.66% 32.05%"], ["금천구", "82.82% 64.78% 15.02% 31.55%"],
    ["구로구", "72% 75.43% 25.84% 21%"], ["강서구", "50.59% 83.18% 47.25% 13.15%"],
    ["양천구", "62.12% 75.17% 35.72% 21.05%"], ["마포구", "49.53% 62.88% 48.31% 33.45%"],
    ["서대문구", "43.41% 55.6% 54.43% 39.6%"], ["은평구", "32.59% 59.68% 65.25% 36.65%"],
    ["노원구", "20.71% 26.28% 77.13% 70.05%"], ["도봉구", "14.82% 36.63% 83.02% 59.8%"],
    ["강북구", "23.18% 41.07% 74.66% 55.15%"], ["성북구", "35.29% 39.63% 62.55% 56.8%"],
    ["중랑구", "38.35% 22.27% 59.49% 73.95%"], ["동대문구", "41.88% 30.9% 55.96% 64.3%"],
    ["광진구", "53.41% 23.38% 44.43% 72.95%"], ["성동구", "52.71% 35.98% 45.13% 60.45%"],
    ["용산구", "58.12% 47.23% 39.72% 49.1%"], ["중구", "51.41% 45.3% 46.43% 52.25%"],
    ["종로구", "38.71% 47.93% 59.13% 48.5%"]
  ];

  const seoul = () => `
    <div class="seoul" aria-hidden="true">
      <img src="assets/map/seoul-base.svg" alt="">
      ${LAYERS.map(([f, outer, inner]) => inner
        ? `<div class="layer" style="inset:${outer}"><div class="layer" style="inset:${inner}"><img src="assets/map/${f}.svg" alt=""></div></div>`
        : `<div class="layer" style="inset:${outer}"><img src="assets/map/${f}.svg" alt=""></div>`).join("")}
      ${GU.map(([n, inset]) => `<span class="gu" style="inset:${inset}">${n}</span>`).join("")}
      <span class="river-name">한강</span>
    </div>`;

  function sign(p, i) {
    const [x, y] = pos(i);
    const plan = p.type === "plan";
    const seen = Store.get().visited.includes(i);
    const no = String(Store.memoryIdx.indexOf(i) + 1).padStart(2, "0");
    return `
      <img class="dot" src="assets/map/dot-${plan ? "plan" : "memory"}.svg" alt="" style="left:${x - 5}px;top:${y - 5}px">
      <button class="sign${plan ? " is-plan" : ""}${!plan && seen ? " is-visited" : ""}" data-i="${i}"
        style="left:${x}px;top:${y}px"
        aria-label="${esc(p.name)}, ${plan ? "앞으로의 계획" : seen ? "본 추억" : "아직 안 본 추억"}">
        <span class="sign-badge">${plan ? "★" : seen ? "✓" : no}</span>${esc(p.name)}
      </button>`;
  }

  // ── 길: 시작점에서 가까운 장소 순으로 이은 곡선. STOPS[n] = 장소 번호, 0번은 시작점(-1) ──
  const STOPS = (() => {
    const left = CFG.places.map((_, i) => i), out = [-1];
    let p = HOME;
    while (left.length) {
      left.sort((a, b) => Math.hypot(pos(a)[0] - p[0], pos(a)[1] - p[1]) - Math.hypot(pos(b)[0] - p[0], pos(b)[1] - p[1]));
      p = pos(left[0]);
      out.push(left.shift());
    }
    return out;
  })();
  const stop = n => (n ? pos(STOPS[n]) : HOME);

  function trailPath(stops) {
    const P = stops.map(i => (i < 0 ? HOME : pos(i)));
    return P.slice(1).reduce((d, b, n) => { // Catmull-Rom → 베지어
      const a = P[n], a0 = P[n - 1] || a, b1 = P[n + 2] || b;
      const c = [a[0] + (b[0] - a0[0]) / 6, a[1] + (b[1] - a0[1]) / 6, b[0] - (b1[0] - a[0]) / 6, b[1] - (b1[1] - a[1]) / 6];
      return d + ` C${c.join(" ")} ${b.join(" ")}`;
    }, "M" + P[0].join(" "));
  }

  function render(root) {
    const total = Store.memoryIdx.length;
    const seen = Store.memoryIdx.filter(i => Store.get().visited.includes(i)).length;
    root.innerHTML = `
      <div class="home">
        <section class="hero">
          <img class="hero-circle" src="assets/ui/hero-circle.svg" alt="">
          <img class="hero-tower" src="assets/map/namsan.png" alt="">
          <p class="eyebrow">❄&nbsp; A WINTER GIFT</p>
          <h1>우리의 겨울 마을</h1>
          <p>${esc(CFG.to)}에게, ${esc(CFG.from)}의 선물</p>
        </section>
        <section class="card steps">
          <div class="steps-badge"><img class="icon" src="assets/icons/pin-yellow.svg" alt=""></div>
          <div class="steps-col">
            <div class="steps-row"><span>추억 발자국</span><b>${seen}/${total}</b></div>
            <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${seen}">
              <i style="width:${total ? (seen / total) * 100 : 0}%"></i></div>
          </div>
        </section>
        <div class="map-head">
          <h2><img class="icon" src="assets/icons/map-yellow.svg" alt="">서울 추억 지도</h2>
          <small>●&nbsp; 추억&nbsp;&nbsp;&nbsp; ★&nbsp; 앞으로의 계획</small>
        </div>
        <div class="map-frame">
          <div class="map-window">
            <div class="map-content">
              ${seoul()}
              <div class="map-places" style="left:${OFF[0]}px;top:${OFF[1]}px">
              <svg class="trail" aria-hidden="true"><path d="${trailPath(STOPS)}"/>${CFG.places.map(() => "<line/>").join("")}</svg>
              <img class="landmark" src="assets/map/palace.png" alt="" style="left:116px;top:85px;width:74px;height:54px">
              <img class="landmark" src="assets/map/namsan.png" alt="" style="left:157px;top:144px;width:40px;height:50px">
              <img class="landmark" src="assets/map/lotte.png" alt="" style="left:385.5px;top:237px;width:53px;height:64px">
              ${CFG.places.map(sign).join("")}
              <div class="walkers" style="left:${stop(at)[0]}px;top:${stop(at)[1]}px">
                <img class="shadow" src="assets/map/shadow.svg" alt="">
                ${Character.html("santa")}${Character.html("deer")}
              </div>
              </div>
            </div>
          </div>
          <span class="trail-tag">SEOUL WINTER TRAIL</span>
          <div class="zoom">
            <button data-zoom="in" aria-label="지도 확대">＋</button>
            <button data-zoom="out" aria-label="지도 축소">－</button>
            <button data-zoom="all" class="zoom-all">전체<br>보기</button>
          </div>
        </div>
        <p class="map-guide"><img class="icon" src="assets/icons/pin-gray.svg" alt="">밀고 벌려서 둘러보고, 표지판을 눌러요.</p>
      </div>`;

    root.querySelectorAll(".sign").forEach(b => b.onclick = () => open(root, +b.dataset.i));
    setupView(root);
  }

  // ── 밀기·확대·축소·전체 보기 ──
  function setupView(root) {
    const box = root.querySelector(".map-window");
    const content = root.querySelector(".map-content");
    const lines = root.querySelectorAll(".trail line");
    const signs = [...root.querySelectorAll(".sign")];
    const btn = k => root.querySelector(`[data-zoom="${k}"]`);
    const min = () => Math.min(box.clientWidth / W, box.clientHeight / H);
    const isAll = () => view.s <= min() * 1.01;
    let laid = 0;

    function apply(v, smooth) {
      const s = Math.min(MAX, Math.max(min(), v.s));
      // 그림이 창보다 크면 빈 곳이 안 보이게, 작으면 가운데
      const fit = (p, win, size) => (size <= win ? (win - size) / 2 : Math.min(0, Math.max(win - size, p)));
      view = { s, x: fit(v.x, box.clientWidth, W * s), y: fit(v.y, box.clientHeight, H * s) };
      content.classList.toggle("is-smooth", !!smooth);
      content.classList.toggle("is-far", s < .6);
      content.style.transform = `translate(${view.x}px, ${view.y}px) scale(${s})`;
      content.style.setProperty("--inv", 1 / s);
      content.style.setProperty("--walker", Math.max(1, .75 / s));
      if (s !== laid) { laid = s; placeSigns(); }
      btn("in").disabled = s >= MAX;
      btn("out").disabled = isAll();
      btn("all").innerHTML = isAll() ? "원래<br>대로" : "전체<br>보기";
    }

    // (cx, cy)를 고정한 채 배율 바꾸기
    function zoomAt(s, cx, cy, smooth) {
      s = Math.min(MAX, Math.max(min(), s));
      const k = s / view.s;
      apply({ s, x: cx - (cx - view.x) * k, y: cy - (cy - view.y) * k }, smooth);
    }
    // 처음 화면: 모든 장소와 표지판이 들어오는 크기로, 장소들의 한가운데
    const home = () => {
      const range = k => { const a = CFG.places.map((_, i) => pos(i)[k]); return [Math.min(...a), Math.max(...a)]; };
      const [x0, x1] = range(0), [y0, y1] = range(1);
      const s = Math.max(min(), Math.min(1, (box.clientWidth - 150) / (x1 - x0 || 1), (box.clientHeight - 150) / (y1 - y0 || 1)));
      return { s, x: box.clientWidth / 2 - ((x0 + x1) / 2 + OFF[0]) * s, y: box.clientHeight / 2 - ((y0 + y1) / 2 + OFF[1]) * s };
    };
    const centerOn = ([x, y]) => apply({
      s: view.s,
      x: box.clientWidth / 2 - (x + OFF[0]) * view.s,
      y: box.clientHeight / 2 - (y + OFF[1]) * view.s
    }, true);

    // 표지판은 배율과 상관없이 같은 크기. 겹치면 점의 위·아래·옆 중 덜 겹치는 자리로
    function placeSigns() {
      const s = view.s;
      const scr = ([x, y]) => [(x + OFF[0]) * s, (y + OFF[1]) * s];
      const padY = Math.max(0, (box.clientHeight - H * s) / 2);
      const hit = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
      const k = s * Math.max(1, .75 / s), [wx, wy] = scr(stop(at));
      const taken = [[wx - 27 * k, wy - 46 * k, wx + 27 * k, wy]]; // 캐릭터 자리
      const dots = CFG.places.map((_, i) => scr(pos(i))).map(([x, y]) => [x - 6, y - 6, x + 6, y + 6]);
      signs.forEach(el => {
        const [x, y] = scr(pos(+el.dataset.i)), w = el.offsetWidth, h = el.offsetHeight;
        const spots = [[-40, -h - 6], [-40, 10], [14, -h / 2], [-w - 14, -h / 2], [20 - w, -h - 6], [20 - w, 10]];
        [46, 92].forEach(d => [-40, 20 - w].forEach(dx => spots.push([dx, -h - 6 - d], [dx, 10 + d])));
        let best, low = Infinity;
        spots.forEach(([dx, dy], n) => {
          const r = [x + dx, y + dy, x + dx + w, y + dy + h];
          const out = w * h - hit(r, [2, 2 - Math.min(10, padY), W * s - 2, H * s + Math.max(0, padY - 50) - 2]);
          const near = [r[0] - 4, r[1] - 7, r[2] + 4, r[3] + 7]; // 누르는 영역까지 띄우기
          const cost = n * 8 + out * 5 + taken.reduce((c, t) => c + hit(near, t), 0) * 2 + dots.reduce((c, t) => c + hit(r, t), 0);
          if (cost < low) { low = cost; best = [dx, dy, r]; }
        });
        taken.push(best[2]);
        el.style.setProperty("--dx", best[0] + "px");
        el.style.setProperty("--dy", best[1] + "px");
        // 점에서 표지판의 가장 가까운 곳까지 선
        const r = best[2], toMap = (n, o) => n / s - o, line = lines[+el.dataset.i];
        line.setAttribute("x1", toMap(x, OFF[0])); line.setAttribute("y1", toMap(y, OFF[1]));
        line.setAttribute("x2", toMap(Math.max(r[0] + 8, Math.min(r[2] - 8, x)), OFF[0]));
        line.setAttribute("y2", toMap(Math.max(r[1] + 4, Math.min(r[3] - 4, y)), OFF[1]));
      });
    }

    // 손가락 1개 = 밀기, 2개 = 벌리기·오므리기
    const pts = new Map();
    let moved = false;
    const local = e => { const r = box.getBoundingClientRect(); return [e.clientX - r.left - box.clientLeft, e.clientY - r.top - box.clientTop]; };
    box.onpointerdown = e => {
      if (e.button) return;
      if (!pts.size) moved = false;
      pts.set(e.pointerId, { p: local(e), from: local(e) });
      if (pts.size > 1) moved = true;
    };
    box.onpointermove = e => {
      const me = pts.get(e.pointerId);
      if (!me) return;
      const p = local(e);
      if (!moved && Math.hypot(p[0] - me.from[0], p[1] - me.from[1]) < 8) return;
      if (!moved) { moved = true; me.p = p; }
      if (!box.hasPointerCapture(e.pointerId)) box.setPointerCapture(e.pointerId);
      const other = [...pts.entries()].find(([id]) => id !== e.pointerId);
      if (other) {
        const o = other[1].p, dist = q => Math.max(1, Math.hypot(q[0] - o[0], q[1] - o[1]));
        const mid = q => [(q[0] + o[0]) / 2, (q[1] + o[1]) / 2], a = mid(me.p), b = mid(p);
        zoomAt(view.s * dist(p) / dist(me.p), a[0], a[1]);
        apply({ s: view.s, x: view.x + b[0] - a[0], y: view.y + b[1] - a[1] });
      } else {
        apply({ s: view.s, x: view.x + p[0] - me.p[0], y: view.y + p[1] - me.p[1] });
      }
      me.p = p;
    };
    box.onpointerup = box.onpointercancel = e => pts.delete(e.pointerId);
    box.onpointerleave = e => { if (!box.hasPointerCapture(e.pointerId)) pts.delete(e.pointerId); };
    // 마우스로 누를 때 포커스가 가면 브라우저가 끝에 걸친 표지판 쪽으로 창을 밀어 클릭이 빗나감
    box.onmousedown = e => e.preventDefault();
    // 민 뒤에 장소가 눌리지 않게 (키보드로 누른 click은 detail이 0)
    box.addEventListener("click", e => { if (moved && e.detail) { e.stopPropagation(); e.preventDefault(); } }, true);
    // 트랙패드 벌리기, Ctrl+휠
    box.addEventListener("wheel", e => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      zoomAt(view.s * Math.exp(-e.deltaY / 100), ...local(e));
    }, { passive: false });
    // 키보드로 창 밖의 표지판에 갔을 때 그 자리로 이동
    box.addEventListener("focusin", e => {
      box.scrollTo(0, 0);
      if (e.target.matches(".sign:focus-visible")) centerOn(pos(+e.target.dataset.i));
    });

    const step = k => zoomAt(view.s * k, box.clientWidth / 2, box.clientHeight / 2, true);
    btn("in").onclick = () => step(1.4);
    btn("out").onclick = () => step(1 / 1.4);
    btn("all").onclick = () => {
      if (isAll()) return apply(back || home(), true);
      back = view;
      apply({ s: min(), x: 0, y: 0 }, true);
    };

    root.centerMap = centerOn;
    apply(view || home());
    if (document.fonts) document.fonts.ready.then(() => { if (box.isConnected) placeSigns(); }); // 글꼴이 오면 표지판 폭이 달라짐
    onresize = () => { if (box.isConnected) { laid = 0; apply(view); } };
  }

  // 둘이 길을 따라 걸어간 뒤 요약 열기
  function open(root, i) {
    if (busy) return;
    busy = true;
    const to = STOPS.indexOf(i);
    const el = root.querySelector(".walkers");
    const path = root.querySelector(".trail path");
    const lengthAt = n => { // 길 시작부터 n번째 장소까지의 길이
      const p = path.cloneNode();
      p.setAttribute("d", trailPath(STOPS.slice(0, n + 1)));
      return n ? p.getTotalLength() : 0;
    };
    const all = path.getTotalLength();
    // 마지막 구간의 휘는 정도가 조금 달라 길이가 어긋날 수 있어 도착점은 stop()으로 맞춤
    const a = Math.min(all, lengthAt(at)), b = Math.min(all, lengthAt(to));
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ms = reduce || at === to ? 0 : Math.min(2400, Math.max(500, Math.abs(b - a) * 5));
    const put = ([x, y]) => { el.style.left = x + "px"; el.style.top = y + "px"; };

    root.centerMap(pos(i));
    el.classList.toggle("is-walking", ms > 0);
    let t0;
    requestAnimationFrame(function step(now) {
      if (!root.isConnected) { at = to; busy = false; return; } // 걷는 중에 다른 화면으로 감
      t0 = t0 || now;
      const t = ms ? Math.min(1, (now - t0) / ms) : 1;
      if (t < 1) {
        const q = path.getPointAtLength(a + (b - a) * (t * t * (3 - 2 * t)));
        put([q.x, q.y]);
        return requestAnimationFrame(step);
      }
      at = to;
      busy = false;
      const got = Store.visit(i); // 요약을 연 순간 방문 기록
      render(root);
      App.refreshCoins();
      Place.openSummary(i);
      if (got) {
        App.toast(Store.allVisited() && CFG.places[i].type !== "plan"
          ? `추억을 모두 봤어요! 코인 ${got}개를 받았어요`
          : `코인 ${got}개를 받았어요`);
      }
    });
  }

  return { render };
})();
