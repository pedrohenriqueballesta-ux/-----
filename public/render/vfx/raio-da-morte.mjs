// Chuva de Raios da Morte do Freeza 3ª Forma (Pedro, 09/12/2026): raio em voo (loop de 8 quadros) e impacto de 16
// quadros. As folhas do ChatGPT vieram em fundo preto; na integração o preto virou transparência (alfa pela luz, cor
// preservada), como no Purificador, então o desenho é normal e o rosa não lava sobre o chão claro.
const PASTA = '/assets/skills/raio-da-morte/';
const folhas = {};
export function carregarRaioDaMorte() {
  for (const nome of ['voo', 'impacto']) {
    if (folhas[nome]) continue;
    const imagem = new Image(); imagem.src = PASTA + nome + '.png'; folhas[nome] = imagem;
  }
}
const pronta = img => img?.complete && img.naturalWidth;

// Voo: 1024×512, 4×2 células de 256. Raio horizontal para a direita; a ponta (medida nos 8 quadros) fica em
// x≈145, y≈127 da célula e o rastro vai para a esquerda (~135 px). Na escala .32 o raio tem ~43 px no jogo.
const VOO = { celula: 256, pontaX: 145, pontaY: 127, escala: .32, fps: 16 };
// O raio sai da ponta dos dedos (medida na folha do golpe: ~35 px à frente e ~56 px acima dos pés do Freeza) e
// desce até o peito do alvo (~32 px) ao longo do voo.
const DEDO = { frente: 35, altura: 56 }, PEITO = 32;
// Impacto: 1024×1024, 4×4 células de 256, centro da explosão no centro da célula; no maior quadro ela mede ~168 px.
// A largura acompanha a altura do alvo (~60% dela), dentro de limites; 16 quadros em 0,5 s.
export const IMPACTO_RAIO_MORTE = { celula: 256, larguraEfeito: 168, porAltura: .6, min: .18, max: .5, duracao: .5, quadros: 16 };

// `pos`: posição do projétil no chão (como os outros projéteis); `tempo`: relógio do jogo.
export function desenharVooRaioDaMorte(ctx, s, tempo, pos) {
  carregarRaioDaMorte();
  if (!pronta(folhas.voo)) return false;
  const total = Math.max(1e-3, (s.chegaEm ?? s.started + .5) - s.started);
  const f = Math.min(1, Math.max(0, (tempo - s.started) / total));
  const n = Math.hypot(s.dx, s.dy) || 1, ux = s.dx / n, uy = s.dy / n;
  const x = pos.x + ux * DEDO.frente * (1 - f), y = pos.y + uy * DEDO.frente * (1 - f) - (DEDO.altura + (PEITO - DEDO.altura) * f);
  const quadro = Math.floor(Math.max(0, tempo - s.started) * VOO.fps) % 8, c = VOO.celula, e = VOO.escala;
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(uy, ux));
  ctx.drawImage(folhas.voo, (quadro % 4) * c, Math.floor(quadro / 4) * c, c, c, -VOO.pontaX * e, -VOO.pontaY * e, c * e, c * e);
  ctx.restore(); return true;
}

// `pes`: pés do alvo (acompanha o alvo enquanto a explosão dura); `alturaAlvo`: altura do alvo no jogo.
export function desenharImpactoRaioDaMorte(ctx, evento, tempo, pes, alturaAlvo = 70) {
  carregarRaioDaMorte();
  const I = IMPACTO_RAIO_MORTE, idade = tempo - evento.at;
  const quadro = Math.floor(Math.max(0, idade) / (I.duracao / I.quadros));
  if (idade < 0 || quadro >= I.quadros || !pronta(folhas.impacto)) return;
  const c = I.celula, e = Math.min(I.max, Math.max(I.min, alturaAlvo * I.porAltura / I.larguraEfeito));
  const cx = pes.x, cy = pes.y - Math.min(PEITO, alturaAlvo * .45);
  ctx.drawImage(folhas.impacto, (quadro % 4) * c, Math.floor(quadro / 4) * c, c, c, cx - c * e / 2, cy - c * e / 2, c * e, c * e);
}
