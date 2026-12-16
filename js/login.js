// 로그인: config.login 질문/답, 숫자만 비교
const Login = (() => {
  const digits = s => String(s).replace(/\D/g, "");

  // 답에 숫자가 있으면 숫자만 비교 (2025.01.01도 통과), 아니면 공백 빼고 비교
  function matches(input, answer) {
    const a = digits(answer);
    if (a) return digits(input) === a;
    const norm = s => String(s).replace(/\s/g, "").toLowerCase();
    return norm(input) === norm(answer);
  }

  function render(root, onDone) {
    const q = CFG.login.question;
    const m = q.match(/^(.*?)\s*\(([^)]*)\)\s*$/); // "질문 (안내)" → 질문 / 안내
    const label = m ? m[1] : q;
    const placeholder = m ? m[2] : "정답";
    const first = (CFG.gacha && CFG.gacha.coins && CFG.gacha.coins.firstLogin) || 0;

    root.innerHTML = `
      <section class="screen login">
        <div class="login-art">
          <div class="login-chars">${Character.html("santa")}${Character.html("deer")}</div>
        </div>
        <form class="login-sheet" novalidate>
          <div class="handle"></div>
          <h1>우리 마을에 오신 걸 환영해요</h1>
          <p class="lead">${esc(CFG.to)}에게 보낸 작은 겨울 선물이에요.${first ? ` 입장하면 첫 코인 ${first}개를 받아요.` : ""}</p>
          <label for="answer">${esc(label)}</label>
          <input id="answer" autocomplete="off" placeholder="${esc(placeholder)}"
            ${digits(CFG.login.answer) ? 'inputmode="numeric"' : ""}>
          <p class="hint" aria-live="polite" hidden></p>
          <button class="btn btn-primary btn-arrow" type="submit">마을에 들어가기<img class="icon" src="assets/icons/arrow-dark.svg" alt=""></button>
          <p class="note">기록은 이 브라우저에만 남아요. 처음 연 곳에서 계속 봐주세요.</p>
        </form>
      </section>`;

    const form = root.querySelector("form");
    const input = root.querySelector("#answer");
    const hint = root.querySelector(".hint");
    form.onsubmit = e => {
      e.preventDefault();
      if (matches(input.value, CFG.login.answer)) return onDone();
      hint.hidden = false;
      hint.textContent = CFG.login.hint ? "힌트: " + CFG.login.hint : "다시 한 번 생각해 볼까요?";
      input.classList.remove("shake");
      void input.offsetWidth; // 흔들림 다시 재생
      input.classList.add("shake");
      input.select();
    };
  }

  return { render, matches };
})();
