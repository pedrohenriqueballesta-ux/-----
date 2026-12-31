import { aplicarRaridadeItem } from '../render/hud/hud-elementos.mjs';
import { desenharMapaTerra } from '../render/hud/mapa-terra.mjs';
import { acaoConsumivel } from '../shared/tecnicas/consumiveis-hotkeys.mjs';
import { RECUPERACAO_POCAO } from '../shared/tecnicas/consumiveis-loot.mjs';
import { NOVOS_ITENS } from '../shared/sistemas/catalogo-itens.mjs';
import { ITENS_PREMIUM } from '../shared/sistemas/itens-premium.mjs';
import { ITENS_NEGOCIAVEIS } from '../shared/sistemas/itens-negociaveis.mjs';
import { nomeDaForma } from '../shared/tecnicas/formas.mjs';
import { REGENERACAO_NAMEKUSEIJIN } from '../shared/tecnicas/regeneracao-namekuseijin.mjs';
import { nivelDaTecnica, tecnicaDaVocacao, tecnicasDoPerfil } from '../shared/tecnicas/barra-tecnicas.mjs';
import {instalarIconesAnimados} from '../render/hud/icones-animados.mjs';
import {instalarStore} from '../render/hud/store.mjs';
import {instalarBattlePass} from '../render/hud/battle-pass-hud.mjs';
import {instalarBarraTecnicas,atualizarBarraTecnicas} from '../render/hud/barra-tecnicas-hud.mjs';
import { atualizarContadorRecarga, recargaConsumivel } from '../render/hud/recargas-hud.mjs';
import { instalarComboAutoHunt } from '../render/hud/combo-auto-hunt.mjs';
import { instalarConsumiveisAutoHunt } from '../render/hud/consumiveis-auto-hunt.mjs';
import { instalarAutoloot } from '../render/hud/autoloot.mjs';
import { podeVenderAutomatico, utilidadeDoItem } from '../shared/sistemas/venda-automatica.mjs';
import {atualizarHuntAnalyzer,instalarHuntAnalyzer} from '../render/hud/hunt-analyzer.mjs';
import {instalarJanelasHud} from '../render/hud/janelas-hud.mjs';
import {instalarAbasHud} from '../render/hud/abas-hud.mjs';
import {atualizarRetratoVocacao} from '../render/hud/vocacao-retrato.mjs';
// HUD: tudo o que o jogo mostra e liga na página (barras, botões, painéis, notificações, loja,
// janela do portal e mapa). O resto do cliente (mapa, rede, teclado, joystick) fica em game.mjs.
// A HUD está em troca (ramo hud-nova): qualquer elemento pode sumir da página sem derrubar o jogo.
// `$` devolve um elemento vazio que aceita tudo e não faz nada, e avisa no console uma vez por id.
import { CONFIG, PLANETS, PORTAIS, SALA_TREINO, ZONES, zonasDe, areaPorId, lugar } from '../shared/index.mjs';
import { areaDaSalaSelo, areaDaSalaInfernal } from '../shared/nucleo/config.mjs';
import { slotsDaMochila } from '../shared/nucleo/characters.mjs';
import { instalarSalaTreinoHud } from '../render/hud/sala-treino-hud.mjs';
import { instalarDueloHud } from '../render/hud/duelo-hud.mjs';
import { instalarLoja } from '../render/hud/loja.mjs';
import { instalarForja } from '../render/hud/forja-hud.mjs';
import { instalarTroca, CURSOR_MIRA } from '../render/hud/troca-hud.mjs';
import { noDepot } from '../shared/mundo/depot.mjs';
import { ARRASTO_DEPOSITO, escolherQuantidade, instalarDeposito } from '../render/hud/deposito-hud.mjs';
import { instalarProficiencia } from '../render/hud/proficiencia-hud.mjs';
import { arvoreArma } from '../shared/sistemas/proficiencia.mjs';
import { JARRA_SELADA } from '../shared/sistemas/jarra-selada-config.mjs';
import { PASSAGEM_INFERNAL } from '../shared/sistemas/passagem-infernal-config.mjs';
import { LUA_DE_SANGUE } from '../shared/sistemas/lua-de-sangue.mjs';
import { instalarRestauracao } from '../render/hud/restauracao-hud.mjs';
import { instalarBestiario } from '../render/hud/bestiario.mjs';
import { instalarNovidadesHud } from '../render/hud/novidades-hud.mjs';
import { avisarVendasAoEntrar } from '../render/hud/aviso-vendas.mjs';
import { instalarDetalhesHabilidades } from '../render/hud/detalhes-habilidades.mjs';
import { instalarPainelCriadores } from '../render/hud/criadores.mjs';
import { instalarGodmodeHud } from '../render/hud/godmode-hud.mjs';
import { instalarPainelMovel, instalarArrasto, limitarPosicaoPainel } from '../render/hud/painel-movel.mjs';

let atualizarDetalhes = () => {};
let atualizarComboAutoHunt, atualizarConsumiveisAutoHunt;
let novidadesHud = null;
let bestiarioHud = null;
let atualizarSalaTreinoHud = null, atualizarDueloHud = null;
let atualizarPainelCriadores;
let lojaHud = null;let forjaHud = null;let proficienciaHud = null;let trocaHud = null;let restauracaoHud = null;let depositoHud = null;let abasHud=null;let godmodeHud=null;
const avisados = new Set();
const VAZIO = new Proxy(function () {}, {
  get: (_, chave) => chave === Symbol.toPrimitive ? () => '' : chave === Symbol.iterator ? [][Symbol.iterator].bind([]) : ['options', 'children'].includes(chave) ? [] : VAZIO,
  set: () => true,
  apply: () => VAZIO
});
export const $ = id => {
  const elemento = document.getElementById(id);
  if (elemento) return elemento;
  if (!avisados.has(id)) { avisados.add(id); console.warn('HUD: elemento #' + id + ' não existe na página (ignorado).'); }
  return VAZIO;
};

// Ligação com o jogo: ação no servidor, chamada à API, estado atual e soltar as teclas.
let ctx = null;
const action = data => ctx?.action(data);

