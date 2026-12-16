// 눈 효과 (그림은 css/base.css의 .snow, 여기서는 켜고 끄기만)
const Snow = {
  set(on) { document.body.classList.toggle("no-snow", !on); }
};
