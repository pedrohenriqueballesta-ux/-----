export const DURACAO_FALA_LOCAL = 6;

function linhasDaFala(ctx, texto, limite) {
  const linhas = [];
  let linha = '';
  for (const palavra of texto.split(' ')) {
    const candidata = linha ? linha + ' ' + palavra : palavra;
    if (ctx.measureText(candidata).width <= limite) {
      linha = candidata;
      continue;
    }
    if (linha) linhas.push(linha);
    linha = '';
    for (const letra of palavra) {
      if (linha && ctx.measureText(linha + letra).width > limite) {
        linhas.push(linha);
        linha = '';
      }
      linha += letra;
    }
  }
  if (linha) linhas.push(linha);
  return linhas;
}

export function desenharFalaLocal(ctx, fala, x, y, larguraTela) {
  ctx.save();
  ctx.font = '700 14px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const linhas = linhasDaFala(ctx, fala.texto, Math.min(260, larguraTela - 36));
  const largura = Math.max(20, ...linhas.map(linha => ctx.measureText(linha).width)) + 18;
  const altura = 18 * linhas.length + 10;
  const centro = Math.max(largura / 2 + 4, Math.min(larguraTela - largura / 2 - 4, x));
  const base = Math.max(altura + 4, y - 6);
  const ponta = Math.max(centro - largura / 2 + 7, Math.min(centro + largura / 2 - 7, x));

  ctx.fillStyle = '#0c1a2ff5';
  ctx.strokeStyle = '#5379a0';
  ctx.lineWidth = 1;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(centro - largura / 2, base - altura, largura, altura, 6);
  else ctx.rect(centro - largura / 2, base - altura, largura, altura);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(ponta - 5, base - 1);
  ctx.lineTo(ponta + 5, base - 1);
  ctx.lineTo(x, base + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffe28d';
  linhas.forEach((linha, i) => ctx.fillText(linha, centro, base - altura + 14 + 18 * i));
  ctx.restore();
}