const integer = v => Math.round(v).toLocaleString('pt-BR');
const clock = seconds => { const n = Math.max(0, Math.ceil(seconds)); return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0'); };



// Chat com canais em abas que a pessoa escolhe (padrão: só Global + o botão "+").
// Cada canal tem sua própria conversa e uma introdução curta; Sistema é um canal à parte.
const CANAIS = {
  global:  { nome: 'Global',   intro: 'Todos os jogadores, em qualquer lugar.' },
  local:   { nome: 'Local',    intro: 'Quem está com você aqui agora. Para se juntar a alguém na cidade: /encontrar Nome.' },
  trade:   { nome: 'Comércio', intro: 'Compra, venda e troca de itens.' },
  sistema: { nome: 'Sistema',  intro: 'Avisos do jogo.' }
};
const chatMsgs = [];
const conversasPrivadas = new Map();
const privadasNaoLidas = new Set();
let avisoPrivadoTimer;
const canalDe = id => Object.hasOwn(CANAIS, id) ? CANAIS[id] : conversasPrivadas.get(id);
let canaisAbertos = ['global'], canalChat = 'global';
try { const s = JSON.parse(localStorage.getItem('dbi-chat-abas')); if (Array.isArray(s) && s.length && s.every(c => Object.hasOwn(CANAIS, c))) { canaisAbertos = s; canalChat = s[0]; } } catch {}
const salvarAbas = () => { try { localStorage.setItem('dbi-chat-abas', JSON.stringify(canaisAbertos.filter(c => Object.hasOwn(CANAIS, c)))); } catch {} };

function linhaChat(msg) {
  const linha = document.createElement('p'), tag = document.createElement('b');
  if (conversasPrivadas.has(msg.canal)) linha.className = 'chat-linha-privada';
  if (msg.canal === 'sistema') { tag.className = 'chat-sistema'; tag.textContent = '• '; }
  else {
    tag.className = 'chat-nome'; tag.textContent = msg.nome + ': ';
    // Nome de outro jogador: clicar abre o pedido de encontro (cidades em instâncias, 10/12/2026).
    if (msg.nome && msg.nome !== 'Sistema' && msg.nome !== ctx?.snapshot()?.self?.name) {
      tag.classList.add('chat-nome-clicavel'); tag.title = 'Opções para ' + msg.nome;
      tag.setAttribute('role', 'button'); tag.tabIndex = 0;
      tag.onclick = () => menuJogadorChat(msg.nome);
      tag.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tag.click(); } };
    }
  }
  linha.append(tag, msg.texto); return linha;
}
function menuJogadorChat(nome) {
  const menu = document.getElementById('chatMenu'); if (!menu) return;
  const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Pedir encontro com ' + nome;
  b.onclick = () => { menu.classList.add('hidden'); action({ type: 'pedirEncontro', nome }); };
  const privado = document.createElement('button');
  privado.type = 'button'; privado.textContent = 'Mensagem privada';
  privado.onclick = () => abrirChatPrivado(nome);
  const duelo = document.createElement('button'); duelo.type = 'button'; duelo.textContent = 'Desafiar para duelo';
  duelo.onclick = () => { menu.classList.add('hidden'); action({ type: 'desafiarDuelo', nome }); };
  menu.replaceChildren(privado, b, duelo); menu.classList.remove('hidden');
}
// Pedidos de encontro recebidos: aviso com Aceitar / Recusar enquanto o prazo corre.
let assinaturaPedidos = '';
function renderPedidosEncontro(pedidos = []) {
  let caixa = document.getElementById('pedidosEncontro');
  if (!caixa) { caixa = document.createElement('div'); caixa.id = 'pedidosEncontro'; caixa.className = 'pedidos-encontro'; document.body.append(caixa); }
  const assinatura = pedidos.map(p => p.de).join(',');
  if (assinatura !== assinaturaPedidos) {
    assinaturaPedidos = assinatura;
    caixa.replaceChildren(...pedidos.map(p => {
      const linha = document.createElement('div'); linha.className = 'pedido-encontro'; linha.dataset.de = p.de;
      const texto = document.createElement('span'), sim = document.createElement('button'), nao = document.createElement('button');
      sim.type = nao.type = 'button'; sim.textContent = 'Aceitar'; nao.textContent = 'Recusar'; sim.className = 'aceitar';
      sim.onclick = () => action({ type: 'responderEncontro', de: p.de, aceitar: true });
      nao.onclick = () => action({ type: 'responderEncontro', de: p.de, aceitar: false });
      linha.append(texto, sim, nao); return linha;
    }));
  }
  for (const p of pedidos) { const t = caixa.querySelector('[data-de="' + CSS.escape(p.de) + '"] span'); if (t) t.textContent = p.nome + ' quer se encontrar com você (' + p.restante + ' s)'; }
  caixa.classList.toggle('hidden', !pedidos.length);
}
function pushChat(msg) {
  chatMsgs.push(msg); if (chatMsgs.length > 300) chatMsgs.shift();
  const linhas = document.getElementById('chatLinhas');
  if (linhas && msg.canal === canalChat) {
    linhas.append(linhaChat(msg));
    while (linhas.children.length > 60) linhas.firstChild.remove();
    linhas.scrollTop = linhas.scrollHeight;
  }
}
function renderChat() {
  const linhas = document.getElementById('chatLinhas'); if (linhas) { linhas.replaceChildren(...chatMsgs.filter(m => m.canal === canalChat).map(linhaChat)); linhas.scrollTop = linhas.scrollHeight; }
  const intro = document.getElementById('chatIntro'); if (intro) intro.textContent = canalDe(canalChat)?.intro || '';
  const input = document.getElementById('chatInput');
  if (input) { const sis = canalChat === 'sistema'; input.disabled = sis; input.placeholder = sis ? 'Sistema — somente leitura' : (canalDe(canalChat)?.nome || '') + ' — Enter para conversar…'; }
}
function renderAbas() {
  const nav = document.getElementById('chatAbas'); if (!nav) return;
  nav.replaceChildren();
  for (const c of canaisAbertos) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'chat-aba' + (c === canalChat ? ' ativa' : ''); b.dataset.canal = c;
    const nome = document.createElement('span'); nome.textContent = canalDe(c).nome; b.title = nome.textContent; b.append(nome);
    b.classList.toggle('chat-nao-lida', privadasNaoLidas.has(c));
    if (privadasNaoLidas.has(c)) b.setAttribute('aria-label', nome.textContent + ', mensagem nova');
    if (canaisAbertos.length > 1) { const x = document.createElement('i'); x.className = 'chat-aba-x'; x.textContent = '×'; x.title = 'Fechar aba'; b.append(x); }
    b.onclick = e => {
      if (e.target.classList.contains('chat-aba-x')) { canaisAbertos = canaisAbertos.filter(k => k !== c); if (canalChat === c) canalChat = canaisAbertos[0]; salvarAbas(); renderAbas(); renderChat(); return; }
      canalChat = c; privadasNaoLidas.delete(c); renderAbas(); renderChat();
    };
    nav.append(b);
  }
  const mais = document.createElement('button'); mais.type = 'button'; mais.className = 'chat-mais'; mais.textContent = '+'; mais.title = 'Adicionar canal';
  mais.onclick = () => alternarMenuCanais();
  nav.append(mais);
}
function alternarMenuCanais() {
  const menu = document.getElementById('chatMenu'); if (!menu) return;
  if (!menu.classList.contains('hidden')) { menu.classList.add('hidden'); return; }
  const faltam = Object.keys(CANAIS).filter(c => !canaisAbertos.includes(c));
  menu.replaceChildren(...faltam.length
    ? faltam.map(c => { const b = document.createElement('button'); b.type = 'button'; b.textContent = CANAIS[c].nome; b.onclick = () => { canaisAbertos.push(c); canalChat = c; salvarAbas(); menu.classList.add('hidden'); renderAbas(); renderChat(); }; return b; })
    : [Object.assign(document.createElement('span'), { className: 'chat-menu-vazio', textContent: 'Todos os canais já estão abertos.' })]);
  const form = document.createElement('form'), input = document.createElement('input'), abrir = document.createElement('button');
  form.className = 'chat-menu-privado';
  input.type = 'text'; input.maxLength = 18; input.required = true; input.placeholder = 'Nome do personagem';
  input.setAttribute('aria-label', 'Destinatário da mensagem privada');
  abrir.type = 'submit'; abrir.textContent = 'Abrir conversa privada';
  form.append(input, abrir);
  form.onsubmit = e => { e.preventDefault(); abrirChatPrivado(input.value); };
  menu.append(form);
  menu.classList.remove('hidden');
}

function canalPrivado(nome) {
  const id = 'privado:' + nome.toLocaleLowerCase('pt-BR');
  conversasPrivadas.set(id, { nome, intro:'Conversa privada com ' + nome });
  if (!canaisAbertos.includes(id)) canaisAbertos.push(id);
  return id;
}

function abrirChatPrivado(nome) {
  nome = nome.normalize('NFKC').trim();
  if (!nome) return;
  canalChat = canalPrivado(nome);
  privadasNaoLidas.delete(canalChat);
  $('chatMenu').classList.add('hidden');
  renderAbas();
  renderChat();
  $('chatInput').focus();
}

export function mensagemChatPrivada(evento, meuId) {
  const recebida = evento.destinatarioId === meuId;
  const canal = canalPrivado(recebida ? evento.nome : evento.destinatario);
  pushChat({ canal, nome:evento.nome, texto:evento.texto });
  if (recebida) {
    if (canal !== canalChat) privadasNaoLidas.add(canal);
    const aviso = $('avisoChatPrivado');
    aviso.textContent = evento.nome + ': ' + evento.texto;
    aviso.hidden = false;
    clearTimeout(avisoPrivadoTimer);
    avisoPrivadoTimer = setTimeout(() => { aviso.hidden = true; aviso.textContent = ''; }, 6500);
  }
  renderAbas();
}

export function limparChatPrivado() {
  for (let i = chatMsgs.length - 1; i >= 0; i--) {
    if (conversasPrivadas.has(chatMsgs[i].canal)) chatMsgs.splice(i, 1);
  }
  canaisAbertos = canaisAbertos.filter(c => Object.hasOwn(CANAIS, c));
  if (!canaisAbertos.length) canaisAbertos.push('global');
  if (!canaisAbertos.includes(canalChat)) canalChat = canaisAbertos[0];
  $('chatInput').value = '';
  conversasPrivadas.clear();
  privadasNaoLidas.clear();
  clearTimeout(avisoPrivadoTimer);
  const aviso = $('avisoChatPrivado');
  aviso.hidden = true;
  aviso.textContent = '';
  $('chatMenu').classList.add('hidden');
  renderAbas();
  renderChat();
}

export function notify(text) {
  if(document.documentElement.dataset.avisos==='false'){pushChat({canal:'sistema',texto:text});return;}
  if ($('shopDialog').open) $('shopNotice').textContent = text;
  const element = document.createElement('div'); element.className = 'toast'; element.textContent = text;
  $('notifications').append(element); setTimeout(() => element.remove(), 4200);
  while ($('notifications').children.length > 3) $('notifications').firstChild.remove();
  pushChat({ canal: 'sistema', texto: text }); // avisos vão para o canal Sistema (e continuam como toast)
}

// Linha só na aba Sistema do chat, sem o aviso flutuante (ex.: XP de cada abate, que seria um aviso por monstro).
export function mensagemSistema(texto) { pushChat({ canal: 'sistema', texto }); }

// Mensagem de um jogador num canal do chat. Mostra "Nome: texto" com destaque no nome.
export function mensagemChat(nome, texto, canal = 'local') {
  pushChat({ canal: CANAIS[canal] ? canal : 'local', nome, texto });
}

// Escala da HUD: tudo é medido em múltiplos de --e (1 = janela de 1600×950). Acompanha o tamanho da
// janela e a resolução; o teto e o piso evitam HUD gigante num 4K e ilegível numa janela pequena.
function ajustarEscala() {
  const e = Math.max(0.6, Math.min(2.2, innerWidth / 1600, innerHeight / 950));
  document.documentElement.style.setProperty('--e', (e*(Number(document.documentElement.style.getPropertyValue?.('--hud-escala'))||1)).toFixed(3));
}
ajustarEscala(); addEventListener('resize', ajustarEscala);

