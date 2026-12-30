// Aba Consumíveis do painel Auto Hunt (20/12/2026): o jogador escolhe a poção de XP e o extensor de mochila que o
// Auto Hunt renova sozinho, e a comida que a comida automática usa. Toda regra (gastar, validar, um por vez) fica
// no servidor; aqui só se mostra o que há na mochila e se envia a escolha.
import { CONFIG } from '../../shared/nucleo/config.mjs';
import { ITENS_PREMIUM } from '../../shared/sistemas/itens-premium.mjs';
import { ITENS_NEGOCIAVEIS } from '../../shared/sistemas/itens-negociaveis.mjs';
import { COMIDAS, curaComidaComum } from '../../shared/tecnicas/consumiveis-hotkeys.mjs';
import { CONSUMIVEIS_LOOT } from '../../shared/tecnicas/consumiveis-loot.mjs';

const relogio = segundos => {
  const s = Math.max(0, Math.ceil(segundos));
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(n => String(n).padStart(2, '0')).join(':');
};
const numero = n => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
const efeitoComida = (id, s) => {
  if (id === 'food') return '+' + numero(curaComidaComum(s?.stats)) + ' HP/s · ' + CONFIG.foodDuration + ' s';
  const c = CONSUMIVEIS_LOOT[id];
  return [c.hpPorSegundo && '+' + numero(c.hpPorSegundo) + ' HP/s', c.kiPorSegundo && '+' + numero(c.kiPorSegundo) + ' Ki/s', c.duracao + ' s']
    .filter(Boolean).join(' · ');
};
const quantidade = (s, id) => s.inventory?.[id] || 0;

