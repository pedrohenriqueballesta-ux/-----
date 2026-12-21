// Camada de contato (modo dev, 21/12/2026): mostra por cima do mapa onde se anda e QUEM bloqueia cada ponto, com as
// mesmas regras do movimento (public/shared/mundo/passagem.mjs). Só aparece no jogo rodando local (npm run dev).
import { motivoBloqueio, celulaDeContato, celulaDeRota, celulaDeRotaLivre, pesLivres } from '../../shared/mundo/passagem.mjs';
import { zonaSeguraDaHunt } from '../../shared/nucleo/config.mjs';

export const CORES_CONTATO = {
  mascara: ['rgba(255,40,40,.42)', 'Parede da imagem de contato'],
  casa: ['rgba(255,150,30,.5)', 'Casa / construção'],
  decoracao: ['rgba(255,230,40,.5)', 'Árvore / pedra (decoração)'],
  area: ['rgba(150,60,255,.38)', 'Fora da área (outra hunt)'],
  cidade: ['rgba(255,40,40,.42)', 'Planta da Cidade do Oeste'],
  obstaculo: ['rgba(40,220,255,.5)', 'Obstáculo redondo'],
  mundo: ['rgba(90,90,90,.5)', 'Fora do mapa'],
};
const CODIGO = [null, ...Object.keys(CORES_CONTATO)], INDICE = Object.fromEntries(CODIGO.map((m, i) => [m, i]));

export const opcoesContato = { ligado: false, rota: false, pes: true };
// Motivo por célula (estático enquanto a imagem não muda); o editor da etapa 3 limpa com limparCacheContato().
const cache = new Map();
export function limparCacheContato() { cache.clear(); }
function motivoDaCelula(planet, area, cel, cx, cy) {
  const chave = planet + '|' + (area ?? '');
  let m = cache.get(chave); if (!m) cache.set(chave, m = new Map());
  const k = cy * 100000 + cx;
  let v = m.get(k);
  if (v === undefined) { v = INDICE[motivoBloqueio(planet, (cx + .5) * cel.cellW, (cy + .5) * cel.cellH, area)]; m.set(k, v); }
  return CODIGO[v];
}

// Desenha no espaço do mundo (chamar com a câmera já aplicada).
export function desenharContato(ctx, { planet, area, camera, largura, altura, eu, mouse }) {
  if (!opcoesContato.ligado) return;
  const cel = celulaDeContato(planet) ?? { cellW: 20, cellH: 20 };
  const x0 = camera.x, y0 = camera.y, x1 = x0 + largura / camera.scale, y1 = y0 + altura / camera.scale;
  const cx0 = Math.max(0, Math.floor(x0 / cel.cellW)), cy0 = Math.max(0, Math.floor(y0 / cel.cellH));
  const cx1 = Math.ceil(x1 / cel.cellW), cy1 = Math.ceil(y1 / cel.cellH);
  ctx.save();
  for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
    const motivo = motivoDaCelula(planet, area, cel, cx, cy);
    if (!motivo) continue;
    ctx.fillStyle = CORES_CONTATO[motivo][0];
    ctx.fillRect(cx * cel.cellW, cy * cel.cellH, cel.cellW + .3, cel.cellH + .3);
  }
  // Zona segura e as margens que o Auto Hunt evita (15 = pé; 24 = folga da rota).
  const z = zonaSeguraDaHunt(area);
  if (z) {
    ctx.lineWidth = 2 / camera.scale;
    for (const [m, cor] of [[0, '#4fc3ff'], [15, '#4fc3ff88'], [24, '#4fc3ff44']]) { ctx.strokeStyle = cor; ctx.strokeRect(z.x - m, z.y - m, z.w + 2 * m, z.h + 2 * m); }
  }
  // Grade de rota (Auto Hunt e clique): verde = passa com folga, amarelo = só justo, vermelho = a rota não usa.
  const rota = opcoesContato.rota && celulaDeRota(planet);
  if (rota) {
    const r = 3.5 / camera.scale;
    for (let cy = Math.max(0, Math.floor(y0 / rota.ch)); cy <= Math.ceil(y1 / rota.ch); cy++)
      for (let cx = Math.max(0, Math.floor(x0 / rota.cw)); cx <= Math.ceil(x1 / rota.cw); cx++) {
        const livre = celulaDeRotaLivre(planet, area, cx, cy, true);
        ctx.fillStyle = livre === 'folga' ? '#3dff6e' : livre === 'justa' ? '#ffd23d' : '#ff3d3d';
        ctx.beginPath(); ctx.arc((cx + .5) * rota.cw, (cy + .5) * rota.ch, r, 0, Math.PI * 2); ctx.fill();
      }
  }
  // Pés do personagem: o círculo do corpo e os 9 pontos que o movimento confere (centro + 8 a 60% do raio).
  if (opcoesContato.pes && eu) {
    // Círculo branco = pés livres; vermelho = algum ponto do pé está bloqueado (o movimento não entra aqui).
    ctx.strokeStyle = pesLivres(planet, eu.x, eu.y, 15, area) ? '#ffffff' : '#ff3d3d'; ctx.lineWidth = 1.5 / camera.scale;
    ctx.beginPath(); ctx.arc(eu.x, eu.y, 15, 0, Math.PI * 2); ctx.stroke();
    const pontos = [[eu.x, eu.y], ...Array.from({ length: 8 }, (_, i) => [eu.x + Math.cos(i * Math.PI / 4) * 9, eu.y + Math.sin(i * Math.PI / 4) * 9])];
    for (const [x, y] of pontos) { ctx.fillStyle = motivoBloqueio(planet, x, y, area) ? '#ff3d3d' : '#3dff6e'; ctx.fillRect(x - 1.5, y - 1.5, 3, 3); }
  }
  // Célula sob o mouse.
  if (mouse) {
    const cx = Math.floor(mouse.x / cel.cellW), cy = Math.floor(mouse.y / cel.cellH);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5 / camera.scale;
    ctx.strokeRect(cx * cel.cellW, cy * cel.cellH, cel.cellW, cel.cellH);
  }
  ctx.restore();
}

// Texto no topo da tela (sem câmera): posição do mouse, célula e quem bloqueia — para relatar um lugar exato.
export function legendaContato(ctx, { planet, area, mouse, largura }) {
  if (!opcoesContato.ligado || !mouse) return;
  const cel = celulaDeContato(planet) ?? { cellW: 20, cellH: 20 };
  const motivo = motivoBloqueio(planet, mouse.x, mouse.y, area);
  const texto = `Contato · ${planet}${area ? ' / ' + area : ''} · x ${Math.round(mouse.x)} y ${Math.round(mouse.y)} · célula ${Math.floor(mouse.x / cel.cellW)}, ${Math.floor(mouse.y / cel.cellH)} · ${motivo ? CORES_CONTATO[motivo][1] : 'anda'}`;
  ctx.save();
  ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  const w = ctx.measureText(texto).width + 16;
  const x = Math.max(10, (largura - w) / 2), y = 202;   // no topo, abaixo do cartão do personagem e do aviso de zona segura
  ctx.fillStyle = 'rgba(8,12,20,.85)'; ctx.fillRect(x, y, w, 24);
  ctx.fillStyle = motivo ? '#ffb3b3' : '#b9ffcb'; ctx.fillText(texto, x + 8, y + 17);
  ctx.restore();
}