export function atualizarHud(snapshot, playerId) {
  const s = snapshot?.self, p = snapshot?.players.find(v => v.id === playerId); if (!s || !p) return;
  renderPedidosEncontro(s.pedidosEncontro);
  atualizarHuntAnalyzer(s.huntAnalyzer,playerId,s);
  bestiarioHud?.atualizar();
  forjaHud?.atualizar(s);
  proficienciaHud?.atualizar(s);
  trocaHud?.atualizar(s);
  restauracaoHud?.atualizar(s);
  atualizarSalaTreinoHud?.(s.salaTreino);
  atualizarDueloHud?.(s, snapshot);
  const retrato = document.getElementById('playerPortrait');
  if (retrato) atualizarRetratoVocacao(retrato, s.vocacao);
  $('playerName').textContent = p.name; $('levelBadge').textContent = 'Nv. ' + s.level;
  $('hpBar').style.width = Math.max(0, 100 * s.hp / s.stats.hp) + '%';
  $('kiBar').style.width = Math.max(0, 100 * s.ki / s.stats.ki) + '%';
  $('hpText').textContent = 'HP ' + integer(s.hp) + ' / ' + integer(s.stats.hp);
  $('kiText').textContent = 'KI ' + integer(s.ki) + ' / ' + integer(s.stats.ki);
  const xpPct = Math.min(100, s.xp / Math.max(1, s.xpNext) * 100);
  $('xpLabel').textContent = 'Nível ' + s.level; $('xpNumbers').textContent = integer(s.xp) + ' / ' + integer(s.xpNext) + ' XP';
  $('xpBar').style.width = xpPct + '%';
  $('hudXpBar').style.width = xpPct + '%'; $('hudXpText').textContent = 'EXP ' + Math.round(xpPct) + '%';
  $('formLabel').textContent = !s.forma || s.forma === 'base' ? 'FORMA BASE' : nomeDaForma(s.forma).toUpperCase();
  const proximosDesbloqueios = tecnicasDoPerfil(s.vocacao).filter(t=>!t.planejada)
    .map(tecnica => [tecnica.nome, nivelDaTecnica(tecnica, s.vocacao)]);
  if (s.vocacao === 'goku') proximosDesbloqueios.push(['Imagem Residual', CONFIG.skills.dash]);
  const pendentes = proximosDesbloqueios.filter(([, nivel]) => nivel > s.level).sort((a, b) => a[1] - b[1]);
  const primeiroDesbloqueio = pendentes[0], desbloqueiosNoNivel = primeiroDesbloqueio
    ? pendentes.filter(([, nivel]) => nivel === primeiroDesbloqueio[1]).map(([nome]) => nome) : [];
  $('nextUnlock').textContent = s.level >= CONFIG.progression.nivelMaximo ? 'Nível máximo alcançado.' : primeiroDesbloqueio
    ? `Próximo desbloqueio: ${desbloqueiosNoNivel.join(' e ')} · NV. ${primeiroDesbloqueio[1]}` : 'Todas as habilidades principais desbloqueadas.';
  const stats = [['Vida', integer(s.stats.hp)], ['Ki', integer(s.stats.ki)], ['Ataque', s.stats.attack.toFixed(1)], ['Defesa', s.stats.defense.toFixed(1)], ['Ki do equipamento', (s.stats.kiEquipamento ?? 0).toLocaleString('pt-BR', {maximumFractionDigits:2}) + ' / s'],
    ...(s.stats.hpEquipamento ? [['Vida do equipamento', s.stats.hpEquipamento.toLocaleString('pt-BR', {maximumFractionDigits:2}) + ' / s']] : []),
    ...(s.stats.defesaPercentual ? [['Defesa do personagem (equip.)', '+' + (s.stats.defesaPercentual * 100).toLocaleString('pt-BR', {maximumFractionDigits:2}) + '%']] : []),
    ...(s.stats.vidaPercentual ? [['Vida do personagem (equip.)', '+' + (s.stats.vidaPercentual * 100).toLocaleString('pt-BR', {maximumFractionDigits:2}) + '%']] : []),
    ...(s.stats.reducaoRecarga ? [['Recarga das técnicas', '−' + (s.stats.reducaoRecarga * 100).toLocaleString('pt-BR', {maximumFractionDigits:2}) + '%']] : []), ...[['danoKi', 'Dano das técnicas de Ki'], ['danoChefes', 'Dano contra chefes'], ['curaVida', 'Técnica Cura de Vida']].filter(([k]) => s.stats[k]).map(([k, nome]) => [nome + ' (equip.)', '+' + (s.stats[k] * 100).toLocaleString('pt-BR', {maximumFractionDigits:2}) + '%']), ['Cura / comida', s.stats.healing.toFixed(2) + '×'], ['Mochila', s.stats.capacity.toFixed(1) + ' kg'], ['Sorte para Cristal Azul', Math.round(s.stats.lootChance * 100) + '%'], ['Movimento', Math.round(s.stats.mobility)]];
  $('stats').replaceChildren(...stats.map(pair => { const div = document.createElement('div'); div.className = 'stat'; const label = document.createElement('span'), value = document.createElement('b'); label.textContent = pair[0]; value.textContent = pair[1]; div.append(label, value); return div; }));
  for (const key of ['autoAttack', 'autoSkills', 'autoFenda', 'autoFood', 'autoPocaoXp', 'autoExtensor', 'autoVenda', 'autoKi', 'autoEnergyPotion', 'autoSeed']) $(key).checked = s[key];
  $('autoHeal').checked = s.autoHeal;
  const curaExtra = REGENERACAO_NAMEKUSEIJIN;
  $('autoHealExtraOpcao').hidden = !tecnicaDaVocacao('skill:'+curaExtra.id,s.vocacao);
  $('autoHealExtra').value = s.autoHealExtra ? curaExtra.id : '';
  $('autoHealExtraConfig').hidden = !s.autoHealExtra;
  if (s.autoHealExtra) $('autoHealExtraNota').textContent = s.level<curaExtra.nivel ? 'Disponível a partir do nível '+curaExtra.nivel+'.'
    : 'Usada primeiro quando as duas curas atingem o limite de HP.';
  atualizarComboAutoHunt?.(s, snapshot.selfId);
  atualizarConsumiveisAutoHunt?.(s);
  for (const key of ['healThreshold', 'healExtraThreshold', 'kiThreshold', 'energyPotionThreshold', 'seedThreshold']) {
    if (document.activeElement !== $(key)) $(key).value = s[key];
  }
  $('autoHuntSummary').textContent = s.autoHunt ? 'ON' : 'OFF';
  $('autoHuntButton').classList.toggle('ligado', s.autoHunt);
  atualizarPainelCriadores?.(snapshot.permissoes, snapshot.observacao);
  godmodeHud?.atualizar(s);
  const hunt = areaPorId(s.area);
  $('quickHunt').disabled = !s.autoHunt && (!hunt || hunt.segura);
  $('autoHuntLocation').textContent = !hunt || hunt.segura ? 'Entre em uma hunt para iniciar.' : (s.autoHunt ? 'Caçando em ' : 'Local: ') + hunt.name;
  $('autoKiInfo').textContent = `${s.inventory.ki} poções · ${!s.inventory.ki ? 'sem estoque' : s.kiRemaining > 0 ? 'recarga ' + s.kiRemaining.toFixed(1) + 's' : 'pronto para usar'}`;
  const estoqueEnergia = s.inventory['pocao-energia'] ?? 0;
  $('autoEnergyPotionInfo').textContent = `Estoque: ${estoqueEnergia} · ${!estoqueEnergia ? 'sem estoque' : s.kiRemaining > 0 ? 'recarga ' + s.kiRemaining.toFixed(1) + 's' : 'pronta para usar'}`;
  $('autoSeedInfo').textContent = `${s.inventory['seed' + s.seedSelected]} sementes de ${s.seedSelected}% · ${!s.inventory['seed' + s.seedSelected] ? 'sem estoque' : s.seedRemaining > 0 ? 'recarga ' + s.seedRemaining.toFixed(1) + 's' : 'pronto para usar'}`;
  $('huntButton').classList.toggle('running', s.autoHunt);
  $('huntButton').textContent = s.autoHunt ? 'Pausar caça automática  ■' : 'Iniciar caça automática  ↗';
  $('foodCount').textContent = s.inventory.food;
  $('zeni').textContent = integer(s.zeni) + ' Z'; $('materials').textContent = (s.inventory['cristal-azul'] ?? 0) + ' cristais azuis';
  $('bagLabel').textContent = formatoPeso.format(s.weight) + ' / ' + formatoPeso.format(s.stats.capacity) + ' kg';
  $('hudZeni').textContent = integer(s.zeni);
  atualizarMochila(s);abasHud?.atualizar(snapshot);
  if (document.activeElement !== $('seedSelect')) $('seedSelect').value = String(s.seedSelected);
  for (const option of $('seedSelect').options) option.textContent = option.value + '% · ' + (s.inventory['seed' + option.value] || 0);
  atualizarBarraTecnicas(s);
  $('seedStatus').textContent = s.seedRemaining > 0 ? 'Todas as sementes em recarga · ' + Math.ceil(s.seedRemaining) + 's' : 'Cura instantânea · recarga compartilhada de 20s';
  $('seedStatus').classList.toggle('waiting', s.seedRemaining > 0);
  $('kiPotionText').textContent = s.kiRemaining > 0 ? 'Recarga: ' + Math.ceil(s.kiRemaining) + 's' : 'Recupera ' + RECUPERACAO_POCAO.ki + ' Ki · Q';
  // Buff da comida acima da barra de skills: aparece ao comer e conta o tempo restante.
  const comidaAtiva = s.foodRemaining > 0;
  $('buffComida').classList.toggle('hidden', !comidaAtiva);
  if (comidaAtiva) {
    const buff = $('buffComida'), id = s.foodId ?? 'food';
    if (buff.dataset.item !== id) {
      const alimento = NOVOS_ITENS[id];
      buff.dataset.item = id;
      buff.querySelector('img').src = alimento?.icone ?? '/assets/hud/comida/presunto.png';
      buff.querySelector('span').textContent = alimento?.nome ?? 'Presunto';
    }
    $('buffComidaTempo').textContent = clock(s.foodRemaining);
  }
  $('huntStatus').textContent = s.autoHunt ? 'CAÇA AUTOMÁTICA ATIVA' : 'Exploração manual';
  for (const [botao, ligado] of [[$('quickHunt'), s.autoHunt], ...[...document.querySelectorAll('[data-toggle]')].map(b => [b, s[b.dataset.toggle]])]) {
    botao.classList.toggle('ligado', Boolean(ligado)); const estado = botao.querySelector('b'); if (estado) estado.textContent = ligado ? 'ON' : 'OFF';
  }
  // Região = a área fechada onde o jogador está (ou o planeta, na Terra).
  const z = areaPorId(s.area), seguro = Boolean(z?.segura || s.naZonaSegura);
  // Janela do portal aberta num lugar que o jogador já deixou (morreu ou voltou da Sala do Selo): fecha.
  if (lugarDoPortal && lugarDoPortal !== snapshot.planet + '|' + (s.area ?? '') && $('portalDialog').open) $('portalDialog').close();
  $('safeZoneAviso').classList.toggle('visivel', Boolean(s.naZonaSegura));
  $('safeZoneTexto').textContent = z ? 'Você está protegido · Saia para caçar' : 'Você está protegido no Depot';
  $('safeZoneAviso').setAttribute('aria-hidden', String(!s.naZonaSegura));
  // Mede a mensagem para manter o alvo logo abaixo em qualquer escala da HUD.
  $('targetHud').style.setProperty('--altura-safe-zone', ($('safeZoneAviso').offsetHeight + 12) + 'px');
  depositoHud?.posto(s.postoDepot ?? null);
  $('regionName').textContent = snapshot.planet === 'terra' && !s.area && noDepot(p.x, p.y) ? 'Depot' : z?.name || PLANETS[snapshot.planet]?.name || 'Terra';
  const invasao = s.invasaoFenda, relogioFenda = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  $('regionType').textContent = invasao ? (invasao.guardiao ? 'GUARDIÃO DA FENDA · ' : invasao.influenciado ? 'INVASÃO INFLUENCIADA · ' : 'INVASÃO DA FENDA · ') + relogioFenda(invasao.restante) + ' · ' + invasao.vivos + (invasao.vivos === 1 ? ' INVASOR' : ' INVASORES') : s.fenda ? 'FENDA DIMENSIONAL ABERTA' : z?.pvp ? 'ÁREA PVP' : seguro ? 'ÁREA SEGURA' : s.seguroRemaining > 0 ? 'CHEGADA PROTEGIDA' : !z ? 'CIDADE' : z.nivel ? 'HUNT · NÍVEL ' + z.nivel[0] + '–' + z.nivel[1] : 'ÁREA DE COMBATE';   // Sala do Selo e Sala de Treino não têm faixa
  for (const [classe, ligado] of [['pvp', Boolean(z?.pvp)], ['seguro', !z?.pvp && seguro]]) document.querySelector('.hud-mapa')?.classList.toggle(classe, ligado);
  $('onlineText').textContent = snapshot.players.length + (snapshot.players.length === 1 ? ' jogador conectado' : ' jogadores conectados');
  $('coordsText').textContent = 'X: ' + Math.round(p.x) + '   Y: ' + Math.round(p.y);
  $('missionKills').textContent = Math.min(10, s.kills || 0);
  $('missionMaterials').textContent = (s.inventory['cristal-azul'] || 0);
  $('missionLevel').textContent = s.level;
  const target = snapshot.mobs.find(m => m.id === s.targetId) || snapshot.players.find(v => v.id === s.targetId);
  $('targetHud').classList.toggle('hidden', !target || target.hp <= 0);
  if (target) { $('targetName').textContent = target.name + (target.level ? ' • Nv. ' + target.level : ''); $('targetBar').style.width = 100 * target.hp / target.maxHp + '%'; $('targetHp').textContent = integer(target.hp) + ' / ' + integer(target.maxHp); }
  atualizarDetalhes(s);
  novidadesHud?.atualizar(s);
  const avisoVendas = avisarVendasAoEntrar(s); if (avisoVendas) notify(avisoVendas);
  lojaHud?.atualizar();
  $('respawn').classList.toggle('hidden', s.hp > 0 || Boolean(s.duelo));   // no duelo, o resultado é do painel dele
  const perda = s.penalidadeMorte;
  const textoPerda = perda ? '−' + integer(perda.xp) + ' XP' + (perda.nivelAnterior > s.level ? ' · Nv. ' + perda.nivelAnterior + ' → ' + s.level : '') : '';
  $('respawnPenalty').textContent = textoPerda;
  $('respawnPenalty').hidden = !textoPerda;
  $('respawnText').textContent = 'Voltando ao começo da área em ' + Math.ceil(s.respawnRemaining) + 's';
}

