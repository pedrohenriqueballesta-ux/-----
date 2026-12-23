// Lua de Sangue (22/12/2026): clima da hunt dos Campos de Lava enquanto o evento está ativo.
// Desenhado na tela por cima do mundo: tom vermelho, bordas escuras, brasas subindo e cinzas caindo.
// Arte nossa no canvas (PROVISÓRIA, para teste): cores, quantidades e velocidades são valores provisórios.
// As partículas ficam presas ao mundo: quando a câmera anda, elas andam junto com o chão (não seguem a tela).

const TAU = Math.PI * 2;
const BRASAS_POR_MPX = 95, CINZAS_POR_MPX = 70;   // por milhão de pixels de tela (provisório)
const estado = { forca: 0, brasas: [], cinzas: [], camX: null, camY: null, largura: 0, altura: 0 };

const sortear = (a, b) => a + Math.random() * (b - a);
function novaBrasa(w, h, embaixo = true) {
  return { x: Math.random() * w, y: embaixo ? h + sortear(0, 40) : Math.random() * h, vy: sortear(28, 70), fase: Math.random() * TAU,
    balanco: sortear(8, 22), raio: sortear(1.6, 3.4), vida: 0, duracao: sortear(4, 9) };
}
function novaCinza(w, h, emcima = true) {
  return { x: Math.random() * w, y: emcima ? -sortear(0, 40) : Math.random() * h, vy: sortear(14, 32), vx: sortear(-14, -4), fase: Math.random() * TAU,
    giro: sortear(-2, 2), tam: sortear(2.2, 4.4), tom: Math.floor(sortear(150, 205)) };
}

function ajustarQuantidade(w, h) {
  const mpx = (w * h) / 1e6, nb = Math.round(BRASAS_POR_MPX * mpx), nc = Math.round(CINZAS_POR_MPX * mpx);
  while (estado.brasas.length < nb) estado.brasas.push(novaBrasa(w, h, false));
  while (estado.cinzas.length < nc) estado.cinzas.push(novaCinza(w, h, false));
  estado.brasas.length = Math.min(estado.brasas.length, nb); estado.cinzas.length = Math.min(estado.cinzas.length, nc);
  estado.largura = w; estado.altura = h;
}

