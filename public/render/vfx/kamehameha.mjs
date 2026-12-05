import { KAME, estagioKame, geometriaKame, IMPACTO_KAME, SUPER_KAME } from '../../shared/tecnicas/kamehameha.mjs';

const imagens = new Map(), quadros = new Map();
const carregar = url => {
  if (!imagens.has(url)) { const imagem = new Image(); imagem.src = url; imagens.set(url, imagem); }
  return imagens.get(url);
};
// `cor` 'carmesim' = Super Kamehameha do Super Saiyajin 4 (folhas próprias, mesmo desenho).
export const carregarImpactoKame = cor => carregar(cor === SUPER_KAME.cor ? SUPER_KAME.impacto : IMPACTO_KAME.imagem);
function desenharImpacto(ctx, efeito, tempo) {
  const frame = Math.floor((tempo - efeito.impacto.started) / IMPACTO_KAME.quadro + 1e-8);
  if (frame < 0 || frame >= IMPACTO_KAME.quadros) return false;
  const imagem = carregarImpactoKame(efeito.cor);
  if (!imagem.complete || !imagem.naturalWidth) return false;
  ctx.save();ctx.translate(efeito.impacto.contatoX, efeito.impacto.contatoY - (efeito.alturaMao ?? KAME.alturaMao));
  ctx.rotate(Math.atan2(efeito.direction.y, efeito.direction.x));
  // A folha aponta à esquerda: espelha para abrir a explosão atrás do contato.
  ctx.scale(-1, 1);ctx.imageSmoothingEnabled = false;
  // Lançador maior (Cell) tem raio mais grosso: a explosão cresce na mesma proporção para não sumir dentro dele.
  const tamanho = IMPACTO_KAME.tamanho * (efeito.escalaCorpo || 1);
  ctx.drawImage(imagem, frame % 4 * 256, Math.floor(frame / 4) * 256, 256, 256,
    -tamanho / 2, -tamanho / 2, tamanho, tamanho);
  ctx.restore();return true;
}
// Sul e diagonais para baixo ficam à frente do corpo; norte e laterais ficam atrás.
export const kameSobrePersonagem = direcao => (direcao?.y || 0) > .0001;
export function desenharKameComProfundidade(ctx, efeito, tempo, redesenharLancador = null) {
  const desenhou = desenharKame(ctx, efeito, tempo);
  // Recompõe só os pixels do sprite original, sem máscara retangular nem buraco no feixe.
  if (desenhou && !kameSobrePersonagem(efeito.direction)) redesenharLancador?.();
  return desenhou;
}
export function carregarKame(nivel, cor = null) {
  return carregar(cor === SUPER_KAME.cor ? SUPER_KAME.imagem : estagioKame(nivel).imagem);
}
export function desenharKame(ctx, efeito, tempo) {
  const g = geometriaKame(efeito.nivel, tempo - efeito.started);
  if (!g) return efeito.impacto ? desenharImpacto(ctx, efeito, tempo) : false;
  const imagem = carregarKame(g.estagio.nivel, efeito.cor);
  if (!imagem.complete || !imagem.naturalWidth) return false;
  // Ajustes opcionais (Kamehameha do Cell, Pedro 01/12/2026): `alcanceAlvo` leva o raio até o alvo mantendo o
  // crescimento quadro a quadro da arte; `escalaCorpo` acompanha um lançador maior que o Goku; `alturaMao`, as mãos dele.
  // O Goku não passa nenhum dos três e fica exatamente como antes.
  const escalaCorpo = efeito.escalaCorpo || 1, esticar = efeito.alcanceAlvo ? efeito.alcanceAlvo / g.estagio.alcance : 1;
  const escala = g.estagio.escala * KAME.escalaVisual * escalaCorpo;
  const ajustado = esticar !== 1 || escalaCorpo !== 1;
  // Só o raio ajustado arredonda a largura (em 8 px) para o cache não crescer a cada distância.
  const largura = g.frame < 4 ? g.q.ponta - g.q.esquerda + 1
    : ajustado ? Math.max(8, Math.round(g.alcance * esticar / escala / 8) * 8) : g.alcance / escala;
  const chave = g.estagio.nivel + ':' + (efeito.cor || '') + ':' + g.frame + (ajustado ? ':' + largura : '');
  if (quadros.size > 400) quadros.clear();
  if (!quadros.has(chave)) {
    // Origem e ponta ficam na proporção original, com metade do volume. O corpo se repete
    // entre elas para conservar o alcance sem esticar a arte ou deixar dano invisível.
    const c = document.createElement('canvas');
    c.width = Math.ceil(largura) + 4; c.height = 225;
    const painter = c.getContext('2d');
    const sx = g.frame % 4 * 443, sy = Math.floor(g.frame / 4) * 221;
    const copiar = (x, w, destino) => painter.drawImage(imagem, sx + x, sy, w, 221, destino + 2, 2, w, 221);
    const copiarSuave = (x, w, destino, transicao) => {
      for (let i = 0; i < Math.min(w, transicao); i++) {
        painter.globalAlpha = (i + 1) / transicao; copiar(x + i, 1, destino + i);
      }
      painter.globalAlpha = 1;
      if (w > transicao) copiar(x + transicao, w - transicao, destino + transicao);
    };
    if (g.frame < 4) copiar(g.q.esquerda, largura, 0);
    else {
      const frente = g.q.ponta - g.q.origemX;
      const inicioCorpo = Math.round(g.q.origemX + frente * .25), fimCorpo = Math.round(g.q.origemX + frente * .65);
      const ponta = g.q.ponta + 1 - fimCorpo, transicao = 24, inicioPonta = largura - ponta;
      copiar(g.q.esquerda, fimCorpo - g.q.esquerda, 0);
      // Sobreposição com fade esconde as emendas, sem deformar os recortes originais.
      for (let fim = fimCorpo - g.q.esquerda; fim < inicioPonta;) {
        const x = fim - transicao, w = Math.min(fimCorpo - inicioCorpo, inicioPonta + transicao - x);
        copiarSuave(inicioCorpo, w, x, transicao); fim = x + w;
      }
      copiarSuave(fimCorpo - transicao, ponta + transicao, inicioPonta - transicao, transicao);
    }
    if (g.q.ponta === 442) {
      // Alguns originais terminam na borda da célula. Atenua só os últimos pixels para evitar ponta reta.
      painter.globalCompositeOperation = 'destination-in';
      const mascara = painter.createLinearGradient(0, 0, largura + 2, 0);
      mascara.addColorStop(0, '#fff'); mascara.addColorStop(Math.max(0, (largura - 10) / (largura + 2)), '#fff'); mascara.addColorStop(1, '#fff0');
      painter.fillStyle = mascara; painter.fillRect(0, 0, c.width, c.height);
    }
    quadros.set(chave, c);
  }
  ctx.save(); ctx.translate(efeito.x, efeito.y - (efeito.alturaMao ?? KAME.alturaMao));
  ctx.rotate(Math.atan2(efeito.direction.y, efeito.direction.x));
  if (efeito.impacto) {
    ctx.beginPath();ctx.rect(-4, -1000, efeito.impacto.distancia + 4, 2000);ctx.clip();
  }
  ctx.scale(escala, escala);
  ctx.imageSmoothingEnabled = true;
  // A margem transparente é a única coisa atrás das mãos, em qualquer direção/frame.
  ctx.drawImage(quadros.get(chave), -2, -g.q.origemY - 2);
  ctx.restore();
  if (efeito.impacto) desenharImpacto(ctx, efeito, tempo);
  return true;
}
