// Desenho do Depot (30/12/2026): piso, muros dos lados e cor de cada posto. As bancadas, divisórias e muros são objetos
// da cidade (shared/mundo/depot.mjs) e entram na profundidade junto com os prédios. Arte em assets/depot.
import { AREA_DEPOT, LADOS_DEPOT, POSTO, POSTOS_DEPOT } from '../../shared/mundo/depot.mjs';

const piso = new Image(); piso.src = '/assets/depot/piso.jpg';   // recorte do calçamento da própria cidade, repete sem emenda
const { x0, x1, y0, y1 } = AREA_DEPOT, ESCALA_PISO = 8400 / 8192;

// `ocupados`: postos com jogador; `meu`: o do próprio jogador.
export function desenharPisoDepot(ctx, vista, ocupados, meu) {
  if (vista.x > x1 || vista.y > y1 || vista.x + vista.w < x0 || vista.y + vista.h < y0) return;
  ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
  ctx.fillStyle = '#eebf8d'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  if (piso.complete && piso.naturalWidth) {
    const w = piso.naturalWidth * ESCALA_PISO, h = piso.naturalHeight * ESCALA_PISO;
    for (let x = x0; x < x1; x += w) for (let y = y0; y < y1; y += h)
      if (x < vista.x + vista.w && x + w > vista.x && y < vista.y + vista.h && y + h > vista.y) ctx.drawImage(piso, x, y, w + .5, h + .5);
  }
  ctx.restore();
  for (const p of POSTOS_DEPOT) {
    ctx.fillStyle = p.n === meu ? '#ffd45c88' : ocupados.has(p.n) ? '#ff4d4d77' : '#35e07a55';
    ctx.fillRect(p.x - POSTO.meia, p.y + POSTO.topo, POSTO.meia * 2, POSTO.fundo - POSTO.topo);
  }
  for (const m of LADOS_DEPOT) {
    ctx.fillStyle = '#ecd2c4'; ctx.fillRect(m.x, m.y, m.w, m.h);
    const dentro = m.x < (x0 + x1) / 2 ? m.x + m.w - 7 : m.x;
    ctx.fillStyle = '#9ba0b4'; ctx.fillRect(dentro, m.y + 60, 7, m.h - 60);
    ctx.strokeStyle = '#17151c'; ctx.lineWidth = 3; ctx.strokeRect(m.x + 1.5, m.y, m.w - 3, m.h);
    ctx.lineWidth = 1.5; ctx.beginPath(); for (let t = m.y + 130; t < m.y + m.h; t += 130) { ctx.moveTo(m.x, t); ctx.lineTo(m.x + m.w, t); } ctx.stroke();
  }
}

export function desenharMinimapaDepot(mctx, X, Y, escalaX, escalaY, ocupados, meu) {
  mctx.fillStyle = '#e8bd8c'; mctx.fillRect(X(x0), Y(y0), (x1 - x0) * escalaX, (y1 - y0) * escalaY);
  for (const p of POSTOS_DEPOT) {
    mctx.fillStyle = '#1b4fa8'; mctx.fillRect(X(p.x - 50), Y(p.y - 50), 100 * escalaX, 54 * escalaY);
    mctx.fillStyle = p.n === meu ? '#ffd45c' : ocupados.has(p.n) ? '#e05252' : '#5fe08a';
    mctx.fillRect(X(p.x - 40), Y(p.y + 8), 80 * escalaX, 50 * escalaY);
  }
  // Contorno e nome destacam a zona segura da Terra.
  mctx.strokeStyle = AREA_DEPOT.cor; mctx.lineWidth = 2.5; mctx.strokeRect(X(x0), Y(y0), (x1 - x0) * escalaX, (y1 - y0) * escalaY);
  mctx.save(); mctx.font = 'bold 9px sans-serif'; mctx.textAlign = 'center'; mctx.lineWidth = 3; mctx.strokeStyle = '#06121f'; mctx.fillStyle = '#bfe3ff';
  const meio = [X((x0 + x1) / 2), Y(y1) + 11]; mctx.strokeText('ZONA SEGURA', ...meio); mctx.fillText('ZONA SEGURA', ...meio); mctx.restore();
}
