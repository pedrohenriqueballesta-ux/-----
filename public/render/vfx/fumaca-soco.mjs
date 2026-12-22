export const FUMACA_SOCO = Object.freeze({
  caminho: '/assets/vfx/punch_air_smoke_rgba.png',
  celula: 314, colunas: 4, quadros: 16, duracao: .4, deslocamento: .2
});

let atlas;
export function carregarFumacaSoco() {
  if (!atlas) {
    atlas = new Image();
    atlas.src = FUMACA_SOCO.caminho;
  }
}

export function quadroFumacaSoco(idade) {
  const { duracao, quadros } = FUMACA_SOCO;
  if (!(idade >= 0 && idade < duracao)) return -1;
  return Math.min(quadros - 1, Math.floor(idade * quadros / duracao + 1e-10));
}

export function geometriaFumacaSoco(e, altura, idade) {
  const direcao = Math.atan2(e.dy, e.dx);
  const alcance = e.distancia ?? 60;
  const lado = altura * .6 * FUMACA_SOCO.celula / 165 * Math.max(.52, Math.min(1, alcance / 45));
  const frenteDaArte = lado * 91 / FUMACA_SOCO.celula;
  const punho = Math.max(7, Math.min(altura * .28, alcance - frenteDaArte));
  const percurso = Math.max(0, Math.min(22, alcance - punho - frenteDaArte));
  const progresso = Math.max(0, Math.min(1, idade / FUMACA_SOCO.deslocamento));
  const offset = punho + percurso * (1 - (1 - progresso) ** 2);
  return {
    x: e.x + Math.cos(direcao) * offset,
    y: e.y - altura * .51 + Math.sin(direcao) * offset,
    direcao, lado
  };
}

export function desenharFumacaSoco(ctx, e, altura, idade) {
  const quadro = quadroFumacaSoco(idade);
  if (quadro < 0 || !atlas?.complete || !atlas.naturalWidth) return;
  const { celula, colunas, duracao } = FUMACA_SOCO;
  const { x, y, direcao, lado } = geometriaFumacaSoco(e, altura, idade);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(direcao);
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha *= Math.min(1, (duracao - idade) / .1);
  ctx.drawImage(atlas, (quadro % colunas) * celula, Math.floor(quadro / colunas) * celula, celula, celula,
    -lado / 2, -lado / 2, lado, lado);
  ctx.restore();
}
