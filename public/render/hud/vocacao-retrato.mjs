import { RETRATO_MAJIN_BOO } from '../../art/personagens/majin-boo/folhas.mjs';
import { vocacaoDoPersonagem } from '../../shared/sistemas/vocacoes.mjs';

const retratos = {
  goku: '/assets/hud/vocacoes/goku.png',
  vegeta: '/assets/hud/vocacoes/vegeta.png',
  boo: RETRATO_MAJIN_BOO,
  piccolo: '/assets/hud/vocacoes/profile_piccolo.png'
};

export function atualizarRetratoVocacao(imagem, valor) {
  const { id, nome } = vocacaoDoPersonagem(valor?.id || valor);
  const src = retratos[id] ?? retratos.goku;
  if (imagem.getAttribute('src') !== src) imagem.src = src;
  imagem.alt = nome;
}

export function retratoVocacao(valor) {
  const imagem = document.createElement('img');
  imagem.className = 'vocacao-retrato';
  atualizarRetratoVocacao(imagem, valor);
  return imagem;
}

const desenhistas = {
  goku: () => import('../../art/personagens/goku/goku.mjs').then(m => m.drawGoku),
  vegeta: () => import('../../art/personagens/vegeta/vegeta.mjs').then(m => m.drawVegeta),
  boo: () => import('../../art/personagens/majin-boo/boo.mjs').then(m => m.drawBoo),
  piccolo: () => import('../../art/personagens/piccolo/piccolo.mjs').then(m => m.drawPiccolo)
};

export function spriteVocacao(valor, aparencia) {
  const vocacao = vocacaoDoPersonagem(valor?.id || valor);
  const canvas = document.createElement('canvas');
  canvas.className = 'entrada-vocacao-sprite';
  canvas.width = 96;
  canvas.height = 128;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Sprite da vocação ' + vocacao.nome);

  desenhistas[vocacao.sprite]().then(desenhar => {
    const ctx = canvas.getContext('2d');
    let tentativas = 0;
    const quadro = () => {
      if (!canvas.isConnected) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(48, 118);
      ctx.scale(1.5, 1.5);
      const forma=aparencia?.forma??'base';
      const pronto = desenhar(ctx, {
        facing:{x:0,y:1}, moving:false,
        transformed:forma!=='base' && forma!=='kaioken', forma, skin:aparencia?.skin,
      }, { x: 0, y: 0 }, 0);
      ctx.restore();
      if (!pronto && tentativas++ < 90) requestAnimationFrame(quadro);
    };
    quadro();
  }).catch(() => canvas.setAttribute('aria-label', 'Vocação ' + vocacao.nome + ' (sprite indisponível)'));
  return canvas;
}
