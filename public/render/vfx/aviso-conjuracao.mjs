export const AVISO_CONJURACAO = Object.freeze({
  caminho: '/assets/vfx/enemy_cast_marker_rgba.png',
  celula: 314, colunas: 4, quadros: 16, ancoraX: 157, ancoraY: 176, envelope: 239
});

const formas = new Map([
  ['area', { vertical:1, cor:'#a9423340' }],
  ['pancada', { vertical:1, cor:'#a9423340' }],
  ['supernova', { vertical:.6, cor:'#ff4a1a30' }],
  ['bolaNegra', { vertical:.6, cor:'#5a0a6a30' }]
]);
export const suportaAvisoConjuracao = tipo => formas.has(tipo);

let atlas;
export function carregarAvisoConjuracao() {
  if (!atlas) {
    atlas = new Image();
    atlas.src = AVISO_CONJURACAO.caminho;
  }
}

export function quadroAvisoConjuracao(aviso, tempo) {
  const duracao = aviso.until - aviso.started;
  if (!(Number.isFinite(duracao) && duracao > 0 && tempo >= aviso.started && tempo < aviso.until)) return -1;
  const janelaFinal = Math.min(.05, duracao / AVISO_CONJURACAO.quadros);
  if (aviso.until - tempo <= janelaFinal) return AVISO_CONJURACAO.quadros - 1;
  const progresso = (tempo - aviso.started) / duracao;
  return Math.min(AVISO_CONJURACAO.quadros - 2, Math.floor(progresso * (AVISO_CONJURACAO.quadros - 1)));
}

export function centroAvisoConjuracao(aviso, alvo, posicao) {
  if (aviso.kind !== 'bolaNegra') return { x:aviso.x, y:aviso.y };
  return posicao && alvo && !alvo.dead && alvo.x === aviso.tx && alvo.y === aviso.ty
    ? posicao : { x:aviso.tx, y:aviso.ty };
}

export function desenharAvisoConjuracao(ctx, aviso, centro, tempo, reduzirAnimacoes = false) {
  const quadro = quadroAvisoConjuracao(aviso, tempo), forma = formas.get(aviso.kind);
  if (quadro < 0 || !forma || !(aviso.radius > 0) || !atlas?.complete || !atlas.naturalWidth) return false;
  const { celula, colunas, ancoraX, ancoraY, envelope } = AVISO_CONJURACAO;
  const indice = reduzirAnimacoes ? AVISO_CONJURACAO.quadros - 2 : quadro;
  const escala = 2 * aviso.radius / envelope, lado = celula * escala;

  // A tintura continua cobrindo toda a extens?o que o aviso anterior mostrava.
  ctx.save();
  ctx.fillStyle = forma.cor;
  ctx.beginPath();
  ctx.ellipse(centro.x, centro.y, aviso.radius, aviso.radius * forma.vertical, 0, 0, 2 * Math.PI);
  ctx.fill();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(atlas, (indice % colunas) * celula, Math.floor(indice / colunas) * celula, celula, celula,
    centro.x - ancoraX * escala, centro.y - ancoraY * escala, lado, lado);
  ctx.restore();
  return true;
}
