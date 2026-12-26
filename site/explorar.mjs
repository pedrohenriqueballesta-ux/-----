const planetas = {
  terra: { nome: 'Terra', hunts: [
    ['terra-montanhas', 'Vale da Cachoeira', 'Goku entre dinossauros e trilhas do Vale da Cachoeira'],
    ['terra-deserto', 'Deserto das Mesas', 'Goku nas formações rochosas do Deserto das Mesas'],
    ['terra-neve', 'Montanhas Nevadas', 'Goku e androides no terreno nevado']
  ] },
  namek: { nome: 'Namekusei', hunts: [
    ['inicial', 'Planícies de Namekusei', 'Goku entre as criaturas e o terreno das Planícies de Namekusei'],
    ['dificil', 'Planalto do Porunga', 'Goku e os inimigos no Planalto do Porunga'],
    ['norte', 'Cratera de Nail', 'Goku explora a ilha norte de Namekusei']
  ] },
  vegeta: { nome: 'Planeta Vegeta', hunts: [
    ['vegeta-planicies', 'Planícies Vermelhas', 'Goku e os inimigos das Planícies Vermelhas'],
    ['vegeta-lava', 'Campos de Lava', 'Goku nas trilhas vulcânicas dos Campos de Lava'],
    ['vegeta-cratera', 'Grande Cratera', 'Goku na Grande Cratera do Planeta Vegeta']
  ] }
};
for (const planeta of Object.values(planetas)) {
  planeta.capturas = planeta.hunts.map(([id,nome,alt]) => ({
    src: '/media/hunts/' + id + '.webp', alt, nome, planeta: planeta.nome
  }));
}
const todas = [
  { src: '/media/gameplay.webp', alt: 'Goku na Cidade do Oeste', nome: 'Cidade do Oeste', planeta: 'Terra' },
  ...Object.values(planetas).flatMap(p => p.capturas)
];
const movimento = matchMedia('(prefers-reduced-motion: reduce)');
const dialogo = document.querySelector('#hunt-dialog');

function navegador(container) {
  const img = container.querySelector('figure img');
  const legenda = container.querySelector('figcaption');
  const contagem = container.querySelector('[data-contagem]');
  let imagens = todas;
  let indice = 0;

  function mostrar() {
    const atual = imagens[indice];
    img.src = atual.src;
    img.alt = atual.alt;
    legenda.textContent = atual.nome + ' · ' + atual.planeta;
    contagem.textContent = (indice + 1) + ' / ' + imagens.length;
    container.querySelector('.capture-open')?.setAttribute('aria-label', 'Ampliar captura de ' + atual.nome);
  }
  function avancar(passo) {
    indice = (indice + passo + imagens.length) % imagens.length;
    mostrar();
  }
  container.querySelector('[data-prev]').addEventListener('click', () => avancar(-1));
  container.querySelector('[data-next]').addEventListener('click', () => avancar(1));
  container.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    avancar(e.key === 'ArrowLeft' ? -1 : 1);
  });
  return {
    abrir(lista, inicial = 0) { imagens = lista; indice = inicial; mostrar(); },
    indice: () => indice
  };
}

const galeria = document.querySelector('[data-gameplay]');
const mini = navegador(galeria);
const ampliada = navegador(dialogo);
mini.abrir(todas);
function ampliar(titulo, imagens, inicial) {
  dialogo.querySelector('h2').textContent = titulo;
  ampliada.abrir(imagens, inicial);
  dialogo.showModal();
}
galeria.querySelector('.capture-open').addEventListener('click', () => ampliar('Capturas do jogo', todas, mini.indice()));
dialogo.querySelector('[data-close]').addEventListener('click', () => dialogo.close());

const cache = new Map();
function preparar(src) {
  if (!cache.has(src)) {
    const imagem = new Image();
    imagem.src = src;
    cache.set(src, imagem.decode().then(() => true, () => false));
  }
  return cache.get(src);
}
for (const botao of document.querySelectorAll('[data-planeta]')) {
  const { nome, capturas } = planetas[botao.dataset.planeta];
  const foto = botao.querySelector('.planet-preview');
  const texto = botao.querySelector('[data-hunt]');
  let indice = 0, timer, versao = 0, dentro = false, foco = false;
  async function mostrar(i) {
    const v = ++versao;
    const cena = capturas[i];
    if (!await preparar(cena.src) || v !== versao) return;
    indice = i;
    const alternando = botao.classList.contains('tem-previa');
    foto.src = cena.src;
    botao.classList.add('tem-previa');
    texto.textContent = cena.nome;
    if (alternando && !movimento.matches) foto.animate(
      [{ opacity: .65, transform: 'scale(1.035)' }, { opacity: 1, transform: 'scale(1)' }],
      { duration: 330, easing: 'ease-out' }
    );
  }
  function iniciar() {
    if (timer) return;
    void mostrar(0);
    if (!movimento.matches) timer = setInterval(() => void mostrar((indice + 1) % capturas.length), 1850);
  }
  function parar() {
    if (dentro || foco) return;
    clearInterval(timer);
    timer = null;
    versao++;
    botao.classList.remove('tem-previa');
    texto.textContent = 'Ver hunts';
  }
  botao.addEventListener('pointerenter', e => {
    if (e.pointerType !== 'mouse') return;
    dentro = true;
    iniciar();
  });
  botao.addEventListener('pointerleave', () => { dentro = false; parar(); });
  botao.addEventListener('focus', () => {
    if (!botao.matches(':focus-visible')) return;
    foco = true;
    iniciar();
  });
  botao.addEventListener('blur', () => { foco = false; parar(); });
  botao.addEventListener('click', () => ampliar(nome + ' · Hunts', capturas, botao.classList.contains('tem-previa') ? indice : 0));
  movimento.addEventListener('change', () => {
    clearInterval(timer);
    timer = null;
    if (dentro || foco) iniciar();
  });
  dialogo.addEventListener('close', () => { if (!botao.matches(':hover')) { dentro = false; parar(); } });
}

const vocacoes = document.querySelector('#vocacoes');
function ativarSprites() {
  import('./demonstracoes.mjs').then(m => m.montarDemonstracoes(vocacoes)).catch(() => {
    for (const botao of vocacoes.querySelectorAll('button')) botao.disabled = true;
  });
}
const observador = new IntersectionObserver(([entrada]) => {
  if (!entrada.isIntersecting) return;
  observador.disconnect();
  ativarSprites();
}, { rootMargin: '300px' });
observador.observe(vocacoes);
