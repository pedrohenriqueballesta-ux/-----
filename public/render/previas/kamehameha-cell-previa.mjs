// Prévia: Kamehameha do Goku e do Cell Perfeito lado a lado nas 8 direções (Pedro, 01/12/2026). Desde 18/12/2026 o do
// Cell usa a arte do Galick Gun do Vegeta.
import { KAME, ESTAGIOS_KAME, origemKame, estagioKame } from '../../shared/tecnicas/kamehameha.mjs';
import { desenharKame, carregarKame, kameSobrePersonagem } from '../vfx/kamehameha.mjs';
import { KAME_CELL, efeitoFeixeCell, efeitoCargaCell } from '../vfx/kamehameha-cell.mjs';
import { desenharGalick, desenharImpactoGalick, carregarGalick } from '../vfx/galick-gun.mjs';
import { drawGoku } from '../../art/personagens/goku/goku.mjs';
import { drawLutador } from '../../art/lutadores.mjs';

const $ = id => document.getElementById(id), canvas = $('previa'), ctx = canvas.getContext('2d');
const NIVEL_GOKU = ESTAGIOS_KAME.at(-1).nivel, TILE = 460, ESCALA = .55, DISTANCIA = estagioKame(NIVEL_GOKU).alcance;
const NOMES = ['Leste', 'Sudeste', 'Sul', 'Sudoeste', 'Oeste', 'Noroeste', 'Norte', 'Nordeste'];
// ?corpo=1 desenha só o Cell na pose, para medir onde fica a energia nas mãos dele.
const SO_CORPO = new URLSearchParams(location.search).has('corpo');
// ?impacto=1 faz o raio do Cell explodir no alvo quando chega (0,4 s após soltar), como no jogo.
const COM_IMPACTO = new URLSearchParams(location.search).has('impacto');
let tocando = true, inicio = performance.now(), idade = 9 * KAME.quadro + .001;
carregarKame(NIVEL_GOKU); carregarGalick(KAME_CELL.versao);
$('tocar').onclick = () => { tocando = !tocando; inicio = performance.now() - idade * 1000; $('tocar').textContent = tocando ? 'Pausar' : 'Reproduzir'; };
$('quadro').oninput = () => { tocando = false; $('tocar').textContent = 'Reproduzir'; idade = Number($('quadro').value) * KAME.quadro + .001; };

function alvo(x, y) { ctx.save(); ctx.strokeStyle = '#ffd36a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y, 14, 7, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
function rotulo(texto, x, y) { ctx.fillStyle = '#eaf2fa'; ctx.font = '600 18px system-ui'; ctx.fillText(texto, x, y); }

function frame(now) {
  if (tocando) idade = ((now - inicio) / 1000) % 1.6;
  const t = now / 1000;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, direction = { x: Math.cos(a), y: Math.sin(a) };
    const coluna = i % 4, linhaBase = Math.floor(i / 4) * 2;
    for (const [linha, quem] of [[linhaBase, 'goku'], [linhaBase + 1, 'cell']]) {
      const ox = coluna * TILE, oy = linha * TILE, cx = 0, cy = 0;
      ctx.strokeStyle = '#2b4447'; ctx.strokeRect(ox + .5, oy + .5, TILE - 1, TILE - 1);
      rotulo((quem === 'goku' ? 'Goku' : 'Cell') + ' · ' + NOMES[i], ox + 14, oy + 26);
      ctx.save(); ctx.beginPath(); ctx.rect(ox, oy, TILE, TILE); ctx.clip();
      ctx.translate(ox + TILE / 2, oy + TILE / 2 + 20); ctx.scale(ESCALA, ESCALA);
      if (quem === 'goku') {
        const p = { x: cx, y: cy, facing: direction, moving: false, transformed: false, kameStarted: t - (idade < .5 ? 0 : 1) };
        const origem = origemKame(p, direction), efeito = { ...origem, direction, nivel: NIVEL_GOKU, started: 0 };
        const fim = estagioKame(NIVEL_GOKU).alcance; alvo(origem.x + direction.x * fim, origem.y + direction.y * fim);
        const corpo = () => drawGoku(ctx, p, p, t);
        if (kameSobrePersonagem(direction)) { corpo(); desenharKame(ctx, efeito, idade); } else { desenharKame(ctx, efeito, idade); corpo(); }
      } else {
        const pes = { x: cx, y: cy }, destino = { x: cx + direction.x * DISTANCIA, y: cy + direction.y * DISTANCIA };
        alvo(destino.x, destino.y);
        const solto = 10, tempo = solto + idade - KAME.primeiroFeixe * KAME.quadro, carregando = tempo < solto;
        const feixe = carregando ? null : efeitoFeixeCell({ emissor: pes, solto, chegaEm: COM_IMPACTO ? solto + .4 : Infinity }, destino, tempo);
        const raio = () => carregando
          ? desenharGalick(ctx, efeitoCargaCell(pes, { dx: direction.x, dy: direction.y, started: solto - KAME.primeiroFeixe * KAME.quadro }), tempo)
          : desenharGalick(ctx, feixe.efeito, tempo, feixe.mao, feixe.pesAlvo);
        const corpo = () => drawLutador(ctx, 'cellPerfeito', cx, cy, false, direction, 0, idade < .32 ? .3 : .75, 0, 'Kame', t);
        if (SO_CORPO) corpo();
        else if (kameSobrePersonagem(direction)) { corpo(); raio(); } else { raio(); corpo(); }
        if (feixe?.efeito.impacto) desenharImpactoGalick(ctx, feixe.efeito.impacto, tempo, feixe.efeito.versao, feixe.pesAlvo);
      }
      ctx.restore();
    }
  }
  const f = Math.min(15, Math.floor(idade / KAME.quadro)); if (tocando) $('quadro').value = f;
  $('info').textContent = `Frame ${f + 1}/16 · estágio ${NIVEL_GOKU} nos dois · alvo a ${DISTANCIA} unidades · escala ${ESCALA}`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
