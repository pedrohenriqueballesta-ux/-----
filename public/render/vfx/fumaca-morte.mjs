export const FUMACA_MORTE = Object.freeze({
  caminho: '/assets/vfx/mob_death_smoke_rgba.png',
  celula: 314, colunas: 4, quadros: 16, duracao: .8, ocultarCorpoEm: .25
});

let atlas;
export function carregarFumacaMorte() {
  if (!atlas) {
    atlas = new Image();
    atlas.src = FUMACA_MORTE.caminho;
  }
}
export const fumacaMortePronta = () => Boolean(atlas?.complete && atlas.naturalWidth);
export function quadroFumacaMorte(idade) {
  const { duracao, quadros } = FUMACA_MORTE;
  return idade >= 0 && idade < duracao ? Math.min(quadros - 1, Math.floor(idade * quadros / duracao + 1e-10)) : -1;
}

export function desenharFumacaMorte(ctx, pos, topo, altura, idade) {
  const quadro = quadroFumacaMorte(idade);
  if (quadro < 0 || !fumacaMortePronta()) return;
  const { celula, colunas, duracao } = FUMACA_MORTE;
  const lado = Math.min(340, Math.max(56, altura * 1.25 * celula / 240));
  const centroY = pos.y - topo + altura / 2;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha *= Math.min(1, (duracao - idade) / .15);
  ctx.drawImage(atlas, (quadro % colunas) * celula, Math.floor(quadro / colunas) * celula, celula, celula,
    pos.x - lado / 2, centroY - lado / 2, lado, lado);
  ctx.restore();
}
