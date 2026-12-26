export async function estaAutenticado() {
  let resposta = await fetch('/api/conta/sessao');
  // Compatibilidade enquanto o portal ou o jogo ainda estiver na versão anterior.
  if (resposta.status === 404) resposta = await fetch('/api/conta/conta');
  if (resposta.status === 401) return false;
  if (!resposta.ok) throw new Error('conexao');
  return true;
}

export function entrarNoBazaar() {
  return '/entrar?' + new URLSearchParams({ voltar: location.pathname + location.search });
}

export function destinoDepoisDeEntrar() {
  const voltar = new URLSearchParams(location.search).get('voltar');
  if (voltar) {
    try {
      const url = new URL(voltar, location.origin);
      if (url.origin === location.origin && (url.pathname === '/bazaar' || url.pathname.startsWith('/bazaar/'))) {
        return url.href;
      }
    } catch { /* Destino inválido: volta para a conta. */ }
  }
  return '/minha-conta';
}

const menu = document.querySelector('.menu');
const nav = document.getElementById(menu.getAttribute('aria-controls'));
const mobile = matchMedia('(max-width: 760px)');

function abrir(aberto) {
  menu.setAttribute('aria-expanded', String(aberto));
  nav.hidden = mobile.matches && !aberto;
}

function ajustar() {
  menu.hidden = !mobile.matches;
  abrir(false);
}

menu.addEventListener('click', () => abrir(nav.hidden));
nav.addEventListener('click', event => {
  if (mobile.matches && event.target.closest('a')) abrir(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && mobile.matches && !nav.hidden) {
    abrir(false);
    menu.focus();
  }
});
mobile.addEventListener('change', ajustar);
ajustar();

const contaMenu = document.querySelector('[data-conta-menu]');
if (contaMenu) {
  async function atualizarConta() {
    const autenticado = await estaAutenticado().catch(() => null);
    contaMenu.querySelector('[data-conta-perfil]').hidden = autenticado === false;
    for (const link of contaMenu.querySelectorAll('[data-conta-visitante]')) link.hidden = autenticado !== false;
  }
  window.addEventListener('pageshow', event => { if (event.persisted) void atualizarConta(); });
  void atualizarConta();
}

const destaque = document.querySelector('#noticia-home');
if (destaque) {
  fetch('/api/central/noticias').then(r => r.ok ? r.json() : null).then(d => {
    if (!d?.destaque) return;
    const p = d.destaque, titulo = document.createElement('a'), resumo = document.createElement('p');
    titulo.className = 'text-link';
    titulo.href = '/noticias?' + new URLSearchParams({ id:p.id });
    titulo.textContent = p.titulo;
    resumo.textContent = p.resumo;
    destaque.append(titulo,resumo);
    destaque.hidden = false;
  }).catch(() => {});
}
const estadoJogo=document.querySelector('#estado-jogo');
if(estadoJogo){
  let status=null;
  function desenharStatus(){
    if(!status)return;
    const m=status.manutencao;
    estadoJogo.hidden=!m&&status.pronto;
    if(!m){estadoJogo.textContent='Servidor do jogo temporariamente indisponível.';return;}
    const minutos=Math.max(0,Math.ceil((Date.parse(m.inicio)-Date.now())/60000));
    estadoJogo.textContent=m.titulo+(m.ativa?' · Até '+new Date(m.fim).toLocaleString('pt-BR'):' · Início em '+minutos+' min');
  }
  async function consultarStatus(){
    if(document.hidden)return;
    try{const r=await fetch('/api/status');status=await r.json();}
    catch{status={pronto:false};}
    desenharStatus();
  }
  void consultarStatus();setInterval(consultarStatus,30000);setInterval(desenharStatus,1000);
}