// Cor de cada destino: a da área (config.mjs: verde, laranja e vermelho para as hunts de Namekusei, azul
// para a Vila); azul para a Terra e as saídas (portal com vários destinos).
export const COR_DESTINO = { ...Object.fromEntries(ZONES.map(z => [z.id, z.cor])), [SALA_TREINO.id]:SALA_TREINO.cor, terra: '#5fb6ff', saida: '#5fd8ff' };
const imagemDoDestino = id => PLANETS[lugar(id).planet].imagem;

// Janela do portal: um cartão por destino. Encostar no portal abre (client/game.mjs); escolher viaja.
// O servidor confere se o jogador está mesmo no portal e se o destino é dele.
let lugarDoPortal = null;
export function abrirPortal(portal) {
  lugarDoPortal = portal.planet + '|' + (portal.area ?? '');
  const nivel = ctx?.snapshot()?.self?.level || 1;
  const interplanetario = portal.destinos.some(id => lugar(id).planet !== portal.planet);
  const treino = portal.destinos.includes(SALA_TREINO.id), voltaTreino = portal.planet === SALA_TREINO.planet;
  // Sala do Selo (Jarra Selada) e Sala Infernal (Passagem Infernal): sair é desistir da luta.
  const voltaInfernal = voltaTreino && areaDaSalaInfernal(portal.area);
  const voltaSelo = voltaTreino && areaDaSalaSelo(portal.area);
  $('portalTitulo').textContent = voltaInfernal ? 'DESISTIR — SALA INFERNAL' : voltaSelo ? 'DESISTIR — SALA DO SELO' : treino ? 'PORTAL — SALA DE TREINO' : voltaTreino ? 'SAÍDA — SALA DE TREINO' : interplanetario ? 'PORTAL — ESCOLHA O PLANETA' : portal.destinos.length > 1 ? 'SAÍDA — ESCOLHA O DESTINO' : 'PORTAL';
  $('portalDestinos').replaceChildren(...portal.destinos.map(id => {
    const d = lugar(id), botao = document.createElement('button');
    botao.type = 'button'; botao.className = 'world-card';
    const orbe = document.createElement('span'); orbe.className = 'world-orb';
    orbe.style.backgroundImage = 'url(' + imagemDoDestino(id) + ')'; orbe.style.borderColor = COR_DESTINO[id];
    const nome = document.createElement('strong'); nome.textContent = treino || voltaTreino || d.planet === ctx?.snapshot()?.planet || d.planet === 'terra' ? d.name : PLANETS[d.planet].name + ' — ' + d.name;
    const info = document.createElement('small');
    info.textContent = voltaInfernal ? 'O Super C17 foge e a passagem se perde' : voltaSelo ? 'O Rei Piccolo BOSS foge e a jarra se perde' : treino ? 'Prática individual · sem recompensas' : d.nivel ? 'Nível ' + d.nivel[0] + '–' + d.nivel[1] + (nivel < d.nivel[0] ? ' · mais dano recebido' : '') : 'Área segura';
    if ((d.nivel && nivel < d.nivel[0]) || voltaSelo) info.classList.add('perigo');
    botao.append(orbe, nome, info);
    botao.onclick = () => { $('portalDialog').close(); action({ type: 'portal', destino: id }); };
    return botao;
  }));
  $('portalDialog').showModal();
}

// Mapa (menu do topo): só consulta, não teleporta (decisão do Pedro, 03/11). Mostra o planeta onde o
// jogador está (na Terra, o primeiro planeta de hunt) com as áreas, os portais e onde ele está;
// viajar é sempre pelos portais.
function abrirMapa() {
  if($('mapaDialog').open){$('mapaDialog').close();return;}
  const snapshot = ctx?.snapshot(), aqui = snapshot?.self?.area, tela = $('mapaTela');
  const mundo = PLANETS[snapshot?.planet]?.hunts ? PLANETS[snapshot.planet] : PLANETS['terra-hunts'], zonas = zonasDe(mundo.id);
  const mapaTerra = mundo.id === 'terra-hunts', regioes = $('mapaRegioes'), lista = $('mapaLista');
  const portais = PORTAIS.filter(o => o.planet === mundo.id);
  const eu = snapshot?.planet === mundo.id ? snapshot.players.find(v => v.id === snapshot.selfId) : null;
  $('mapaTitulo').textContent = 'MAPA — ' + mundo.name.toUpperCase();
  $('mapaOnde').textContent = 'Você está em: ' + (areaPorId(aqui)?.name ? PLANETS[areaPorId(aqui).planet].name + ' — ' + areaPorId(aqui).name : 'Terra (lobby)');
  regioes.hidden = !mapaTerra;
  tela.hidden = lista.hidden = mapaTerra;
  $('mapaLegendaTerra').hidden = !mapaTerra;
  $('mapaDialog').show();
  if (mapaTerra) {
    desenharMapaTerra(regioes, mundo, zonas, portais, aqui, eu, COR_DESTINO);
    return;
  }
  lista.replaceChildren(...zonas.map(z => {
    const item = document.createElement('li'); item.style.setProperty('--cor', COR_DESTINO[z.id]);
    item.classList.toggle('aqui', z.id === aqui);
    item.textContent = z.name + (z.nivel ? ' · nível ' + z.nivel[0] + '–' + z.nivel[1] : ' · área segura') + (z.id === aqui ? ' · você está aqui' : '');
    return item;
  }));
  const c = tela.getContext?.('2d'); if (!c) return;
  const kx = tela.width / mundo.w, ky = tela.height / mundo.h, solo = new Image();
  const desenhar = () => {
    c.fillStyle = '#0b2a2a'; c.fillRect(0, 0, tela.width, tela.height);
    if (solo.naturalWidth) c.drawImage(solo, 0, 0, tela.width, tela.height);
    c.fillStyle = '#04080c99'; c.fillRect(0, 0, tela.width, tela.height);
    // Cada área pelo nome, na cor dela, sobre a ilha (sem moldura: o próprio mapa mostra onde ela acaba).
    for (const z of zonas) {
      const x = (z.x + z.w / 2) * kx, y = (z.chegada.y - z.h * 0.18) * ky;
      c.font = (z.id === aqui ? 'bold 15px' : 'bold 13px') + ' system-ui, sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round';
      c.lineWidth = 4; c.strokeStyle = '#000d'; c.strokeText(z.name, x, y); c.fillStyle = COR_DESTINO[z.id]; c.fillText(z.name, x, y);
    }
    const marcarPortal = (o, x, y, r = 4) => {
      c.fillStyle = o.destinos.length === 1 ? COR_DESTINO[o.destinos[0]] : COR_DESTINO.saida;
      c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill(); c.strokeStyle='#fff'; c.lineWidth=1.5; c.stroke();
    };
    for (const o of portais) marcarPortal(o,o.x*kx,o.y*ky);
    if (eu) { c.fillStyle = '#ff2bd6'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(eu.x * kx, eu.y * ky, 6, 0, Math.PI * 2); c.fill(); c.stroke(); }
  };
  solo.onload = desenhar; solo.src = mundo.soloUrl; desenhar();
}

// Mochila: consumíveis usam no clique e equipamentos ocupam o espaço correspondente à peça.
const ITENS_MOCHILA = [
  ...['food', 'ki'].map(key => ({ ...ITENS_NEGOCIAVEIS[key], key, usar: acaoConsumivel(key) })),
  ...CONFIG.seedPotencies.map(n => {
    const key = 'seed' + n;
    return { ...ITENS_NEGOCIAVEIS[key], key, marca: n + '%', usar: acaoConsumivel(key) };
  }),
  // Forja: a peça com tier mostra o selo "T2" no canto, como a % das sementes.
  ...Object.values({ ...NOVOS_ITENS, ...ITENS_PREMIUM }).map(item => ({ ...item, key: item.id, ...(item.tier && { marca: 'T' + item.tier }), usar: acaoConsumivel(item.id) }))
];
// Espaços de equipamento: caixa de cada um na imagem do modelo (px de 853×1280), dentro da área (x, y, l, a).
const AREA_EQUIP = [180, 140, 493, 445], SILHUETA = [318, 225, 534, 582];
const SLOTS_EQUIP = [['mochila', 'Mochila', 212, 189, 306, 276], ['cabeca', 'Capacete / bandana', 377, 152, 476, 231], ['colar', 'Colar / brincos', 547, 189, 641, 276],
  ['arma', 'Arma', 212, 301, 306, 387], ['peito', 'Roupa', 379, 305, 475, 387], ['braco', 'Luvas / braçadeiras', 547, 301, 641, 387],
  ['anel', 'Anel', 212, 411, 306, 497], ['calca', 'Calça', 379, 407, 475, 489], ['cinto', 'Faixa', 547, 411, 641, 497], ['botas', 'Botas', 379, 499, 475, 573]];
