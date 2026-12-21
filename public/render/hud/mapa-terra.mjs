import { el } from './hud-elementos.mjs';

export function desenharMapaTerra(container, mundo, zonas, portais, aqui, jogador, corDestino) {
  const solo = new Image();
  const desenhar = [];
  const regioes = [...zonas].sort((a, b) => (a.nivel?.[0] ?? 0) - (b.nivel?.[0] ?? 0));
  const cartoes = regioes.map(zona => {
    const cartao = el('figure', null, 'mapa-regiao');
    cartao.classList.toggle('mapa-clareira', zona.id === mundo.vila);
    cartao.classList.toggle('aqui', zona.id === aqui);
    cartao.style.setProperty('--cor', corDestino[zona.id]);
    const legenda = el('figcaption');
    legenda.append(
      el('strong', zona.name),
      el('small', (zona.nivel ? `Nível ${zona.nivel.join('–')}` : 'Área segura · Portais da Clareira') +
        (zona.id === aqui ? ' · Você está aqui' : ''))
    );
    const tela = el('canvas');
    tela.width = 320;
    tela.height = 158;
    tela.setAttribute('aria-hidden', 'true');
    cartao.append(tela, legenda);

    const c = tela.getContext('2d');
    if (!c) return cartao;
    const escala = Math.min((tela.width - 12) / zona.w, (tela.height - 12) / zona.h);
    const largura = zona.w * escala, altura = zona.h * escala;
    const x = (tela.width - largura) / 2, y = (tela.height - altura) / 2;
    function marcar(ponto, cor, raio) {
      c.beginPath();
      c.arc(x + (ponto.x - zona.x) * escala, y + (ponto.y - zona.y) * escala, raio, 0, 2 * Math.PI);
      c.fillStyle = cor;
      c.fill();
      c.strokeStyle = '#fff';
      c.lineWidth = 1.5;
      c.stroke();
    }
    const portaisDaRegiao = portais.filter(portal => portal.area === zona.id);
    desenhar.push((sx, sy) => {
      c.clearRect(0, 0, tela.width, tela.height);
      if (sx && sy) {
        c.drawImage(solo, zona.x * sx, zona.y * sy, zona.w * sx, zona.h * sy, x, y, largura, altura);
      }
      for (const portal of portaisDaRegiao) {
        marcar(portal, portal.destinos.length === 1 ? corDestino[portal.destinos[0]] : corDestino.saida, 4);
      }
      if (jogador && zona.id === aqui) marcar(jogador, '#ff2bd6', 5);
    });
    return cartao;
  });
  container.replaceChildren(...cartoes);
  const atualizar = () => {
    const sx = solo.naturalWidth / mundo.w, sy = solo.naturalHeight / mundo.h;
    for (const desenho of desenhar) desenho(sx, sy);
  };
  solo.onload = atualizar;
  solo.src = mundo.soloUrl;
  atualizar();
}
