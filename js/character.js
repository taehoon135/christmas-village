// 산타·루돌프, 얼굴 편집 (걷기는 map.js)
const Character = (() => {
  const NAMES = { santa: "산타", deer: "루돌프" };
  // 몸 그림 안에서 얼굴 자리 (left, top, width, height %) — Figma 기본 얼굴 위치
  const FACE_BOX = { santa: [14.5, 23.7, 55.6, 25.2], deer: [24.4, 21.6, 50.2, 22.3] };
  const SIZE = { w: 240, h: 270 };

  // 우선순위: 이 폰에서 넣은 얼굴 > 관리자가 넣은 얼굴 > 기본 얼굴
  function face(kind) {
    const mine = Store.get().faces[kind];
    if (mine) return { src: mine, photo: true };
    const admin = CFG.characters && CFG.characters[kind];
    if (admin) return { src: "assets/characters/" + admin, photo: true };
    return { src: "assets/ui/face-" + kind + ".svg", photo: false };
  }

  function html(kind) {
    const [l, t, w, h] = FACE_BOX[kind];
    const f = face(kind);
    return `<span class="char char-${kind}">
      <img class="char-body" src="assets/ui/${kind}.png" alt="${NAMES[kind]}">
      <img class="char-face${f.photo ? " is-photo" : ""}" src="${esc(f.src)}" alt=""
        onerror="this.onerror=null;this.src='assets/ui/face-${kind}.svg';this.classList.remove('is-photo')"
        style="left:${l}%;top:${t}%;width:${w}%;height:${h}%">
    </span>`;
  }

  // ── 03 캐릭터 설정 ──
  function render(root) {
    let sel = "santa";
    let img = null;      // 고른 사진
    let pending = null;  // 저장 전 얼굴
    const v = { scale: 100, rot: 0, x: 0, y: 0 };
    const owner = { santa: CFG.from, deer: CFG.to };
    const SLIDERS = [
      ["scale", "크기", 50, 250, n => n + "%"],
      ["rot", "기울기", -30, 30, n => n + "°"]
    ];

    function paint() {
      root.innerHTML = `
        <div class="page-head">
          <p class="eyebrow" style="margin:0">VILLAGE FRIENDS</p>
          <h1 class="page-title">캐릭터 설정</h1>
          <p>지도를 걷는 산타와 루돌프에 우리 얼굴을 넣어요.</p>
        </div>
        <div class="chars">
          ${["santa", "deer"].map(k => `
            <button class="char-card${k === sel ? " is-on" : ""}" data-kind="${k}" aria-pressed="${k === sel}">
              <img class="ring" src="assets/ui/card-circle-${k === sel ? "on" : "off"}.svg" alt="">
              ${html(k)}
              <span class="name">${NAMES[k]}${owner[k] ? " · " + esc(owner[k]) : ""}</span>
              <span class="picked">선택</span>
            </button>`).join("")}
        </div>
        <section class="card face-box">
          <h2 class="card-title"><img class="icon" src="assets/icons/user-yellow.svg" alt="">얼굴 사진 넣기</h2>
          <label class="pick">
            <img src="${pending || "assets/ui/face-preview.svg"}" alt="">
            <span><b>사진 고르기</b><small>얼굴이 잘 보이는 사진 한 장</small></span>
            <input type="file" accept="image/*">
          </label>
          ${img ? `<div class="stage" tabindex="0" role="group" aria-label="얼굴 위치 맞추기. 끌거나 방향키로 움직여요">
            ${html(sel)}<small>얼굴을 끌어서 맞추고, 두 손가락으로 크기를 바꿔요</small></div>` : ""}
          ${SLIDERS.map(([k, label, min, max, fmt]) => `
            <div class="slider">
              <div class="slider-row"><label for="s-${k}">${label}</label><b data-out="${k}">${fmt(v[k])}</b></div>
              <input id="s-${k}" type="range" min="${min}" max="${max}" value="${v[k]}" data-k="${k}"${img ? "" : " disabled"}>
            </div>`).join("")}
          ${pending || Store.get().faces[sel] ? `<a class="face-file" download="${sel}.jpg" href="${pending || Store.get().faces[sel]}">
            얼굴 파일로 받기 (${sel}.jpg)<small>선물을 만드는 사람용 · assets/characters/ 에 넣어요</small></a>` : ""}
        </section>
        <div class="face-actions">
          <button class="btn btn-primary" data-act="save"${pending ? "" : " disabled"}>저장하기</button>
          <button class="btn btn-secondary" data-act="reset">되돌리기</button>
        </div>`;

      root.querySelectorAll(".char-card").forEach(b => b.onclick = () => {
        sel = b.dataset.kind; img = null; pending = null; paint();
      });
      root.querySelector(".pick input").onchange = e => {
        const file = e.target.files[0];
        if (!file) return;
        const url = URL.createObjectURL(file);
        const im = new Image();
        im.onload = () => { img = im; Object.assign(v, { scale: 100, rot: 0, x: 0, y: 0 }); draw(); paint(); root.querySelector(".stage").scrollIntoView({ block: "center" }); };
        im.onerror = () => App.toast("이 사진은 열 수 없어요");
        im.src = url;
      };
      SLIDERS.forEach(([k, , , , fmt]) => {
        root.querySelector(`#s-${k}`).oninput = e => {
          v[k] = +e.target.value;
          root.querySelector(`[data-out="${k}"]`).textContent = fmt(v[k]);
          draw();
          showPreview();
        };
      });
      if (img) setupStage(root.querySelector(".stage"));
      root.querySelector('[data-act="save"]').onclick = () => {
        const ok = Store.setFace(sel, pending);
        App.toast(ok ? "저장했어요. 지도에도 바로 보여요" : "저장 공간이 부족해서 지금만 보여요");
        img = null; pending = null; paint();
      };
      root.querySelector('[data-act="reset"]').onclick = () => {
        Store.setFace(sel, null);
        img = null; pending = null; paint();
        App.toast("기본 얼굴로 되돌렸어요");
      };
      if (pending) showPreview();
    }

    // 큰 캐릭터 위에서 얼굴 끌기·벌리기
    function setupStage(stage) {
      const pts = new Map();
      const ratio = () => SIZE.w / stage.querySelector(".char-face").offsetWidth; // 화면 px → 캔버스 px
      const lim = (n, m) => Math.max(-m, Math.min(m, n));
      function move(dx, dy) {
        v.x = lim(v.x + dx * ratio(), 400);
        v.y = lim(v.y + dy * ratio(), 400);
        draw(); showPreview();
      }
      stage.onpointerdown = e => { stage.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); };
      stage.onpointermove = e => {
        const old = pts.get(e.pointerId);
        if (!old) return;
        const now = [e.clientX, e.clientY];
        const other = [...pts.entries()].find(([id]) => id !== e.pointerId);
        pts.set(e.pointerId, now);
        if (!other) return move(now[0] - old[0], now[1] - old[1]);
        const dist = p => Math.max(1, Math.hypot(p[0] - other[1][0], p[1] - other[1][1]));
        v.scale = Math.max(50, Math.min(250, v.scale * dist(now) / dist(old)));
        root.querySelector("#s-scale").value = v.scale;
        root.querySelector('[data-out="scale"]').textContent = Math.round(v.scale) + "%";
        draw(); showPreview();
      };
      stage.onpointerup = stage.onpointercancel = e => pts.delete(e.pointerId);
      stage.onkeydown = e => {
        const d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key];
        if (d) { e.preventDefault(); move(...d); }
      };
    }

    // 240×270 캔버스에 사진을 맞춰 그림 (얼굴 저장 크기)
    function draw() {
      const c = document.createElement("canvas");
      c.width = SIZE.w; c.height = SIZE.h;
      const g = c.getContext("2d");
      const k = Math.max(SIZE.w / img.width, SIZE.h / img.height) * v.scale / 100;
      g.translate(SIZE.w / 2 + v.x, SIZE.h / 2 + v.y);
      g.rotate(v.rot * Math.PI / 180);
      g.scale(k, k);
      g.drawImage(img, -img.width / 2, -img.height / 2);
      pending = c.toDataURL("image/jpeg", 0.85);
    }

    function showPreview() {
      root.querySelectorAll(`.char-card[data-kind="${sel}"] .char-face, .stage .char-face`).forEach(f => {
        f.src = pending;
        f.classList.add("is-photo");
      });
      root.querySelector(".pick img").src = pending;
      root.querySelector(".face-file").href = pending;
    }

    paint();
  }

  return { html, render };
})();