let abaMochila = 'tudo', mochilaDesenhada = '', arrastandoConsumivel=false, evitarCliqueConsumivel=0, arrastandoSlot=false;
// Item da mochila por chave (para desenhar cada espaço a partir do layout de slots s.slots).
const META_ITEM = Object.fromEntries(ITENS_MOCHILA.map(i => [i.key, i]));
const naArea = (el, x0, y0, x1, y1) => {
  const [ax, ay, al, aa] = AREA_EQUIP;
  Object.assign(el.style, { left: (x0 - ax) / al * 100 + '%', top: (y0 - ay) / aa * 100 + '%', width: (x1 - x0) / al * 100 + '%', height: (y1 - y0) / aa * 100 + '%' });
};
function montarMochila() {
  const equip = $('mochilaEquip'); naArea(equip.querySelector('.mochila-silhueta') || VAZIO, ...SILHUETA);
  for (const [id, nome, ...caixa] of SLOTS_EQUIP) {
    const slot = document.createElement('button'); slot.type = 'button'; slot.className = 'slot slot-equip'; slot.title = nome + ' (vazio)';
    const img = document.createElement('img'); img.src = '/assets/hud/mochila/' + id + '.png'; img.alt = '';
    slot.dataset.equipSlot = id;
    slot.dataset.equipNome = nome;
    img.draggable = false;
    slot.ondragstart = e => {
      if (!slot.dataset.equipItem || id === 'mochila') { e.preventDefault(); return; }
      arrastandoSlot = true;
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('application/x-dbi-vestido', id);
      e.dataTransfer.setData('application/x-dbi-item', slot.dataset.equipItem);
      e.dataTransfer.setData('application/x-dbi-peca-' + slot.dataset.equipItem, '1');
    };
    slot.ondragend = finalizarArrastoMochila;
    const tipo = 'application/x-dbi-equip-' + id;
    slot.ondragover = e => {
      if (!e.dataTransfer.types.includes(tipo)) return;
      e.preventDefault(); e.dataTransfer.dropEffect = 'move'; slot.classList.add('slot-destino');
    };
    slot.ondragleave = () => slot.classList.remove('slot-destino');
    slot.ondrop = e => {
      const item = e.dataTransfer.getData(tipo);
      if (!item) return;
      e.preventDefault();
      action({ type: 'equiparItem', item, slot: id, de: Number(e.dataTransfer.getData('application/x-dbi-slot')) });
      finalizarArrastoMochila();
    };
    slot.append(img); naArea(slot, ...caixa); equip.append(slot);
  }
  $('mochilaDialog').addEventListener('close', fecharMenuItem);
  for (const aba of document.querySelectorAll('[data-aba]')) aba.onclick = () => {
    abaMochila = aba.dataset.aba; mochilaDesenhada = '';
    for (const a of document.querySelectorAll('[data-aba]')) a.classList.toggle('ativa', a === aba);
    atualizarMochila(ctx?.snapshot()?.self);
  };
}
const formatoPeso = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
function atualizarMochila(s) {
  if (!s || !$('mochilaDialog').open || arrastandoConsumivel || arrastandoSlot) return;
  const pesoCheio = s.weight >= s.stats.capacity - 0.01;
  $('mochilaPeso').textContent = formatoPeso.format(s.weight) + ' / ' + formatoPeso.format(s.stats.capacity) + ' kg';
  $('mochilaPesoBarra').style.width = Math.min(100, 100 * s.weight / Math.max(1, s.stats.capacity)) + '%';
  $('mochilaPesoBarra').parentElement?.classList.toggle('cheia', pesoCheio);
  $('mochilaZeni').textContent = integer(s.zeni);
  for (const slot of $('mochilaEquip').querySelectorAll('[data-equip-slot]')) {
    // O encaixe de mochila mostra o extensor ATIVO (consumível desde 20/12/2026): só exibe, não se arrasta.
    const id = slot.dataset.equipSlot, item = ITENS_NEGOCIAVEIS[id === 'mochila' ? s.extensorAtivo?.id : s.equipamentos?.[id]];
    if (id === 'mochila') {
      const restante = Math.ceil(s.extensorAtivo?.segundos || 0);
      const contador = slot.querySelector('.extensor-contador');
      if (restante) {
        const etiqueta = contador ?? document.createElement('span');
        etiqueta.className = 'extensor-contador';
        const texto = [Math.floor(restante / 3600), Math.floor(restante / 60) % 60, restante % 60]
          .map(n => String(n).padStart(2, '0')).join(':');
        if (etiqueta.textContent !== texto) etiqueta.textContent = texto;
        if (!contador) slot.append(etiqueta);
      } else contador?.remove();
    }
    const chave = item?.id ?? '';
    if (slot.dataset.equipItem === chave) continue;
    slot.dataset.equipItem = chave;
    aplicarRaridadeItem(slot, chave);
    const imagem = document.createElement('img');
    imagem.src = item?.icone ?? '/assets/hud/mochila/' + id + '.png';
    imagem.alt = '';
    imagem.draggable = false;
    slot.querySelector('img, canvas').replaceWith(imagem);
    slot.querySelector('.tier-selo')?.remove();
    if (item?.tier) { const selo = document.createElement('small'); selo.className = 'tier-selo'; selo.textContent = 'T' + item.tier; slot.append(selo); }
    slot.draggable = Boolean(item) && id !== 'mochila';
    if (item) slot.removeAttribute('title');
    else slot.title = id === 'mochila' ? 'Extensor de mochila (nenhum ativo · use pela mochila)' : slot.dataset.equipNome + ' (vazio)';
    slot.setAttribute('aria-label', item ? item.nome + (id === 'mochila' ? ' · ativo' : ' · arraste para a mochila') : slot.title);
  }
  // A grade desenha os ESPAÇOS por índice (s.slots): cada item fica onde o jogador o deixou. A aba só mostra
  // os espaços do tipo filtrado; os demais ocupados ficam ocultos (não recebem arrasto, para não esconder item).
  const slots = Array.isArray(s.slots) ? s.slots : [];
  const visivel = d => d && (abaMochila === 'tudo' || abaMochila === META_ITEM[d.item]?.tipo);
  const espacos = slotsDaMochila(s);
  const assinatura = abaMochila + '|' + Array.from({ length: espacos }, (_, n) => {
    const d = slots[n]; return d ? d.item + ':' + d.qty : '';
  }).join(',');
  if (assinatura !== mochilaDesenhada) {
    mochilaDesenhada = assinatura;
    const grade = $('mochilaGrade'), rolagem = grade.scrollTop;
    grade.classList.toggle('mochila-grade-rolagem', espacos > CONFIG.mochilaSlots);
    grade.replaceChildren(...Array.from({ length: espacos }, (_, n) => {
      const dado = slots[n] || null, item = dado && META_ITEM[dado.item], mostra = visivel(dado) && item;
      const slot = document.createElement('button'); slot.type = 'button'; slot.className = 'slot'; slot.dataset.slot = n;
      // Espaço vazio: alvo de arrasto (receber um item), sem clique. Espaço ocupado por item de outra aba: inerte.
      if (!mostra) { if (dado) slot.classList.add('slot-oculto'); else { slot.classList.add('slot-vazio'); ligarDropSlot(slot, n); } return slot; }
      const qtd = dado.qty;
      slot.dataset.item = item.key; slot.draggable = true; aplicarRaridadeItem(slot, item.key);
      slot.addEventListener('dragstart', e => {
        arrastandoSlot = true; evitarCliqueConsumivel = performance.now() + 300;
        e.dataTransfer.effectAllowed = item.usar ? 'copyMove' : 'move';
        e.dataTransfer.setData('application/x-dbi-slot', String(n));
        e.dataTransfer.setData('application/x-dbi-item', item.key);
        if (item.usar) { e.dataTransfer.setData('application/x-dbi-consumivel', item.key); e.dataTransfer.setData('text/plain', item.key); }
        if (item.slot) e.dataTransfer.setData('application/x-dbi-equip-' + item.slot, item.id);
        if (item.usar) arrastandoConsumivel = true;   // habilita soltar na hotkey 7/8
      });
      slot.addEventListener('dragend', finalizarArrastoMochila);
      ligarDropSlot(slot, n, dado.item);
      const imagem = document.createElement('img'); imagem.className = 'mochila-item-icone';
      imagem.src = item.icone; imagem.alt = ''; imagem.draggable = false; slot.append(imagem);
      slot.setAttribute('aria-label', item.nome + ' × ' + qtd + (item.slot ? ' · arraste para equipar' : ''));
      if (item.marca) { const m = document.createElement('small'); m.textContent = item.marca; if (item.tier) m.className = 'tier-selo'; slot.append(m); }
      const q = document.createElement('em'); q.textContent = qtd; slot.append(q);
      if (Object.hasOwn(ITENS_PREMIUM, item.key)) {
        slot.onclick = e => {
          if (!arrastandoSlot && performance.now() > evitarCliqueConsumivel) abrirMenuItem(e, n, item, qtd);
        };
      } else if (item.usar) slot.onclick = () => {
        slot.blur();
        if (!arrastandoSlot && performance.now() > evitarCliqueConsumivel) action(item.usar);
      };
      // Com o depósito aberto, o clique guarda a pilha em vez de usar o item (vem antes do onclick, por isso a captura).
      slot.addEventListener('click', e => {
        if (!depositoHud?.aberto()) return;
        e.stopImmediatePropagation(); slot.blur();
        if (!arrastandoSlot && performance.now() > evitarCliqueConsumivel) depositoHud.guardar(n, item.key);
      }, true);
      slot.addEventListener('contextmenu', e => { e.preventDefault(); abrirMenuItem(e, n, item, qtd); });
      return slot;
    }));
    grade.scrollTop = rolagem;   // redesenhar com loot novo não volta a lista para o topo
  }
  for (const slot of $('mochilaGrade').querySelectorAll('[data-item]')) {
    const restante = recargaConsumivel(s, slot.dataset.item);
    slot.classList.toggle('cooling', restante > 0);
    atualizarContadorRecarga(slot, restante);
  }
}
// Faz um espaço aceitar outro item arrastado da grade (reorganizar/juntar/trocar). Mandamos só a operação
// (de qual índice para qual) e o servidor aplica sobre os slots atuais dele.
function finalizarArrastoMochila() {
  arrastandoSlot = false; arrastandoConsumivel = false; evitarCliqueConsumivel = performance.now() + 300;
  for (const slot of $('mochilaDialog').querySelectorAll('.slot-destino')) slot.classList.remove('slot-destino');
  atualizarMochila(ctx?.snapshot()?.self);
}
function ligarDropSlot(slot, n, item) {
  slot.addEventListener('dragover', e => {
    const tipos = e.dataTransfer.types;
    const aceitaVestido = tipos.includes('application/x-dbi-vestido') && (!item || tipos.includes('application/x-dbi-peca-' + item));
    if (!tipos.includes('application/x-dbi-slot') && !tipos.includes(ARRASTO_DEPOSITO) && !aceitaVestido) return;
    e.preventDefault(); e.dataTransfer.dropEffect = 'move'; slot.classList.add('slot-destino');
  });
  slot.addEventListener('dragleave', () => slot.classList.remove('slot-destino'));
  slot.addEventListener('drop', e => {
    const doDeposito = e.dataTransfer.getData(ARRASTO_DEPOSITO);
    if (doDeposito) {
      e.preventDefault(); e.stopPropagation();
      const origem = JSON.parse(doDeposito);
      depositoHud?.retirar(origem.de, origem.item, undefined, n);
      finalizarArrastoMochila(); return;
    }
    const vestido = e.dataTransfer.getData('application/x-dbi-vestido');
    if (vestido) {
      if (item && item !== e.dataTransfer.getData('application/x-dbi-item')) return;
      e.preventDefault(); e.stopPropagation();
      action({ type: 'desequiparItem', slot: vestido, item: e.dataTransfer.getData('application/x-dbi-item'), para: n });
    } else {
      if (!e.dataTransfer.types.includes('application/x-dbi-slot')) return;
      e.preventDefault(); e.stopPropagation();
      const de = Number(e.dataTransfer.getData('application/x-dbi-slot'));
      if (Number.isInteger(de) && de !== n) action({ type: 'moverSlot', de, para: n });
    }
    finalizarArrastoMochila();
  });
}

