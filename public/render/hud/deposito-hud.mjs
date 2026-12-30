// Janela do depósito do Depot (30/12/2026): 100 espaços com barra de rolar, ao lado da mochila. O cliente só mostra e
// pede; o servidor (shared/sistemas/deposito.mjs) confere e devolve o depósito inteiro a cada ação.
import { ITENS_NEGOCIAVEIS } from '../../shared/sistemas/itens-negociaveis.mjs';
import { DEPOSITO } from '../../shared/sistemas/deposito.mjs';
import { aplicarRaridadeItem, marcarItemInspecionavel } from './hud-elementos.mjs';

export const ARRASTO_DEPOSITO = 'application/x-dbi-deposito';
const ARRASTO_MOCHILA = 'application/x-dbi-slot', ARRASTO_ITEM = 'application/x-dbi-item';
const AJUDA = 'Clique guarda ou retira a pilha toda. Botão direito escolhe a quantidade. Também dá para arrastar.';
const criar = (tag, classe, texto) => { const e = document.createElement(tag); if (classe) e.className = classe; if (texto != null) e.textContent = texto; return e; };
const numero = n => Number(n || 0).toLocaleString('pt-BR');

// Quantidade a guardar ou retirar (1 até a pilha), por cima da janela onde o item está.
export function escolherQuantidade({ janela, titulo, total, confirmar, seguir }) {
  const fundo = criar('div', 'mochila-dialogo-fundo'), caixa = criar('div', 'mochila-dialogo');
  const linha = criar('div', 'mochila-dialogo-qtd'), faixa = criar('input'), num = criar('input');
  faixa.type = 'range'; num.type = 'number';
  for (const campo of [faixa, num]) { campo.min = '1'; campo.max = String(total); campo.value = String(total); campo.setAttribute('aria-label', 'Quantidade'); }
  const ler = v => Math.max(1, Math.min(total, Math.floor(Number(v)) || 1));
  faixa.oninput = () => { num.value = faixa.value; };
  num.oninput = () => { faixa.value = String(ler(num.value)); };
  linha.append(faixa, num);
  const botoes = criar('div', 'mochila-dialogo-botoes'), nao = criar('button', null, 'Cancelar'), sim = criar('button', 'primario', confirmar);
  nao.type = sim.type = 'button';
  nao.onclick = () => fundo.remove();
  sim.onclick = () => { fundo.remove(); seguir(ler(num.value)); };
  num.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); sim.click(); } };
  botoes.append(nao, sim); caixa.append(criar('strong', null, titulo), linha, botoes); fundo.append(caixa);
  fundo.onclick = e => { if (e.target === fundo) fundo.remove(); };
  janela.addEventListener('close', () => fundo.remove(), { once: true });
  janela.append(fundo); num.focus(); num.select();
}

