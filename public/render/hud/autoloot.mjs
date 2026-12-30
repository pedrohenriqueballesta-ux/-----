// Aba Autoloot do Hunt Analyzer (Pedro, 02/12/2026; venda automática em 29/12/2026): para cada item, o jogador escolhe
// Guardar, Vender ou Não recolher. Toda regra fica no servidor; aqui só se mostra o estado e se envia a escolha.
import { nomeComRaridade } from './hud-elementos.mjs';
import { ITENS_NEGOCIAVEIS } from '../../shared/sistemas/itens-negociaveis.mjs';
import { podeVenderAutomatico, utilidadeDoItem } from '../../shared/sistemas/venda-automatica.mjs';

const numero = n => Math.round(n || 0).toLocaleString('pt-BR');
const relogio = segundos => {
  const s = Math.max(0, Math.ceil(segundos));
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(n => String(n).padStart(2, '0')).join(':');
};
const elemento = (tag, texto, classe) => {
  const e = document.createElement(tag); e.textContent = texto; if (classe) e.className = classe; return e;
};
export const modoAutoloot = (s, id) => s?.lootVenda?.includes(id) ? 'vender' : s?.lootIgnorado?.includes(id) ? 'ignorar' : 'guardar';

// Itens da lista: os já marcados, os que caíram na sessão e os da mochila que podem ser vendidos.
export function itensAutoloot(s, drops = []) {
  const ids = new Set([...(s?.lootVenda ?? []), ...(s?.lootIgnorado ?? []), ...drops.map(d => d.id),
    ...Object.entries(s?.inventory ?? {}).filter(([id, n]) => n > 0 && podeVenderAutomatico(id)).map(([id]) => id)]);
  return [...ids].filter(id => Object.hasOwn(ITENS_NEGOCIAVEIS, id))
    .sort((a, b) => ITENS_NEGOCIAVEIS[a].nome.localeCompare(ITENS_NEGOCIAVEIS[b].nome, 'pt-BR'));
}
export function textoVendaAutomatica(s, zeniVendas = 0) {
  const venda = s?.vendaAtiva;
  const estado = venda
    ? 'Venda automática ativa: ' + relogio(venda.segundos) + (venda.pausada ? ' (pausada em área segura).' : ' restantes.')
    : (s?.inventory?.['venda-automatica'] > 0 ? 'Venda automática desligada: use o item da sua mochila para ligar.'
      : 'Venda automática desligada: compre o item na Store e use pela mochila.') +
      (s?.lootVenda?.length ? ' Até lá, os itens marcados para vender vão para a mochila.' : '');
  return estado + (zeniVendas > 0 ? ' Vendido nesta sessão: ' + numero(zeniVendas) + ' Z.' : '');
}

let confirmando = null, redesenhar = () => {};
function linhaItem(s, id) {
  const item = ITENS_NEGOCIAVEIS[id], vendavel = podeVenderAutomatico(id), uso = utilidadeDoItem(id), atual = modoAutoloot(s, id);
  const linha = elemento('div', '', 'mochila-autoloot-item'); linha.dataset.item = id;
  const img = document.createElement('img'); img.src = item.icone ?? ''; img.alt = '';
  const texto = document.createElement('span');
  texto.append(nomeComRaridade(elemento('strong', item.nome), id),
    elemento('small', vendavel ? numero(item.precoNpc) + ' Z cada' + (uso ? ' · usado em: ' + uso : '') : 'Nunca é vendido automaticamente'));
  const opcoes = elemento('div', '', 'autoloot-opcoes'); opcoes.setAttribute('role', 'group'); opcoes.setAttribute('aria-label', item.nome);
  const botao = (rotulo, modo, pressionado) => {
    const b = elemento('button', rotulo); b.type = 'button'; b.dataset.autolootModo = modo;
    if (pressionado !== undefined) b.setAttribute('aria-pressed', String(pressionado));
    opcoes.append(b);
  };
  if (confirmando === id && vendavel) {
    opcoes.append(elemento('em', 'Este item é usado em: ' + uso + '. Vender mesmo assim?'));
    botao('Vender', 'confirmar'); botao('Cancelar', 'cancelar');
  } else {
    botao('Guardar', 'guardar', atual === 'guardar');
    if (vendavel) botao('Vender', 'vender', atual === 'vender');
    botao('Não recolher', 'ignorar', atual === 'ignorar');
  }
  linha.append(img, texto, opcoes);
  return linha;
}
export function desenharAutoloot(root, s, analise) {
  const corpo = root.querySelector('.hunt-analyzer-dados'), ids = itensAutoloot(s, analise?.drops);
  redesenhar = () => desenharAutoloot(root, s, analise);
  const assinatura = 'autoloot|' + confirmando + '|' + ids.map(id => id + ':' + modoAutoloot(s, id)).join(',');
  if (corpo.dataset.encontros !== assinatura) {
    // Redesenhar não pode tirar o foco de quem usa o teclado.
    const foco = corpo.contains(document.activeElement) ? document.activeElement : null;
    const itemFoco = foco?.closest('[data-item]')?.dataset.item, modoFoco = foco?.dataset.autolootModo;
    corpo.dataset.encontros = assinatura;
    const caixa = elemento('div', '', 'mochila-autoloot');
    caixa.append(elemento('p', '', 'autoloot-estado'),
      elemento('p', 'Escolha o que fazer com cada item que cair. Vender não mexe no que já está na mochila. Épicos, lendários, peças com tier, poções e comidas nunca são vendidos.'));
    if (!ids.length) caixa.append(elemento('p', 'Os itens aparecem aqui conforme caírem na hunt.'));
    caixa.append(...ids.map(id => linhaItem(s, id)));
    corpo.replaceChildren(caixa);
    if (itemFoco) {
      const botoes = [...corpo.querySelectorAll('[data-item="' + itemFoco + '"] button')];
      (botoes.find(b => b.dataset.autolootModo === modoFoco) ?? botoes[0])?.focus({ preventScroll: true });
    }
  }
  const estado = corpo.querySelector('.autoloot-estado'), texto = textoVendaAutomatica(s, analise?.zeniVendas);
  if (estado.textContent !== texto) estado.textContent = texto;
}
export function instalarAutoloot(root, enviar) {
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-autoloot-modo]'), item = b?.closest('[data-item]')?.dataset.item;
    if (!item) return;
    const modo = b.dataset.autolootModo;
    if (modo === 'cancelar') { confirmando = null; redesenhar(); return; }
    if (modo === 'vender' && b.getAttribute('aria-pressed') !== 'true' && utilidadeDoItem(item)) { confirmando = item; redesenhar(); return; }
    confirmando = null;
    enviar({ type: 'autoloot', item, modo: modo === 'confirmar' ? 'vender' : modo });
  });
}