export function instalarConsumiveisAutoHunt(painel, enviar) {
  const $ = id => painel.querySelector('#' + id);
  const campos = [
    { campo: 'pocaoXp', select: $('pocaoXpAuto'), info: $('autoPocaoXpInfo'), escolha: 'pocaoXpAuto', ligado: 'autoPocaoXp',
      itens: Object.values(ITENS_PREMIUM).filter(i => i.bonusXp), padrao: 'Usa a poção escolhida quando a atual acabar, dentro das hunts.' },
    { campo: 'extensor', select: $('extensorAuto'), info: $('autoExtensorInfo'), escolha: 'extensorAuto', ligado: 'autoExtensor',
      itens: Object.values(ITENS_PREMIUM).filter(i => i.bonusCapacidade), padrao: 'Usa o extensor escolhido quando o atual acabar, dentro das hunts.' },
  ];
  const botaoComida = $('comidaAutoEscolher'), listaComida = $('comidaAutoLista');
  const infoVenda = $('autoVendaInfo');
  let estado = null, assinaturaComida = '';

  for (const c of campos) {
    c.assinatura = '';
    c.select.onchange = () => enviar({ type: 'escolherConsumivelAuto', campo: c.campo, item: c.select.value || null });
  }
  const abrirLista = aberta => {
    listaComida.hidden = !aberta;
    botaoComida.setAttribute('aria-expanded', String(aberta));
    if (aberta) desenharLista(true);
  };
  botaoComida.onclick = () => abrirLista(listaComida.hidden);

  function opcaoComida(id, s) {
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('role', 'option');
    b.setAttribute('aria-selected', String((s.comidaEscolhida ?? null) === id));
    const texto = document.createElement('span'), nome = document.createElement('strong'), detalhe = document.createElement('small');
    if (id) {
      const img = document.createElement('img'); img.src = ITENS_NEGOCIAVEIS[id].icone; img.alt = '';
      nome.textContent = ITENS_NEGOCIAVEIS[id].nome; detalhe.textContent = efeitoComida(id, s);
      const qtd = document.createElement('b'); qtd.textContent = '×' + quantidade(s, id);
      texto.append(nome, detalhe); b.append(img, texto, qtd);
    } else {
      nome.textContent = 'Automática'; detalhe.textContent = 'Escolhe pela vida e pelo Ki, entre as comidas da mochila.';
      texto.append(nome, detalhe); b.append(document.createElement('span'), texto);
    }
    b.onclick = async () => {
      abrirLista(false);
      await enviar({ type: 'escolherConsumivelAuto', campo: 'comida', item: id });
    };
    return b;
  }
  function desenharLista(forcar = false) {
    const s = estado; if (!s || listaComida.hidden) return;
    // Só as comidas que o jogador tem; a escolhida continua listada mesmo se acabou, para ele ver que acabou.
    const disponiveis = COMIDAS.filter(id => quantidade(s, id) > 0 || id === s.comidaEscolhida);
    const assinatura = (s.comidaEscolhida ?? '') + '|' + numero(curaComidaComum(s.stats)) + '|' + disponiveis.map(id => id + ':' + quantidade(s, id)).join(',');
    if (!forcar && assinatura === assinaturaComida) return;
    assinaturaComida = assinatura;
    listaComida.replaceChildren(opcaoComida(null, s), ...disponiveis.map(id => opcaoComida(id, s)));
  }

  return s => {
    estado = s;
    for (const c of campos) {
      const escolhido = s[c.escolha] ?? '';
      // Mostra só o que há na mochila (e a escolha atual, mesmo zerada). Não redesenha com a lista aberta.
      const opcoes = c.itens.filter(i => quantidade(s, i.id) > 0 || i.id === escolhido);
      const assinatura = escolhido + '|' + opcoes.map(i => i.id + ':' + quantidade(s, i.id)).join(',');
      if (assinatura !== c.assinatura && document.activeElement !== c.select) {
        c.assinatura = assinatura;
        const nenhum = c.campo === 'pocaoXp' ? 'Nenhuma' : 'Nenhum';
        c.select.replaceChildren(new Option(opcoes.length ? nenhum : nenhum + ' na mochila', ''),
          ...opcoes.map(i => new Option('+' + (i.bonusXp || i.bonusCapacidade) + '% · ' + quantidade(s, i.id) + ' na mochila', i.id)));
        c.select.value = escolhido;
      }
      const ativo = c.campo === 'pocaoXp' ? s.pocaoXpAtiva : s.extensorAtivo;
      const texto = ativo
        ? (c.campo === 'pocaoXp'
          ? 'Ativa: +' + ativo.percentual + '% de XP · ' + relogio(ativo.segundos) + (ativo.pausada ? ' (pausada fora das hunts)' : '')
          : 'Ativo: +' + ITENS_PREMIUM[ativo.id].bonusCapacidade + '% de capacidade · ' + relogio(ativo.segundos))
        : s[c.ligado] && escolhido && !quantidade(s, escolhido) ? 'Sem ' + ITENS_PREMIUM[escolhido].nome + ' na mochila.'
        : s[c.ligado] && !escolhido ? 'Escolha abaixo qual usar.' : c.padrao;
      if (c.info.textContent !== texto) c.info.textContent = texto;
    }
    const naMochila = quantidade(s, 'venda-automatica');
    const textoVenda = s.vendaAtiva ? 'Ativa: ' + relogio(s.vendaAtiva.segundos) + (s.vendaAtiva.pausada ? ' (pausada em área segura)' : '') + ' · ' + naMochila + ' na mochila'
      : s.autoVenda && !naMochila ? 'Sem venda automática na mochila.' : 'Usa outra da mochila quando a atual acabar, dentro das hunts.';
    if (infoVenda && infoVenda.textContent !== textoVenda) infoVenda.textContent = textoVenda;
    const comida = s.comidaEscolhida;
    const rotulo = comida ? ITENS_NEGOCIAVEIS[comida].nome + ' · ' + quantidade(s, comida) : 'Automática';
    if (botaoComida.dataset.rotulo !== rotulo) {
      botaoComida.dataset.rotulo = rotulo;
      const partes = [];
      if (comida) { const img = document.createElement('img'); img.src = ITENS_NEGOCIAVEIS[comida].icone; img.alt = ''; partes.push(img); }
      partes.push(document.createTextNode(rotulo + ' ▾'));
      botaoComida.replaceChildren(...partes);
    }
    desenharLista();
  };
}
