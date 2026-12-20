// Fenda Dimensional (19/12/2026): rasgo roxo no chão onde um mob da hunt "virou" fenda, e a marca dos invasores.
// Arte nossa, desenhada no canvas (PROVISÓRIA): núcleo escuro, borda irregular violeta que pulsa e faíscas girando.
// O fantasma translúcido do mob por cima da fenda é desenhado em client/game.mjs (drawMob com `fantasma`).

const TAU = Math.PI * 2;

// Rasgo no chão: fica por baixo de tudo (camada do chão, como o portal).
export function desenharFenda(ctx, x, y, tempo) {
  const pulso = .5 + .5 * Math.sin(tempo * 3.2);
  ctx.save();
  // Brilho no chão.
  const brilho = ctx.createRadialGradient(x, y, 4, x, y, 56);
  brilho.addColorStop(0, `rgba(190, 90, 255, ${.45 + .2 * pulso})`);
  brilho.addColorStop(1, 'rgba(120, 40, 200, 0)');
  ctx.fillStyle = brilho;
  ctx.beginPath(); ctx.ellipse(x, y, 56, 24, 0, 0, TAU); ctx.fill();
  // Borda irregular (o rasgo), que se mexe devagar.
  const pontos = 18;
  ctx.beginPath();
  for (let i = 0; i <= pontos; i++) {
    const a = i / pontos * TAU, ruido = 1 + .22 * Math.sin(a * 5 + tempo * 2.4) + .12 * Math.sin(a * 9 - tempo * 3.1);
    const px = x + Math.cos(a) * 32 * ruido, py = y + Math.sin(a) * 13 * ruido;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
  const nucleo = ctx.createRadialGradient(x, y, 1, x, y, 32);
  nucleo.addColorStop(0, '#05000c'); nucleo.addColorStop(.6, '#1d0638'); nucleo.addColorStop(1, '#6a1fb0');
  ctx.fillStyle = nucleo; ctx.fill();
  ctx.lineWidth = 2 + pulso; ctx.strokeStyle = `rgba(226, 150, 255, ${.7 + .3 * pulso})`;
  ctx.shadowColor = '#c46bff'; ctx.shadowBlur = 12; ctx.stroke();
  // Faíscas girando em volta.
  ctx.shadowBlur = 6;
  for (let i = 0; i < 7; i++) {
    const a = tempo * (1.1 + i * .07) + i * TAU / 7, r = 36 + 6 * Math.sin(tempo * 2 + i);
    ctx.fillStyle = i % 2 ? '#f0c8ff' : '#9d5bff';
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r * .42 - 3, 1.6 + (i % 3) * .5, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// Marca do invasor: anel violeta nos pés, para separar do mob comum da hunt. O influenciado (etapa 2) ganha ainda uma
// aura de chamas roxas subindo pelo corpo (desenhada antes do mob, fica por trás dele).
// O Guardião da Fenda (etapa 3) mostra no chão até onde vai a aura dele (`raioAura`).
export function marcaInvasor(ctx, x, y, tempo, grande = false, influenciado = false, raioAura = 0) {
  const r = grande ? 38 : 22, pulso = .5 + .5 * Math.sin(tempo * 4);
  ctx.save();
  if (raioAura) {
    ctx.fillStyle = `rgba(155, 48, 255, ${.07 + .04 * pulso})`; ctx.strokeStyle = `rgba(226, 150, 255, ${.35 + .2 * pulso})`; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(x, y, raioAura, raioAura * .45, 0, 0, TAU); ctx.fill(); ctx.stroke();
  }
  if (influenciado) {
    const altura = grande ? 110 : 64, aura = ctx.createRadialGradient(x, y - altura * .45, 4, x, y - altura * .45, altura * .75);
    aura.addColorStop(0, `rgba(176, 70, 255, ${.28 + .14 * pulso})`); aura.addColorStop(1, 'rgba(120, 30, 210, 0)');
    ctx.fillStyle = aura; ctx.beginPath(); ctx.ellipse(x, y - altura * .45, r * 1.5, altura * .7, 0, 0, TAU); ctx.fill();
    for (let i = 0; i < 9; i++) {
      const ciclo = (tempo * .9 + i / 9) % 1, lado = Math.sin(i * 2.4) * r * 1.1;
      ctx.fillStyle = `rgba(${i % 2 ? '226, 150, 255' : '150, 60, 255'}, ${(1 - ciclo) * .8})`;
      ctx.beginPath(); ctx.ellipse(x + lado * (1 - ciclo * .5), y - ciclo * altura, 3 * (1 - ciclo) + 1.2, 6 * (1 - ciclo) + 2, 0, 0, TAU); ctx.fill();
    }
  }
  ctx.strokeStyle = `rgba(196, 107, 255, ${.45 + .35 * pulso})`; ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]); ctx.lineDashOffset = -tempo * 18;
  ctx.beginPath(); ctx.ellipse(x, y + 3, r, r * .42, 0, 0, TAU); ctx.stroke();
  ctx.restore();
}
