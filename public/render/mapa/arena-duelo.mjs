// Arena de Duelo: ringue simples desenhado em código, PROVISÓRIO até a arte própria.
export function desenharPisoArena(ctx, { w, h }) {
  const lajota = 60;
  ctx.fillStyle = '#5b4a3a'; ctx.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += lajota) for (let x = 0; x < w; x += lajota) {
    ctx.fillStyle = (x + y) / lajota % 2 ? '#c9b48a' : '#d6c39b';
    if (x >= lajota && y >= lajota && x < w - lajota && y < h - lajota) ctx.fillRect(x, y, lajota, lajota);
  }
  ctx.strokeStyle = '#8b6b3f55'; ctx.lineWidth = 2; ctx.beginPath();
  for (let x = lajota; x <= w - lajota; x += lajota) { ctx.moveTo(x, lajota); ctx.lineTo(x, h - lajota); }
  for (let y = lajota; y <= h - lajota; y += lajota) { ctx.moveTo(lajota, y); ctx.lineTo(w - lajota, y); }
  ctx.stroke();
  ctx.strokeStyle = '#a5333a'; ctx.lineWidth = 8; ctx.strokeRect(lajota, lajota, w - 2 * lajota, h - 2 * lajota);
  ctx.strokeStyle = '#a5333a99'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(w / 2, h / 2, 110, 0, Math.PI * 2); ctx.stroke();
}