// Menu de botão direito num item: Dividir (abre o seletor de quantidade) e Excluir (descarta a pilha do espaço).
let menuItemEl = null;
function fecharMenuItem() { menuItemEl?.remove(); menuItemEl = null; }
function abrirMenuItem(e, n, item, qtd) {
  fecharMenuItem();
  const menu = document.createElement('div'); menu.className = 'mochila-menu'; menuItemEl = menu;
  const titulo = document.createElement('strong'); titulo.textContent = item.nome + ' × ' + qtd; menu.append(titulo);
  if (depositoHud?.aberto()) {
    const opcao = (texto, aoClicar) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = texto;
      b.onclick = () => { fecharMenuItem(); aoClicar(); }; menu.append(b);
    };
    opcao('Guardar no depósito', () => depositoHud.guardar(n, item.key));
    if (qtd > 1) opcao('Guardar quantidade…', () => escolherQuantidade({ janela: $('mochilaDialog'), titulo: 'Guardar ' + item.nome,
      total: qtd, confirmar: 'Guardar', seguir: quantidade => depositoHud.guardar(n, item.key, quantidade) }));
  }
  if (Object.hasOwn(ITENS_PREMIUM, item.key)) {
    const usar = document.createElement('button'); usar.type = 'button';
    usar.textContent = item.slot ? 'Equipar' : 'Usar';
    usar.onclick = () => {
      fecharMenuItem();
      action(item.usar ?? { type: 'equiparItem', item: item.key, slot: item.slot, de: n });
    };
    menu.append(usar);
  }
  // Jarra Selada (19/12/2026): abrir na hunt solta o Rei Piccolo BOSS (o servidor confere onde pode).
  if (item.key === JARRA_SELADA.jarra) {
    const abrir = document.createElement('button'); abrir.type = 'button'; abrir.textContent = 'Abrir jarra';
    abrir.onclick = () => { fecharMenuItem(); action({ type: 'abrirJarra' }); };
    menu.append(abrir);
  }
  // Passagem Infernal (20/12/2026): usar numa zona segura leva à Sala Infernal do Super C17 (o servidor confere onde pode).
  // Lua Cheia (Lua de Sangue, 22/12/2026): usar na zona segura dos Campos de Lava liga a Lua (o servidor confere onde pode).
  if (item.key === LUA_DE_SANGUE.item) {
    const usarLua = document.createElement('button'); usarLua.type = 'button'; usarLua.textContent = 'Usar Lua Cheia';
    usarLua.onclick = () => { fecharMenuItem(); action({ type: 'usarLuaCheia' }); };
    menu.append(usarLua);
  }
  if (item.key === PASSAGEM_INFERNAL.passagem) {
    const usarPassagem = document.createElement('button'); usarPassagem.type = 'button'; usarPassagem.textContent = 'Usar passagem';
    usarPassagem.onclick = () => { fecharMenuItem(); action({ type: 'usarPassagem' }); };
    menu.append(usarPassagem);
  }
  if (qtd >= 2) {
    const dividir = document.createElement('button'); dividir.type = 'button'; dividir.textContent = 'Dividir';
    dividir.onclick = () => { fecharMenuItem(); abrirDividir(n, item, qtd); };
    menu.append(dividir);
  }
  // Proficiência de Armas (18/12/2026): só nas armas, que estão na mochila (fora do corpo).
  if (arvoreArma(item.key)) {
    const prof = document.createElement('button'); prof.type = 'button'; prof.textContent = 'Proficiência';
    prof.onclick = () => { fecharMenuItem(); proficienciaHud?.abrir(item.key); };
    menu.append(prof);
  }
  // Safe Trade (19/12/2026): "Trocar com…" abre a mira, no pedido e na resposta (clicar em quem começou a troca).
  const trocaAberta = ctx?.snapshot()?.self?.troca;
  if (!trocaAberta || !trocaAberta.eu.item) {
    const trocar = document.createElement('button'); trocar.type = 'button';
    trocar.textContent = 'Trocar com…';
    const total = ctx?.snapshot()?.self?.inventory?.[item.key] ?? qtd;
    trocar.onclick = () => {
      fecharMenuItem();
      const seguir = quantidade => trocaHud?.iniciarMira(item.key, quantidade, trocaAberta?.outro.nome);
      if (total > 1) escolherQuantidadeTroca(item, total, qtd, seguir); else seguir(1);
    };
    menu.append(trocar);
  }
  // Autoloot: alterna entre parar de recolher e voltar a recolher este item (lista na aba Autoloot do Hunt Analyzer).
  const ignorado = (ctx?.snapshot()?.self?.lootIgnorado ?? []).includes(item.key);
  const ignorar = document.createElement('button'); ignorar.type = 'button';
  ignorar.textContent = ignorado ? 'Voltar a recolher' : 'Não recolher mais';
  ignorar.onclick = () => { fecharMenuItem(); action({ type: 'autoloot', item: item.key, recolher: ignorado }); };
  menu.append(ignorar);
  // Venda automática (29/12/2026): vale para os próximos drops. Item com uso no jogo pede um segundo clique.
  if (podeVenderAutomatico(item.key)) {
    const vendendo = (ctx?.snapshot()?.self?.lootVenda ?? []).includes(item.key), uso = utilidadeDoItem(item.key);
    const vender = document.createElement('button'); vender.type = 'button';
    vender.textContent = vendendo ? 'Parar de vender os próximos' : 'Vender os próximos';
    vender.onclick = () => {
      if (!vendendo && uso && !vender.dataset.confirmar) {
        vender.dataset.confirmar = '1'; vender.textContent = 'Usado em: ' + uso + '. Vender mesmo assim?'; return;
      }
      fecharMenuItem(); action({ type: 'autoloot', item: item.key, modo: vendendo ? 'guardar' : 'vender' });
    };
    menu.append(vender);
  }
  const excluir = document.createElement('button'); excluir.type = 'button'; excluir.className = 'perigo'; excluir.textContent = 'Excluir';
  excluir.onclick = () => { fecharMenuItem(); confirmarExcluir(n, item, qtd); };
  menu.append(excluir);
  $('mochilaDialog').append(menu);
  // Posiciona junto ao cursor, mantendo o menu dentro da janela.
  const r = $('mochilaDialog').getBoundingClientRect(), m = menu.getBoundingClientRect();
  const slot = e.currentTarget.getBoundingClientRect();
  const x = Math.min((e.detail ? e.clientX : slot.right) - r.left, r.width - m.width - 6);
  const y = Math.min((e.detail ? e.clientY : slot.top) - r.top, r.height - m.height - 6);
  menu.style.left = Math.max(6, x) + 'px'; menu.style.top = Math.max(6, y) + 'px';
}
// Seletor de quantidade da divisão: 1 a qtd-1 (precisa sobrar ao menos 1 no espaço original).
function abrirDividir(n, item, qtd) {
  fecharMenuItem();
  const fundo = document.createElement('div'); fundo.className = 'mochila-dialogo-fundo';
  const cx = document.createElement('div'); cx.className = 'mochila-dialogo';
  const h = document.createElement('strong'); h.textContent = 'Dividir ' + item.nome; cx.append(h);
  const linha = document.createElement('div'); linha.className = 'mochila-dialogo-qtd';
  const faixa = document.createElement('input'); faixa.type = 'range'; faixa.min = '1'; faixa.max = String(qtd - 1); faixa.value = String(Math.floor(qtd / 2) || 1);
  const num = document.createElement('input'); num.type = 'number'; num.min = '1'; num.max = String(qtd - 1); num.value = faixa.value;
  const sync = v => { const x = Math.max(1, Math.min(qtd - 1, Math.floor(Number(v)) || 1)); faixa.value = String(x); num.value = String(x); };
  faixa.oninput = () => sync(faixa.value); num.oninput = () => sync(num.value);
  linha.append(faixa, num); cx.append(linha);
  const nota = document.createElement('small'); nota.textContent = 'Fica uma pilha nova em outro espaço. Precisa de um espaço livre.'; cx.append(nota);
  const botoes = document.createElement('div'); botoes.className = 'mochila-dialogo-botoes';
  const cancelar = document.createElement('button'); cancelar.type = 'button'; cancelar.textContent = 'Cancelar'; cancelar.onclick = () => fundo.remove();
  const ok = document.createElement('button'); ok.type = 'button'; ok.className = 'primario'; ok.textContent = 'Dividir';
  ok.onclick = () => { action({ type: 'dividirSlot', de: n, quantidade: Math.floor(Number(num.value)) }); mochilaDesenhada = ''; fundo.remove(); };
  botoes.append(cancelar, ok); cx.append(botoes);
  fundo.append(cx); fundo.onclick = ev => { if (ev.target === fundo) fundo.remove(); };
  $('mochilaDialog').append(fundo); num.focus();
}
// Quantidade da oferta da troca: 1 até o total do item na mochila (começa na pilha clicada).
function escolherQuantidadeTroca(item, total, inicial, seguir) {
  const fundo = document.createElement('div'); fundo.className = 'mochila-dialogo-fundo';
  const cx = document.createElement('div'); cx.className = 'mochila-dialogo';
  const h = document.createElement('strong'); h.textContent = 'Trocar ' + item.nome; cx.append(h);
  const linha = document.createElement('div'); linha.className = 'mochila-dialogo-qtd';
  const faixa = document.createElement('input'); faixa.type = 'range'; faixa.min = '1'; faixa.max = String(total); faixa.value = String(Math.min(total, inicial));
  const num = document.createElement('input'); num.type = 'number'; num.min = '1'; num.max = String(total); num.value = faixa.value;
  const sync = v => { const x = Math.max(1, Math.min(total, Math.floor(Number(v)) || 1)); faixa.value = String(x); num.value = String(x); };
  faixa.oninput = () => sync(faixa.value); num.oninput = () => sync(num.value);
  linha.append(faixa, num); cx.append(linha);
  const nota = document.createElement('small'); nota.textContent = 'Quantos vão na troca. A oferta não muda depois de enviada.'; cx.append(nota);
  const botoes = document.createElement('div'); botoes.className = 'mochila-dialogo-botoes';
  const cancelar = document.createElement('button'); cancelar.type = 'button'; cancelar.textContent = 'Cancelar'; cancelar.onclick = () => fundo.remove();
  const ok = document.createElement('button'); ok.type = 'button'; ok.className = 'primario'; ok.textContent = 'Continuar';
  ok.onclick = () => { fundo.remove(); seguir(Math.floor(Number(num.value))); };
  botoes.append(cancelar, ok); cx.append(botoes);
  fundo.append(cx); fundo.onclick = ev => { if (ev.target === fundo) fundo.remove(); };
  $('mochilaDialog').append(fundo); num.focus();
}
export const miraTrocaAtiva = () => Boolean(trocaHud?.miraAtiva());
export const resolverMiraTroca = alvo => trocaHud?.resolverMira(alvo);
function confirmarExcluir(n, item, qtd) {
  const fundo = document.createElement('div'); fundo.className = 'mochila-dialogo-fundo';
  const cx = document.createElement('div'); cx.className = 'mochila-dialogo';
  const h = document.createElement('strong'); h.textContent = 'Excluir ' + item.nome; cx.append(h);
  const p = document.createElement('small'); p.textContent = 'Descartar ' + qtd + ' ' + item.nome + '? Não dá para desfazer.'; cx.append(p);
  const botoes = document.createElement('div'); botoes.className = 'mochila-dialogo-botoes';
  const cancelar = document.createElement('button'); cancelar.type = 'button'; cancelar.textContent = 'Cancelar'; cancelar.onclick = () => fundo.remove();
  const ok = document.createElement('button'); ok.type = 'button'; ok.className = 'primario perigo'; ok.textContent = 'Excluir';
  ok.onclick = () => { action({ type: 'descartarSlot', de: n }); mochilaDesenhada = ''; fundo.remove(); };
  botoes.append(cancelar, ok); cx.append(botoes);
  fundo.append(cx); fundo.onclick = ev => { if (ev.target === fundo) fundo.remove(); };
  $('mochilaDialog').append(fundo);
}
// Fecha o menu de item ao clicar fora, rolar ou apertar Esc.
addEventListener('pointerdown', e => { if (menuItemEl && !menuItemEl.contains(e.target)) fecharMenuItem(); }, true);
addEventListener('keydown', e => { if (e.key === 'Escape') fecharMenuItem(); });
// Encaixa a Mochila no vão entre o cartão do jogador e as pílulas (comida/conexão): começa logo abaixo do
// cartão e, se não couber inteira, encolhe tudo por igual (--m) até terminar acima das pílulas.
function encaixarMochila() {
  const janela = $('mochilaDialog'); if (!janela.open || janela.classList.contains('hud-tamanho-manual') || janela.style.left) return;
  const u = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--e')) || 1, folga = 8 * u;
  const cartao = document.querySelector('.hud-jogador')?.getBoundingClientRect(), pilulas = document.querySelector('.hud-pilulas')?.getBoundingClientRect();
  const topo = (cartao?.bottom ?? 0) + folga, fim = pilulas?.height ? pilulas.top - folga : innerHeight - folga;
  janela.style.top = topo + 'px'; janela.style.setProperty('--m', '1');
  const m = Math.min(1, Math.max(0.4, (fim - topo) / janela.offsetHeight));
  janela.style.setProperty('--m', m.toFixed(3));
}
addEventListener('resize', encaixarMochila);
// Abre/fecha a Mochila (menu Mochila, cartão de peso da HUD e tecla I).
export function alternarMochila() {
  const janela = $('mochilaDialog');
  if (janela.open) { janela.close(); return; }
  mochilaDesenhada = ''; janela.show(); atualizarMochila(ctx?.snapshot()?.self); encaixarMochila();
}

