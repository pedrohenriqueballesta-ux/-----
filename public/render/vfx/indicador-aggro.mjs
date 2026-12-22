export const INDICADOR_AGGRO = Object.freeze({
  caminho: '/assets/vfx/aggro_marker_v5_rgba.png',
  celula: 314, colunas: 4, quadros: 16, fps: 20, ancoraX: 157, ancoraY: 192, envelope: 277
});

// Mesmo diâmetro visível do aviso de ataque básico dos mobs (raio de 43 unidades).
export const LARGURA_INDICADOR_AGGRO = 86;

let atlas;
export function carregarIndicadorAggro() {
  if (!atlas) {
    atlas = new Image();
    atlas.src = INDICADOR_AGGRO.caminho;
  }
}

export function quadroIndicadorAggro(tempo) {
  const { fps, quadros } = INDICADOR_AGGRO;
  return Math.floor(Math.max(0, tempo) * fps) % quadros;
}

export function desenharIndicadorAggro(ctx, pos, largura, tempo) {
  if (!atlas?.complete || !atlas.naturalWidth) return;
  const { celula, colunas, ancoraX, ancoraY, envelope } = INDICADOR_AGGRO;
  const quadro = quadroIndicadorAggro(tempo), escala = largura / envelope, lado = celula * escala;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(atlas, (quadro % colunas) * celula, Math.floor(quadro / colunas) * celula, celula, celula,
    pos.x - ancoraX * escala, pos.y - ancoraY * escala, lado, lado);
  ctx.restore();
}
