const DURACAO = 2400;
const QUADROS = 36;
const COLUNAS = 6;
const ids = new Set(['goku', 'vegeta', 'boo', 'piccolo']);

function preparar(cartao, movimento) {
  const id = cartao.dataset.vocacao;
  const canvas = cartao.querySelector('canvas');
  const botao = cartao.querySelector('button');
  const nome = cartao.querySelector('h3').textContent;
  const ctx = canvas.getContext('2d');
  if (!ids.has(id) || !ctx) return;
  const folha = new Image();
  folha.src = '/media/vocacoes/' + id + '.webp';
  let animacao = 0, anterior = -1;
  let iniciou = false;

  function quadro(i) {
    if (i === anterior) return;
    anterior = i;
    const { width: w, height: h } = canvas;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(folha, i % COLUNAS * w, Math.floor(i / COLUNAS) * h, w, h, 0, 0, w, h);
  }
  function tocar() {
    if (!cartao.classList.contains('sprite-pronto')) return;
    iniciou = true;
    cancelAnimationFrame(animacao);
    const inicio = performance.now();
    const avancar = agora => {
      const tempo = agora - inicio;
      if (tempo >= DURACAO || document.hidden) { quadro(0); return; }
      quadro(Math.min(QUADROS - 1, Math.floor(tempo * QUADROS / DURACAO)));
      animacao = requestAnimationFrame(avancar);
    };
    animacao = requestAnimationFrame(avancar);
  }
  botao.setAttribute('aria-label', 'Demonstrar combate de ' + nome);
  botao.addEventListener('click', tocar);
  cartao.addEventListener('pointerenter', e => {
    if (e.pointerType === 'mouse' && !movimento.matches) tocar();
  });
  movimento.addEventListener('change', () => {
    if (movimento.matches) { cancelAnimationFrame(animacao); if (iniciou) quadro(0); }
  });
  folha.decode().then(() => {
    quadro(0);
    cartao.classList.add('sprite-pronto');
    const visivel = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      visivel.disconnect();
      if (!movimento.matches && !iniciou) tocar();
    }, { threshold: .45 });
    visivel.observe(cartao);
  }).catch(() => { botao.disabled = true; });
}

export function montarDemonstracoes(secao) {
  const movimento = matchMedia('(prefers-reduced-motion: reduce)');
  for (const cartao of secao.querySelectorAll('[data-vocacao]')) preparar(cartao, movimento);
}