// Liga ou pausa a caça automática (botão de caça e tecla H). Ela roda a hunt inteira onde o jogador está.
export function alternarCaca() {
  action({ type: 'hunt', enabled: !ctx?.snapshot()?.self?.autoHunt });
}

let autoHuntMovel = null;
export function encaixarAutoHunt() {
  const painel = $('autoHuntDialog'); if (!painel.open) return;
  if (autoHuntMovel?.restaurar()) return;
  const caixa = seletor => document.querySelector?.(seletor)?.getBoundingClientRect();
  const topo = Math.max(caixa('.hud-topo')?.bottom || 0, caixa('.hud-mapa')?.bottom || 0, 0) + 8;
  const fim = Math.min(caixa('.hud-tecnicas')?.top ?? innerHeight - 16, caixa('.hud-auto')?.top ?? innerHeight - 16) - 8;
  painel.style.bottom = Math.max(8, innerHeight - fim) + 'px';
  painel.style.maxHeight = Math.max(0, Math.min(380, fim - topo)) + 'px';
}
addEventListener('resize', encaixarAutoHunt);

export function alternarAutoHunt() {
  const painel = $('autoHuntDialog');
  if (painel.open) painel.close(); else painel.show();
  $('autoHuntButton').setAttribute('aria-expanded', String(painel.open));
  encaixarAutoHunt();
}
// Interação contextual acionada pela tecla E; a seleção de NPC é feita no cliente
// e as compras continuam validadas pelo servidor ao confirmar cada item.
export function abrirDeposito() { depositoHud?.abrir(); }
export function abrirLojaNpc() { lojaHud?.abrir(); }
// Forja (16/12/2026): o Dr. Brief abre a janela de fusão de peças.
export function abrirForja() { forjaHud?.abrir(); }
export function abrirRestauracao() { restauracaoHud?.abrir(); }

