// store.js 확인용: node js/store.check.js  (배포와 무관)
const fs = require("fs");
const mem = {};
global.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; }, removeItem: k => { delete mem[k]; } };
global.window = { GIFT_CONFIG: {
  id: "t", places: [{ type: "memory" }, { type: "plan" }, { type: "memory" }],
  gacha: { coins: { firstLogin: 1, eachPlace: 1, allVisited: 2 }, prizes: ["a", "b", { name: "c" }] }
} };
const { Store } = new Function(fs.readFileSync(__dirname + "/store.js", "utf8") + "; return { Store };")();
const ok = (c, m) => { if (!c) throw new Error(m); };

ok(Store.login() === 1 && Store.login() === 0, "첫 로그인 1번만");
ok(Store.visit(0) === 1 && Store.visit(0) === 0, "장소마다 1번만");
ok(Store.visit(1) === 0, "계획 장소는 지급 없음");
ok(Store.visit(2) === 3, "마지막 추억 = eachPlace + allVisited");
ok(Store.get().coins === 5, "합계");
const got = [Store.draw(), Store.draw(), Store.draw()];
ok(new Set(got).size === 3 && got.every(i => i >= 0), "중복 없이 뽑기");
ok(Store.draw() === -1 && Store.get().coins === 2, "전부 뽑으면 남은 동전 안 씀");
ok(JSON.parse(mem["xmas-village:t"]).draws.length === 3, "저장됨");
console.log("store OK");