// ativa: a Lua de Sangue está valendo aqui. A força sobe e desce devagar (entrar/sair da hunt não dá tranco).
export function desenharClimaLuaDeSangue(ctx, { ativa, largura: w, altura: h, camera, dt, tempo }) {
  estado.forca = Math.max(0, Math.min(1, estado.forca + (ativa ? dt / 1.5 : -dt / 0.8)));
  if (estado.forca <= 0) { estado.camX = null; return; }
  const f = estado.forca;
  if (w !== estado.largura || h !== estado.altura) ajustarQuantidade(w, h);
  // câmera andou: as partículas vão junto com o mundo
  let dx = 0, dy = 0;
  if (estado.camX !== null) { dx = (camera.x - estado.camX) * camera.scale; dy = (camera.y - estado.camY) * camera.scale; if (Math.hypot(dx, dy) > w) dx = dy = 0; }
  estado.camX = camera.x; estado.camY = camera.y;
  const pulso = 0.5 + 0.5 * Math.sin(tempo * 0.9);

  ctx.save();
  // 1) tom vermelho: multiplica (tira verde e azul) e depois um véu vermelho suave
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = `rgba(255, ${Math.round(150 + 20 * pulso)}, ${Math.round(140 + 15 * pulso)}, ${f})`;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = `rgba(140, 0, 12, ${0.10 * f})`;
  ctx.fillRect(0, 0, w, h);
  // 2) bordas escuras avermelhadas
  const r = Math.hypot(w, h) / 2, v = ctx.createRadialGradient(w / 2, h / 2, r * 0.45, w / 2, h / 2, r);
  v.addColorStop(0, 'rgba(40, 0, 4, 0)'); v.addColorStop(1, `rgba(40, 0, 4, ${(0.55 + 0.08 * pulso) * f})`);
  ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);

  // 3) cinzas caindo (cinza escuro, plaquinhas girando)
  for (const c of estado.cinzas) {
    c.x += c.vx * dt + Math.sin(tempo * 0.8 + c.fase) * 6 * dt - dx; c.y += c.vy * dt - dy; c.fase += c.giro * dt;
    if (c.y > h + 20 || c.x < -20 || c.x > w + 20 || c.y < -60) Object.assign(c, novaCinza(w, h, c.y > h + 20 || c.y < -60), c.x < -20 ? { x: w + 10, y: Math.random() * h } : c.x > w + 20 ? { x: -10, y: Math.random() * h } : {});
    ctx.globalAlpha = 0.7 * f; ctx.fillStyle = `rgb(${c.tom}, ${c.tom - 12}, ${c.tom - 10})`;
    const lx = c.tam * (0.6 + 0.4 * Math.abs(Math.cos(c.fase)));
    ctx.fillRect(c.x - lx / 2, c.y - c.tam / 2, lx, c.tam * 0.7);
  }
  // 4) brasas subindo (brilho somado: laranja com miolo amarelo, piscando e apagando no fim da vida)
  ctx.globalCompositeOperation = 'lighter';
  for (const b of estado.brasas) {
    b.vida += dt; b.y -= b.vy * dt + dy; b.x += Math.sin(tempo * 1.3 + b.fase) * b.balanco * dt - dx;
    if (b.vida > b.duracao || b.y < -20 || b.x < -30 || b.x > w + 30 || b.y > h + 60) { Object.assign(b, novaBrasa(w, h, true)); if (dy < 0 || Math.random() < 0.35) b.y = Math.random() * h; continue; }
    const t = b.vida / b.duracao, a = Math.min(1, t * 5) * (1 - t) * (0.75 + 0.25 * Math.sin(tempo * 9 + b.fase)) * f;
    const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.raio * 3.2);
    g.addColorStop(0, `rgba(255, 220, 120, ${a})`); g.addColorStop(0.35, `rgba(255, 110, 20, ${a * 0.8})`); g.addColorStop(1, 'rgba(255, 40, 0, 0)');
    ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, b.raio * 3.2, 0, TAU); ctx.fill();
    ctx.fillStyle = `rgba(255, 236, 170, ${Math.min(1, a * 1.2)})`; ctx.beginPath(); ctx.arc(b.x, b.y, b.raio * 0.7, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// Aura vermelha do Oozaru fortalecido pela Lua de Sangue (atrás do corpo; arte provisória no canvas).
// `raio` é o raio de contato do mob: a aura acompanha o tamanho do Oozaru. Com a aura roxa da Fenda, as duas aparecem.
// Brilho somado ('lighter') para aparecer mesmo com a tela avermelhada do clima da Lua.
export function auraLuaDeSangue(ctx, x, y, tempo, raio = 40) {
  const pulso = 0.5 + 0.5 * Math.sin(tempo * 3.2), altura = raio * 3.3, cy = y - altura * 0.42, largura = raio * 2.1;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const aura = ctx.createRadialGradient(x, cy, raio * 0.3, x, cy, altura * 0.62);
  aura.addColorStop(0, `rgba(255, 50, 30, ${0.42 + 0.16 * pulso})`); aura.addColorStop(0.55, `rgba(230, 10, 10, ${0.26 + 0.1 * pulso})`); aura.addColorStop(1, 'rgba(160, 0, 0, 0)');
  ctx.fillStyle = aura; ctx.beginPath(); ctx.ellipse(x, cy, largura, altura * 0.62, 0, 0, TAU); ctx.fill();
  // labaredas subindo em volta da silhueta
  for (let i = 0; i < 16; i++) {
    const ciclo = (tempo * 0.75 + i / 16) % 1, lado = Math.sin(i * 2.1) * largura * 0.62, alt = ciclo * altura * 1.05;
    ctx.fillStyle = `rgba(${i % 3 === 0 ? '255, 150, 80' : i % 2 ? '255, 70, 40' : '235, 20, 20'}, ${(1 - ciclo) * 0.85})`;
    ctx.beginPath(); ctx.arc(x + lado * (1 - ciclo * 0.35), y - alt, 3.2 * (1 - ciclo) + 1.2, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
