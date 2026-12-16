// 방문·동전·뽑기·얼굴 저장 (localStorage, config.id로 구분)
const CFG = window.GIFT_CONFIG;

// config 글자를 HTML에 넣을 때 사용
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const Store = (() => {
  const KEY = "xmas-village:" + CFG.id;
  const fresh = () => ({ loggedIn: false, coins: 0, granted: {}, visited: [], draws: [], faces: {}, snow: true, music: true });
  let s = fresh();
  try { s = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}

  // 저장이 막히거나 가득 차도 앱은 계속 동작. 실패하면 false
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch (e) { return false; } };

  const coinCfg = (CFG.gacha && CFG.gacha.coins) || {};
  const memoryIdx = CFG.places.map((p, i) => (p.type === "plan" ? -1 : i)).filter(i => i >= 0);
  const prizes = ((CFG.gacha && CFG.gacha.prizes) || []).map(p => (typeof p === "string" ? { name: p } : p));

  // 조건(key)마다 한 번만 지급
  function grant(key, n) {
    if (s.granted[key] || !(n > 0)) return 0;
    s.granted[key] = true;
    s.coins += n;
    save();
    return n;
  }
  const allVisited = () => memoryIdx.every(i => s.visited.includes(i));
  const remaining = () => prizes.map((_, i) => i).filter(i => !s.draws.some(d => d.prize === i));

  return {
    get: () => s,
    prizes,
    memoryIdx,
    allVisited,
    remaining,
    login() { s.loggedIn = true; save(); return grant("firstLogin", coinCfg.firstLogin); },
    // 요약을 연 순간 호출. 받은 동전 수를 돌려줌
    visit(i) {
      if (!s.visited.includes(i)) { s.visited.push(i); save(); }
      if (CFG.places[i].type === "plan") return 0;
      let got = grant("place" + i, coinCfg.eachPlace);
      if (allVisited()) got += grant("allVisited", coinCfg.allVisited);
      return got;
    },
    // 결과를 먼저 저장하고 상품 번호를 돌려줌. 못 뽑으면 -1
    draw() {
      const left = remaining();
      if (s.coins < 1 || !left.length) return -1;
      const prize = left[Math.floor(Math.random() * left.length)];
      s.coins -= 1;
      s.draws.push({ prize, at: Date.now() });
      save();
      return prize;
    },
    setFace(kind, dataUrl) {
      if (dataUrl) s.faces[kind] = dataUrl; else delete s.faces[kind];
      return save();
    },
    setSnow(on) { s.snow = on; save(); },
    setMusic(on) { s.music = on; save(); },
    reset() { s = fresh(); try { localStorage.removeItem(KEY); } catch (e) {} }
  };
})();
