// 동전, 캡슐 뽑기, 기록
const Gacha = (() => {
  const fmt = t => {
    const d = new Date(t);
    const two = n => String(n).padStart(2, "0");
    return `${d.getFullYear()}.${two(d.getMonth() + 1)}.${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
  };

  function render(root) {
    const s = Store.get();
    const prizes = Store.prizes;
    const got = new Set(s.draws.map(d => d.prize));
    const done = Store.remaining().length === 0;
    const state = done ? "선물을 전부 뽑았어요"
      : s.coins ? `코인 ${s.coins}개 · 무엇이 나올지 몰라요`
      : "코인이 없어요 · 추억을 둘러보면 생겨요";

    root.innerHTML = `
      <div class="page-head">
        <p class="eyebrow">WINTER EVENT</p>
        <h1 class="page-title">선물 뽑기</h1>
      </div>
      <section class="card machine-card">
        <img class="ring" src="assets/gacha/machine-circle.svg" alt="">
        <div class="machine">
          <img src="assets/gacha/machine.png" alt="캡슐 뽑기 기계">
          <span class="coin"><img src="assets/icons/star.svg" alt=""></span>
          <button class="knob" aria-label="손잡이 돌리기" disabled></button>
          <button class="ball" aria-label="캡슐 열기" hidden></button>
        </div>
        <p class="machine-state" aria-live="polite">${state}</p>
      </section>
      <button class="btn btn-primary draw-btn"${done || !s.coins ? " disabled" : ""}>
        ${done ? "전부 뽑았어요" : s.coins ? "코인 넣기" : "코인이 필요해요"}
      </button>
      <section class="card prizes">
        <div class="prizes-head">
          <h2 class="card-title"><img class="icon" src="assets/icons/gift-yellow.svg" alt="">들어 있는 선물</h2>
          <span class="chip chip-butter">${got.size} / ${prizes.length} 공개</span>
          <button class="history-btn"><img class="icon" src="assets/icons/history.svg" alt="">뽑기 기록</button>
        </div>
        ${prizes.map((p, i) => `
          <div class="prize${got.has(i) ? " is-got" : ""}">
            <span class="num">${i + 1}</span>
            <span class="name">${got.has(i) ? esc(p.name) : "???"}</span>
            ${got.has(i) ? '<span class="chip chip-mint">✓ 뽑음</span>' : ""}
          </div>`).join("")}
        <small>뽑으면 선물 이름이 목록에 나타나요.</small>
      </section>`;

    // 코인 넣기 → 손잡이 돌리기 → 캡슐 열기. 기계의 손잡이·캡슐을 직접 눌러도 됨
    const $ = c => root.querySelector(c);
    const btn = $(".draw-btn"), machine = $(".machine"), knob = $(".knob"), ball = $(".ball");
    const ms = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1;
    const say = (label, text) => { btn.textContent = label; $(".machine-state").textContent = text; };

    btn.onclick = function insert() {
      btn.disabled = true;
      machine.classList.add("has-coin");
      setTimeout(() => {
        say("손잡이 돌리기", "코인이 들어갔어요 · 손잡이를 돌려요");
        btn.disabled = knob.disabled = false;
        btn.onclick = knob.onclick = turn;
      }, 600 * ms);
    };
    function turn() {
      const prize = Store.draw(); // 결과 먼저 저장. 코인은 이때 줄어듦
      if (prize < 0) return render(root);
      btn.disabled = knob.disabled = true;
      App.refreshCoins();
      say("두근두근…", "캡슐이 나오고 있어요");
      machine.classList.add("is-turning");
      setTimeout(() => {
        ball.hidden = false;
        say("캡슐 열기", "캡슐이 나왔어요 · 눌러서 열어요");
        btn.disabled = false;
        btn.onclick = ball.onclick = () => { btn.disabled = ball.disabled = true; showResult(root, prize); };
      }, 1000 * ms);
    }
    root.querySelector(".history-btn").onclick = () => showHistory();
  }

  function modal(inner, onClose) {
    const wrap = document.createElement("div");
    wrap.innerHTML = `<div class="dim"></div><div class="modal" role="dialog" aria-modal="true">${inner}</div>`;
    document.getElementById("app").append(wrap);
    const close = () => { wrap.remove(); if (onClose) onClose(); };
    wrap.querySelector(".dim").onclick = close;
    wrap.querySelector("[data-close]").onclick = close;
    wrap.querySelector("[data-close]").focus();
  }

  // ── 04b 결과 ──
  function showResult(root, i) {
    const p = Store.prizes[i];
    modal(`
      <img class="capsule" src="assets/gacha/capsule-open.svg" alt="">
      <p class="kicker">두근두근, ${i + 1}번 캡슐!</p>
      <h2>${esc(p.name)}</h2>
      <p>${p.desc ? esc(p.desc) + "<br>" : ""}목록에 선물 이름이 공개됐어요!<br>캡처해서 ${esc(CFG.from)}에게 보내주세요.</p>
      <button class="btn btn-primary btn-arrow" data-close>목록에서 보기<img class="icon" src="assets/icons/arrow-dark.svg" alt=""></button>
      <small>뽑기 기록에도 저장됐어요 · 남은 코인 ${Store.get().coins}개</small>`,
      () => render(root));
  }

  // ── 뽑기 기록 ──
  function showHistory() {
    const draws = Store.get().draws.slice().reverse();
    modal(`
      <h2>뽑기 기록</h2>
      ${draws.length
        ? `<ul class="history">${draws.map(d => `<li>${esc(Store.prizes[d.prize].name)}<time>${fmt(d.at)}</time></li>`).join("")}</ul>`
        : "<p>아직 뽑은 선물이 없어요.</p>"}
      <button class="btn btn-primary" data-close>닫기</button>`);
  }

  return { render };
})();