export function instalarDeposito({ acao, mochila, abrirMochila }) {
  const janela = criar('dialog', 'mochila deposito'); janela.id = 'depositoDialog'; janela.setAttribute('aria-label', 'Depósito');
  const topo = criar('header', 'mochila-topo'), fechar = criar('button', 'mochila-x', '✕');
  fechar.type = 'button'; fechar.setAttribute('aria-label', 'Fechar'); fechar.onclick = () => janela.close();
  topo.append(criar('h2', null, 'DEPÓSITO'), fechar);
  const uso = criar('p', 'deposito-uso'), grade = criar('div', 'mochila-grade deposito-grade');
  const status = criar('p', 'deposito-status', AJUDA); status.setAttribute('role', 'status');
  janela.append(topo, uso, grade, status); document.body.append(janela);
  let espacos = [], enviando = false, arrastando = false, menu = null;

  const fecharMenu = () => { menu?.remove(); menu = null; };
  const avisar = (texto, erro = false) => { status.textContent = texto; status.classList.toggle('erro', erro); };

  // Uma ação por vez: a resposta traz o depósito novo, e duas no ar poderiam chegar trocadas.
  async function pedir(dados, feito) {
    if (enviando) return false;
    enviando = true;
    try {
      const r = await acao(dados);
      if (Array.isArray(r?.deposito)) { espacos = r.deposito; desenhar(); }
      if (r?.ok) avisar(feito ? feito(r) : AJUDA); else avisar(r?.reason || 'Não foi possível concluir.', true);
      return r?.ok === true;
    } catch (e) { avisar(e.message || 'Falha de conexão.', true); return false; }
    finally { enviando = false; }
  }
  const nome = id => ITENS_NEGOCIAVEIS[id]?.nome ?? id;
  const guardar = (de, item, quantidade, para) => pedir({ type: 'depositoGuardar', de, item, quantidade, para },
    r => 'Guardado: ' + numero(r.quantidade) + ' × ' + nome(item) + '.');
  const retirar = (de, item, quantidade, para) => pedir({ type: 'depositoRetirar', de, item, quantidade, para },
    r => 'Retirado: ' + numero(r.quantidade) + ' × ' + nome(item) + '.');

  function abrirMenu(e, n, pilha) {
    fecharMenu();
    menu = criar('div', 'mochila-menu');
    const opcao = (texto, aoClicar) => { const b = criar('button', null, texto); b.type = 'button'; b.onclick = () => { fecharMenu(); aoClicar(); }; menu.append(b); };
    menu.append(criar('strong', null, nome(pilha.item) + ' × ' + numero(pilha.qty)));
    opcao('Retirar tudo', () => retirar(n, pilha.item));
    if (pilha.qty > 1) opcao('Retirar quantidade…', () => escolherQuantidade({ janela, titulo: 'Retirar ' + nome(pilha.item),
      total: pilha.qty, confirmar: 'Retirar', seguir: q => retirar(n, pilha.item, q) }));
    janela.append(menu);
    const r = janela.getBoundingClientRect(), m = menu.getBoundingClientRect(), s = e.currentTarget.getBoundingClientRect();
    const x = (e.detail || e.clientX ? e.clientX : s.right) - r.left, y = (e.detail || e.clientY ? e.clientY : s.top) - r.top;
    menu.style.left = Math.max(6, Math.min(x, r.width - m.width - 6)) + 'px';
    menu.style.top = Math.max(6, Math.min(y, r.height - m.height - 6)) + 'px';
  }

  function criarEspaco(pilha, n) {
    const slot = criar('button', pilha ? 'slot' : 'slot slot-vazio'); slot.type = 'button'; slot.dataset.deposito = n;
    slot.addEventListener('dragover', e => {
      if (![ARRASTO_DEPOSITO, ARRASTO_MOCHILA].some(t => e.dataTransfer.types.includes(t))) return;
      e.preventDefault(); e.dataTransfer.dropEffect = 'move'; slot.classList.add('slot-destino');
    });
    slot.addEventListener('dragleave', () => slot.classList.remove('slot-destino'));
    slot.addEventListener('drop', e => {
      slot.classList.remove('slot-destino');
      const daqui = e.dataTransfer.getData(ARRASTO_DEPOSITO), daMochila = e.dataTransfer.getData(ARRASTO_MOCHILA);
      if (!daqui && daMochila === '') return;
      e.preventDefault(); e.stopPropagation();
      if (!daqui) { guardar(Number(daMochila), e.dataTransfer.getData(ARRASTO_ITEM), undefined, n); return; }
      const { de, item } = JSON.parse(daqui);
      if (de !== n) pedir({ type: 'depositoMover', de, item, para: n });
    });
    if (!pilha) { slot.setAttribute('aria-label', 'Espaço ' + (n + 1) + ' vazio'); return slot; }
    const item = ITENS_NEGOCIAVEIS[pilha.item];
    marcarItemInspecionavel(aplicarRaridadeItem(slot, pilha.item), pilha.item);
    slot.setAttribute('aria-label', nome(pilha.item) + ' × ' + pilha.qty + ' · clique para retirar');
    const img = criar('img', 'mochila-item-icone'); img.src = item?.icone ?? ''; img.alt = ''; img.draggable = false;
    slot.append(img);
    if (item?.tier) slot.append(criar('small', 'tier-selo', 'T' + item.tier));
    slot.append(criar('em', null, pilha.qty));
    slot.draggable = true;
    slot.addEventListener('dragstart', e => {
      arrastando = true; e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData(ARRASTO_DEPOSITO, JSON.stringify({ de: n, item: pilha.item }));
    });
    slot.addEventListener('dragend', () => { arrastando = false; });
    slot.onclick = () => { if (!arrastando) retirar(n, pilha.item); };
    slot.addEventListener('contextmenu', e => { e.preventDefault(); abrirMenu(e, n, pilha); });
    return slot;
  }
  function desenhar() {
    fecharMenu();
    const rolagem = grade.scrollTop;
    grade.replaceChildren(...espacos.map(criarEspaco));
    grade.scrollTop = rolagem;
    uso.replaceChildren(criar('b', null, espacos.filter(Boolean).length + ' / ' + DEPOSITO.espacos), ' espaços usados · sem limite de peso');
  }
  // Encosta na mochila, do lado que tiver espaço; se o jogador já arrastou a janela, janelas-hud repõe a posição dele em seguida.
  function encaixar() {
    const m = mochila.getBoundingClientRect(), largura = janela.offsetWidth, folga = 10;
    const direita = m.right + folga;
    const x = direita + largura <= innerWidth ? direita : m.left - folga - largura;
    janela.style.setProperty('--m', getComputedStyle(mochila).getPropertyValue('--m') || '1');
    janela.style.left = Math.max(0, Math.min(x, innerWidth - janela.offsetWidth)) + 'px';
    janela.style.top = Math.max(0, m.top) + 'px';
  }
  document.addEventListener('pointerdown', e => { if (menu && !menu.contains(e.target)) fecharMenu(); }, true);
  janela.addEventListener('close', fecharMenu);

  let aqui = null, abriuMochila = false;
  async function abrir() {
    if (janela.open) { janela.close(); return; }
    espacos = [];
    if (!await pedir({ type: 'depositoAbrir' }) || aqui === null || janela.open) return;
    if (!mochila.open) { abrirMochila(); abriuMochila = true; }
    janela.show(); encaixar();
  }
  // Chamado a cada atualização: a janela abre ao entrar num posto do Depot e fecha ao sair dele.
  function posto(n) {
    if (n === aqui) return;
    aqui = n;
    if (n !== null) { if (!janela.open) abrir(); return; }
    if (janela.open) janela.close();
    if (abriuMochila && mochila.open) mochila.close();
    abriuMochila = false;
  }
  return { abrir, posto, guardar, retirar, aberto: () => janela.open };
}
