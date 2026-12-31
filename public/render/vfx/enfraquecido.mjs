// Sinal de "enfraquecido pelo Boo" (30/12/2026, PROVISÓRIO): ícone rosa ao lado da placa do nome, piscando no último segundo.
// O ícone é desenhado uma única vez e depois só carimbado. Nunca usar filtro ou sombra aqui: foi o que pesou na Lua e na Fenda.
const TAMANHO = 16, ESCALA = 2;
const icones = {};

// 'fraco': seta para baixo (bate menos). 'quebra': escudo rachado (toma mais dano).
function criarIcone(tipo) {
  const c = document.createElement('canvas'); c.width = c.height = TAMANHO * ESCALA;
  const x = c.getContext('2d'); x.scale(ESCALA, ESCALA);
  x.beginPath(); x.arc(8, 8, 7, 0, Math.PI * 2); x.fillStyle = tipo === 'quebra' ? '#7a3510' : '#7a1f56'; x.fill(); x.lineWidth = 1.5; x.strokeStyle = tipo === 'quebra' ? '#ffb45e' : '#ffa6dc'; x.stroke();
  if (tipo === 'quebra') {
    x.beginPath(); x.moveTo(4.2, 4.4); x.lineTo(11.8, 4.4); x.lineTo(11.8, 8.2); x.quadraticCurveTo(11.4, 11, 8, 12.8); x.quadraticCurveTo(4.6, 11, 4.2, 8.2); x.closePath(); x.fillStyle = '#ffe2bd'; x.fill();
    x.beginPath(); x.moveTo(8.8, 4); x.lineTo(7, 7.2); x.lineTo(9.2, 8.8); x.lineTo(7.6, 13); x.lineWidth = 1.4; x.strokeStyle = '#7a3510'; x.stroke();
    return c;
  }
  x.beginPath(); x.moveTo(6.2, 3.8); x.lineTo(9.8, 3.8); x.lineTo(9.8, 7.6); x.lineTo(12.2, 7.6); x.lineTo(8, 12.4); x.lineTo(3.8, 7.6); x.lineTo(6.2, 7.6); x.closePath();
  x.fillStyle = '#ffd9f0'; x.fill();
  return c;
}

export function desenharEnfraquecido(ctx, x, y, ate, time, tipo = 'fraco') {
  if (!(ate > time) || (ate - time < 1 && Math.floor((ate - time) * 6) % 2)) return;
  const icone = icones[tipo] ??= criarIcone(tipo);
  ctx.drawImage(icone, Math.round(x - TAMANHO / 2), Math.round(y - TAMANHO / 2), TAMANHO, TAMANHO);
}