// Liga os botões e janelas da HUD ao jogo. Chamado uma vez por game.mjs.
export function ligarHud(contexto) {
  document.getElementById('huntAnalyzerReset')?.addEventListener('click',()=>action({type:'huntAnalyzerReset'}));
  ctx = contexto;
  atualizarSalaTreinoHud = instalarSalaTreinoHud(dados=>ctx.api('action',dados),notify);
  atualizarDueloHud = instalarDueloHud(action);
  godmodeHud = instalarGodmodeHud(action);
  atualizarPainelCriadores = instalarPainelCriadores({ api: dados => ctx.api('hud', dados), soltarTeclas: () => ctx.soltarTeclas() });
  instalarIconesAnimados();
  instalarHuntAnalyzer();
  // Aba Autoloot do Hunt Analyzer: guardar, vender ou não recolher cada item.
  instalarAutoloot($('huntAnalyzer'), action);
  atualizarComboAutoHunt = instalarComboAutoHunt($('autoHuntDialog'), dados => ctx.api('action', dados));
  atualizarConsumiveisAutoHunt = instalarConsumiveisAutoHunt($('autoHuntDialog'), dados => ctx.api('action', dados));
  abasHud=instalarAbasHud(ctx,{autoHunt:alternarAutoHunt,avisar:notify,abrirTreinamento:tecnica=>bestiarioHud.abrirTreinamento(tecnica)});
  atualizarDetalhes = instalarDetalhesHabilidades();
  novidadesHud = instalarNovidadesHud(action);
  document.documentElement.style.setProperty('--cursor-mira', CURSOR_MIRA);
  trocaHud = instalarTroca({ obterEstado: () => ctx?.snapshot()?.self, acao: dados => ctx.api('action', dados), avisar: notify });
  proficienciaHud = instalarProficiencia({ janela: document.getElementById('proficienciaDialog'), obterEstado: () => ctx?.snapshot()?.self, acao: dados => ctx.api('action', dados) });
  forjaHud = instalarForja({ janela: document.getElementById('forjaDialog'), obterEstado: () => ctx?.snapshot()?.self, acao: dados => ctx.api('hud', dados) });
  restauracaoHud = instalarRestauracao({ janela: document.getElementById('restauracaoDialog'), obterEstado: () => ctx?.snapshot()?.self, acao: dados => ctx.api('hud', dados) });
  lojaHud = instalarLoja({janela:document.getElementById('shopDialog'),obterEstado:()=>ctx?.snapshot()?.self,comprar:dados=>ctx.api('action',dados),avisar:notify,tele:tipo=>ctx?.tele?.(tipo)});
  // Menus do topo: Loja, Mapa e Mochila abrem janelas; os outros ainda não têm tela.
  bestiarioHud = instalarBestiario(() => ctx?.snapshot(), dados => ctx.api('hud', dados), categoria => telas.store(categoria));
  const telas = {store:instalarStore(ctx),battlepass:instalarBattlePass(ctx), bestiario:bestiarioHud.alternar, loja: () => lojaHud.abrir(), mapa: abrirMapa, mochila: alternarMochila };
  montarMochila();
  depositoHud = instalarDeposito({ acao: dados => ctx.api('action', dados), mochila: $('mochilaDialog'), abrirMochila: alternarMochila });
  const mochila=$('mochilaDialog'),minimizar=$('mochilaMinimizar');
  const exibirMochilaCompacta=compacta=>{
    mochila.classList.toggle('mochila-compacta',compacta);
    $('mochilaEquip').hidden=compacta;$('mochilaInfo').hidden=compacta;
    minimizar.textContent=compacta?'▢':'−';minimizar.setAttribute('aria-expanded',String(!compacta));
    minimizar.setAttribute('aria-label',compacta?'Expandir mochila':'Minimizar mochila');
    minimizar.title=compacta?'Mostrar equipamentos e informações':'Ocultar equipamentos e informações';
  };
  try{exibirMochilaCompacta(localStorage.getItem('dbi-mochila-compacta')==='true');}catch{}
  minimizar.onclick=()=>{
    const compacta=!mochila.classList.contains('mochila-compacta');exibirMochilaCompacta(compacta);
    try{localStorage.setItem('dbi-mochila-compacta',String(compacta));}catch{}
    encaixarMochila();
  };
  instalarJanelasHud();
  const fecharMenu = () => { $('hudMenus').classList.remove('aberto'); $('menuAlternar').setAttribute('aria-expanded', 'false'); };
  for (const btn of document.querySelectorAll('[data-menu]')) btn.onclick = () => { fecharMenu(); if(abasHud.abrir(btn.dataset.menu))return; if (novidadesHud.abrir(btn.dataset.menu)) return; (telas[btn.dataset.menu] || (() => notify('Em breve: ' + btn.title + '.')))(); };
  $('menuAlternar').onclick = () => { const aberto = $('hudMenus').classList.toggle('aberto'); $('menuAlternar').setAttribute('aria-expanded', String(aberto)); };
  // Setas do chat rolam as mensagens.
  $('chatCima').onclick = () => $('chatLinhas').scrollBy({ top: -40, behavior: 'smooth' });
  $('chatBaixo').onclick = () => $('chatLinhas').scrollBy({ top: 40, behavior: 'smooth' });
  // Abas do chat: monta as abas escolhidas + o botão "+"; fecha o menu "+" ao clicar fora.
  renderAbas(); renderChat();
  document.addEventListener('pointerdown', e => { if (!e.target.closest('#chatMenu, .chat-mais, .chat-nome-clicavel')) $('chatMenu').classList.add('hidden'); });
  // Chat: Enter envia no canal ativo; Escape devolve o foco ao jogo. Teclas no campo não acionam o jogo.
  $('chatForm').addEventListener('submit', e => {
    e.preventDefault();
    const input = $('chatInput'), texto = input.value.trim();
    if (!texto || canalChat === 'sistema') return;
    const conversa = conversasPrivadas.get(canalChat);
    const encontro = !conversa && /^\/encontrar\s+(.+)$/i.exec(texto);
    const duelo = !conversa && /^\/duelo\s+(.+)$/i.exec(texto);
    if (encontro) action({ type:'pedirEncontro', nome:encontro[1].trim() });
    else if (duelo) action({ type:'desafiarDuelo', nome:duelo[1].trim() });
    else action({ type:'chat', texto, canal:conversa ? 'privado' : canalChat, ...(conversa && { destinatario:conversa.nome }) });
    input.value = '';
  });
  $('chatInput').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') $('chatInput').blur(); });
  // Ataque e técnicas automáticos (a caça automática é o botão quickHunt).
  for (const btn of document.querySelectorAll('[data-toggle]')) btn.onclick = () => action({ type: 'toggle', key: btn.dataset.toggle, value: !ctx.snapshot()?.self?.[btn.dataset.toggle] });
  for (const key of ['autoAttack', 'autoSkills', 'autoFenda', 'autoFood', 'autoPocaoXp', 'autoExtensor', 'autoVenda', 'autoKi', 'autoEnergyPotion', 'autoSeed']) $(key).addEventListener('change', () => action({ type: 'toggle', key, value: $(key).checked }));
  $('autoHeal').onchange = () => action({ type: 'toggle', key: 'autoHeal', value: $('autoHeal').checked });
  $('autoHealExtra').onchange = () => action({type:'toggle',key:'autoHealExtra',value:$('autoHealExtra').value===REGENERACAO_NAMEKUSEIJIN.id});
  for (const key of ['healThreshold', 'healExtraThreshold', 'kiThreshold', 'energyPotionThreshold', 'seedThreshold']) $(key).onchange = () => {
    const input = $(key), value = Number(input.value);
    if (!input.checkValidity() || !Number.isInteger(value)) { input.reportValidity(); return; }
    action({ type: 'automationThreshold', key, value });
  };
  $('autoHuntButton').onclick = alternarAutoHunt;
  autoHuntMovel = instalarPainelMovel($('autoHuntDialog'), $('autoHuntDialog').querySelector('.auto-hunt-head'), 'dbi-auto-hunt-posicao');
  // Apenas os painéis configuráveis recebem alças; HUDs fixas ignoram posições antigas.
  for(const seletor of ['.hud-chat','.hud-tecnicas','.hud-topo','.hud-logo','.hud-pilulas','.hud-dica']){
    document.querySelector(seletor)?.querySelectorAll('.arrasto-alca,.hud-redimensionar').forEach(alca=>alca.remove());
  }
  // Cabeçalhos substituem as antigas bolinhas sem capturar os controles do painel.
  for(const [sel,cabecalho] of [['.hud-mapa','#regionName'],['.hud-auto',null],['.hud-jogador','.hud-nome'],['.hud-alvo','#targetName']]){
    const painel=document.querySelector(sel);if(!painel)continue;
    painel.querySelectorAll('.arrasto-alca').forEach(alca=>alca.remove());
    let topo=cabecalho?painel.querySelector(cabecalho):null;
    if(!topo){topo=document.createElement('div');topo.className='hud-cabecalho-movel';topo.textContent=painel.getAttribute('aria-label')||'Automação';painel.prepend(topo);}
    topo.classList.add('janela-arrastavel');topo.title='Arraste para mover · duplo clique restaura posição';
    instalarArrasto(painel,topo,sel==='.hud-mapa'?'dbi-pos-mapa':sel==='.hud-auto'?'dbi-pos-auto':'dbi-pos-'+sel.slice(1));
  }
  const atalhoCriadores = $('ferramentasCriador');
  const cartaoJogador = document.querySelector('.hud-jogador');
  if (cartaoJogador) {
    // A posição inicial acompanha o cartão, mas o atalho usa coordenadas próprias ao ser arrastado.
    const ancorarAtalho = () => {
      const cartao = cartaoJogador.getBoundingClientRect();
      const atalho = atalhoCriadores.getBoundingClientRect();
      const abaixo = cartao.bottom + 6;
      const y = abaixo + atalho.height < innerHeight - 8 ? abaixo : cartao.top - atalho.height - 6;
      const posicao = limitarPosicaoPainel({ x:cartao.left, y }, { w:atalho.width, h:atalho.height }, { w:innerWidth, h:innerHeight });
      atalhoCriadores.style.setProperty('--criadores-x', posicao.x + 'px');
      atalhoCriadores.style.setProperty('--criadores-y', posicao.y + 'px');
    };
    instalarArrasto(atalhoCriadores, atalhoCriadores.querySelector('.arrasto-alca'), 'dbi-pos-atalho-criadores');
    const tamanhos = new ResizeObserver(ancorarAtalho);
    tamanhos.observe(cartaoJogador);
    tamanhos.observe(atalhoCriadores);
    new MutationObserver(ancorarAtalho).observe(cartaoJogador, { attributes:true, attributeFilter:['style'] });
    addEventListener('resize', ancorarAtalho);
    ancorarAtalho();
  }
  const painelMissao = document.querySelector('.hud-missao');
  if (painelMissao) {
    const alca = document.createElement('span');
    alca.className = 'arrasto-alca';
    alca.textContent = '⠿';
    alca.title = 'Arrastar HUD · duplo clique restaura posição';
    painelMissao.append(alca);
    instalarArrasto(painelMissao, alca, 'dbi-pos-hud-missao');
  }
  $('autoHuntButton').addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') e.stopPropagation(); });
  $('autoHuntDialog').addEventListener('close', () => $('autoHuntButton').setAttribute('aria-expanded', 'false'));
  $('autoHuntDialog').addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); $('autoHuntDialog').close(); }
    else if (e.key === ' ' || e.key === 'Enter') e.stopPropagation();
  });
  $('huntButton').addEventListener('click', alternarCaca);
  $('foodButton').onclick = () => action({ type: 'food' });
  instalarBarraTecnicas(action);
  $('seedSelect').onchange = () => action({ type: 'selectSeed', potency: Number($('seedSelect').value) });
  $('helpButton').onclick = () => { ctx.soltarTeclas(); $('helpDialog').showModal(); };
  $('panelButton').onclick = () => { const open = $('panel').classList.toggle('open'); $('panelButton').setAttribute('aria-expanded', String(open)); };
  $('quickHunt').onclick = alternarCaca;
  $('shopButton').onclick = () => lojaHud.abrir();
  for (const btn of document.querySelectorAll('[data-close]')) btn.onclick = () => $(btn.dataset.close).close();
  $('saveButton').onclick = async () => { try { await ctx.api('save'); notify('Progresso salvo no servidor.'); } catch (e) { notify(e.message); } };
}
