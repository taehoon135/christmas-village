// 화면 전환, 헤더·하단 바, 설정 (마지막에 로드)
const App = (() => {
  const app = document.getElementById("app");
  const TABS = [
    ["character", "캐릭터", "user"],
    ["map", "지도", "map"],
    ["gacha", "뽑기권", "gift"],
    ["settings", "설정", "settings"]
  ];

  const header = () => `
    <header class="header">
      <div class="brand"><span class="brand-logo"><img class="icon" src="assets/icons/snow.svg" alt=""></span>크리스마스 마을</div>
      <div class="coin-chip" aria-label="남은 코인"><img class="icon" src="assets/icons/star.svg" alt=""><span class="coin-count">${Store.get().coins}</span></div>
    </header>`;

  const nav = on => `
    <nav class="nav">
      ${TABS.map(([id, label, icon]) => `
        <button class="tab${id === on ? " is-on" : ""}" data-go="${id}"${id === on ? ' aria-current="page"' : ""}>
          <span class="tab-pill"><img class="icon" src="assets/icons/${icon}-${id === on ? "yellow" : "gray"}.svg" alt="">
            ${id === "gacha" ? '<span class="tab-count"></span>' : ""}</span>
          ${label}
        </button>`).join("")}
    </nav>`;

  function go(name, arg) {
    document.querySelectorAll(".dim").forEach(d => d.parentNode.remove()); // 열린 팝업 닫기
    if (name === "login") {
      app.className = "";
      return Login.render(app, () => {
        const got = Store.login();
        go("map");
        if (got) toast(`환영해요! 코인 ${got}개를 받았어요`);
      });
    }
    if (name === "detail") { // 자세히 보기: 헤더·하단 바 없음
      app.className = "";
      app.innerHTML = '<main class="screen" id="screen"></main>';
      Place.renderDetail(document.getElementById("screen"), arg);
      return window.scrollTo(0, 0);
    }

    app.className = "has-nav";
    app.innerHTML = header() + '<main class="screen" id="screen"></main>' + nav(name);
    const screen = document.getElementById("screen");
    ({ map: MapView.render, character: Character.render, gacha: Gacha.render, settings })[name](screen);
    app.querySelectorAll("[data-go]").forEach(b => b.onclick = () => go(b.dataset.go));
    refreshCoins();
    window.scrollTo(0, 0);
  }

  function refreshCoins() {
    const n = Store.get().coins;
    app.querySelectorAll(".coin-count").forEach(el => el.textContent = n);
    const badge = app.querySelector(".tab-count");
    if (badge) { badge.textContent = n; badge.hidden = !n; }
  }

  function toast(msg) {
    const t = document.createElement("div");
    t.className = "toast";
    t.setAttribute("role", "status");
    t.textContent = msg;
    document.body.append(t);
    setTimeout(() => t.remove(), 2700);
  }

  // ── 설정 ──
  function settings(root) {
    root.innerHTML = `
      <div class="page-head">
        <p class="eyebrow">SETTINGS</p>
        <h1 class="page-title">설정</h1>
      </div>
      <section class="card settings">
        ${music ? `<label class="row"><span>배경음악${CFG.music === true ? "<small>Jingle Bells (Calm) · Kevin MacLeod</small>" : ""}</span><input type="checkbox" data-act="music"${Store.get().music ? " checked" : ""}></label>` : ""}
        <label class="row"><span>눈 내리는 효과</span><input type="checkbox" data-act="snow"${Store.get().snow ? " checked" : ""}></label>
        <div class="row">
          <span>내 기록 초기화<small>방문·코인·뽑기·얼굴이 처음으로 돌아가요</small></span>
          <button class="btn btn-secondary" data-act="reset">초기화</button>
        </div>
        <div class="row"><span>만든 사람<small>${esc(CFG.from)}이(가) ${esc(CFG.to)}에게</small></span></div>
        <div class="row"><span>출처<small>그림·글꼴 출처는 CREDITS.md에 있어요</small></span></div>
      </section>`;
    root.querySelector('[data-act="snow"]').onchange = e => { Store.setSnow(e.target.checked); Snow.set(e.target.checked); };
    if (music) root.querySelector('[data-act="music"]').onchange = e => { Store.setMusic(e.target.checked); playMusic(); };
    root.querySelector('[data-act="reset"]').onclick = () => {
      if (!confirm("내 기록을 모두 지울까요? 되돌릴 수 없어요.")) return;
      Store.reset();
      Snow.set(true);
      go("login");
    };
  }

  // ── 배경음악 ── config.music: false | true(기본 곡) | "파일이름.mp3" (assets/sound/)
  const music = CFG.music && new Audio("assets/sound/" + (CFG.music === true ? "jingle-bells-calm.mp3" : CFG.music));
  if (music) { music.loop = true; music.volume = 0.4; }
  function playMusic() {
    if (!music) return;
    if (Store.get().music && !document.hidden) music.play().catch(() => {}); // 자동 재생이 막혀도 그냥 넘어감
    else music.pause();
  }
  // 브라우저는 손을 댄 뒤에만 소리를 내줌 → 첫 터치·키 입력 때 시작
  if (music) {
    const start = () => { playMusic(); if (!music.paused) ["pointerdown", "keydown"].forEach(t => removeEventListener(t, start)); };
    ["pointerdown", "keydown"].forEach(t => addEventListener(t, start));
    document.addEventListener("visibilitychange", playMusic); // 다른 앱으로 가면 멈춤
  }

  // 시작
  document.title = CFG.pageTitle || "크리스마스 마을";
  Snow.set(Store.get().snow);
  go(Store.get().loggedIn ? "map" : "login");

  return { go, toast, refreshCoins };
})();
