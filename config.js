// 관리자가 고치는 유일한 파일. 아래는 가상의 예시입니다.
window.GIFT_CONFIG = {
  id: "haneul-2026",            // 기록을 구분하는 이름 (영어·숫자·-)
  pageTitle: "하늘이의 크리스마스 마을",
  to: "하늘이",
  from: "바다",

  login: {
    question: "우리가 처음 만난 날은? (년월일 8자리)",
    answer: "20250101",
    hint: "추운 겨울이었어"
  },

  // type: memory(추억) | plan(앞으로의 계획). 합쳐서 3~6곳, memory는 1곳 이상
  // 고르기: area(동네), tag(태그 1개), memo(받는 사람의 한마디)
  // pos: [x, y] 서울 지도 위 위치 (가로 -330~650, 세로 -260~573). 비우면 area의 구(예: 성동구)에 자동 배치
  places: [
    { type: "memory", name: "성수 첫 데이트 카페", date: "2025.01.01", area: "성동구 성수동", tag: "첫 데이트",
      summary: "어색해서 커피만 세 잔 마신 날. 나올 때쯤 겨우 웃음이 터졌지.",
      photos: ["seongsu-1.webp", "seongsu-2.webp"],
      story: "창가 자리에서 처음으로 서로의 겨울 이야기를 했어.\n집에 가는 길까지 계속 이야기했지.",
      memo: "다음엔 내가 커피 살게!" },
    { type: "memory", name: "남산 타워", date: "2025.03.14",
      summary: "케이블카 줄이 너무 길었던 날",
      photos: ["namsan-1.webp", "namsan-2.webp"],
      story: "결국 걸어 올라갔는데 그게 더 좋았어." },
    { type: "memory", name: "반포 한강공원", date: "2025.05.05",
      summary: "분수 보면서 김밥 먹은 날",
      photos: ["banpo-1.webp"],
      story: "돗자리를 깜빡해서 신문지 깔고 앉았지." },
    { type: "memory", name: "롯데월드", date: "2025.08.15",
      summary: "회전목마만 세 번 탄 날",
      photos: ["lotteworld-1.webp", "lotteworld-2.webp"],
      story: "무서운 건 하나도 못 탔지만 제일 많이 웃었어." },
    { type: "plan", name: "광화문 크리스마스", date: "2026.12.24", pos: [153, 139],
      summary: "같이 트리 보러 가기",
      photos: [],
      story: "따뜻한 코코아 들고 마켓 구경하자." }
  ],

  // 비우면 기본 얼굴. 파일은 assets/characters/ 에
  characters: { santa: "", deer: "" },

  gacha: {
    coins: { firstLogin: 1, eachPlace: 0, allVisited: 1 },   // 0이면 지급 안 함
    // 이름만 쓰거나 { name: "...", desc: "설명" }
    prizes: [
      { name: "소원 들어주기권", desc: "무엇이든 한 가지 소원을 들어줄게요." },
      "저녁 메뉴 선택권", "영화 데이트", "손편지 1통", "깜짝 선물"
    ]
  },

  // 배경음악: false(끔) | true(기본 곡 Jingle Bells) | "내곡.mp3" (assets/sound/ 에 넣기)
  music: true
};
