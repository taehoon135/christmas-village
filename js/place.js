// 장소 요약(옆 화면), 자세히 보기
const Place = (() => {
  const MISSING = "this.parentNode.classList.add('is-missing');this.remove()";

  function photo(p, name) {
    if (p.type === "plan" && !name) return `<div class="photo is-plan"></div>`;
    if (!name) return `<div class="photo is-empty"></div>`;
    return `<div class="photo"><img src="assets/photos/${esc(name)}" alt="${esc(p.name)} 사진" onerror="${MISSING}"></div>`;
  }

  const label = (p, i) => p.type === "plan"
    ? "계획"
    : "추억 " + String(Store.memoryIdx.indexOf(i) + 1).padStart(2, "0");

  // ── 02b 옆 화면 ──
  function openSummary(i) {
    const p = CFG.places[i];
    const plan = p.type === "plan";
    const wrap = document.createElement("div");
    wrap.innerHTML = `
      <div class="dim"></div>
      <aside class="side" role="dialog" aria-modal="true" aria-labelledby="side-title">
        <div class="side-top">
          <h2 id="side-title">${esc(p.name)}</h2>
          <button class="btn-close" aria-label="닫기"><img class="icon" src="assets/icons/close.svg" alt=""></button>
        </div>
        ${photo(p, (p.photos || [])[0])}
        <p class="meta">${esc(p.date)} · ${plan ? "곧 만나요" : "방문 완료"}</p>
        <p class="summary">${esc(p.summary)}</p>
        <button class="btn btn-primary btn-arrow" data-act="more">자세히 보기<img class="icon" src="assets/icons/arrow-dark.svg" alt=""></button>
      </aside>`;
    document.getElementById("app").append(wrap);

    const close = () => { wrap.remove(); document.removeEventListener("keydown", onKey); };
    const onKey = e => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    wrap.querySelector(".dim").onclick = close;
    wrap.querySelector(".btn-close").onclick = close;
    wrap.querySelector('[data-act="more"]').onclick = () => { close(); App.go("detail", i); };
    wrap.querySelector(".btn-close").focus();
  }

  // ── 02c 자세히 보기 ──
  function renderDetail(root, i) {
    const p = CFG.places[i];
    const plan = p.type === "plan";
    const photos = p.photos || [];
    const n = Math.max(photos.length, 1);

    root.innerHTML = `
      <div class="detail">
        <div class="detail-top">
          <button class="back" data-act="back"><img class="icon" src="assets/icons/arrow-light.svg" alt="">지도로</button>
          <span class="chip chip-butter">${label(p, i)}</span>
        </div>
        <div class="carousel-wrap">
          <div class="carousel" tabindex="0" aria-label="사진, 옆으로 넘겨서 보기">
            ${photos.length ? photos.map(f => photo(p, f)).join("") : photo(p)}
          </div>
          ${n > 1 ? `<span class="chip count">1 / ${n}</span>` : ""}
        </div>
        ${n > 1 ? `<div class="dots">${photos.map((_, k) => `<i${k ? "" : ' class="is-on"'}></i>`).join("")}</div>` : ""}
        <p class="meta">${esc(p.date)}${p.area ? " · " + esc(p.area) : ""}</p>
        <h1>${esc(p.name)}</h1>
        <div class="tags">
          <span class="chip ${plan ? "chip-butter" : "chip-mint"}">${plan ? "★ 곧 만나요" : "✓ 방문 완료"}</span>
          ${p.tag ? `<span class="chip">${esc(p.tag)}</span>` : ""}
        </div>
        <section class="story">
          <h2>${plan ? "우리의 계획" : "그날의 이야기"}</h2>
          <p>${esc(p.story)}</p>
        </section>
        ${p.memo ? `<p class="memo"><small>${esc(CFG.to)}의 한마디</small><span>${esc(p.memo)}</span></p>` : ""}
        ${n > 1 ? `
          <h2 class="thumbs-title">사진 더 보기</h2>
          <div class="thumbs">${photos.map((f, k) => `
            <button data-k="${k}" class="${k ? "" : "is-on"}" aria-label="사진 ${k + 1}">
              <img src="assets/photos/${esc(f)}" alt="" onerror="this.remove()"></button>`).join("")}
          </div>` : ""}
      </div>`;

    root.querySelector('[data-act="back"]').onclick = () => App.go("map");
    if (n < 2) return;

    const car = root.querySelector(".carousel");
    const count = root.querySelector(".count");
    const dots = root.querySelectorAll(".dots i");
    const thumbs = root.querySelectorAll(".thumbs button");
    car.addEventListener("scroll", () => {
      const k = Math.round(car.scrollLeft / car.clientWidth);
      count.textContent = `${k + 1} / ${n}`;
      dots.forEach((d, j) => d.classList.toggle("is-on", j === k));
      thumbs.forEach((t, j) => t.classList.toggle("is-on", j === k));
    }, { passive: true });
    thumbs.forEach(t => t.onclick = () => car.scrollTo({ left: +t.dataset.k * car.clientWidth, behavior: "smooth" }));
  }

  return { openSummary, renderDetail };
})();
