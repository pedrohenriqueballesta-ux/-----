export const FORJA_VFX = Object.freeze({
  largura: 320, altura: 256, colunas: 10, quadros: 20, passo: .05, duracao: 1,
});

const folhas = {
  arma: { caminho: '/assets/vfx/forja/fatal.png' },
  peito: { caminho: '/assets/vfx/forja/esquiva.png' },
};

export function usaVfxForja(evento) {
  return evento.type === 'forja' && Object.hasOwn(folhas, evento.efeito);
}

export function carregarVfxForja() {
  for (const folha of Object.values(folhas)) {
    if (!folha.imagem) {
      folha.imagem = new Image();
      folha.imagem.src = folha.caminho;
    }
  }
}

export function quadroForja(idade) {
  const { quadros, passo, duracao } = FORJA_VFX;
  if (!Number.isFinite(idade) || idade < 0 || idade >= duracao) return -1;
  return Math.min(quadros - 1, Math.floor((idade + 1e-9) / passo));
}

export function desenharVfxForja(ctx, evento, pos, idade) {
  const quadro = quadroForja(idade);
  const imagem = folhas[evento.efeito]?.imagem;
  if (quadro < 0 || !imagem?.complete || !imagem.naturalWidth) return false;
  const { largura, altura, colunas, passo } = FORJA_VFX;
  const escala = .40;
  const chegada = evento.efeito === 'arma' ? 7 : 8;
  const fase = Math.min(1, Math.max(0, idade / passo - quadro));
  const salto = quadro > 0 && quadro < chegada ? Math.sin(fase * Math.PI) * 3 : 0;
  const y = pos.y - 110 - idade * 10 - salto - (evento.faixaVfx ?? 0) * 42;
  ctx.save();
  ctx.globalAlpha *= Math.min(1, (FORJA_VFX.duracao - idade) * 10);
  ctx.drawImage(imagem, (quadro % colunas) * largura, Math.floor(quadro / colunas) * altura,
    largura, altura, pos.x - largura * escala / 2, y - 156 * escala, largura * escala, altura * escala);
  ctx.restore();
  return true;
}
