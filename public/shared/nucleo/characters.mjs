import { abatesChefesRarosDoSave } from '../sistemas/progresso-chefes-raros.mjs';
import { restaurarRelogioCaca } from '../sistemas/sorteio-chefes.mjs';
import { abatesCacadorDoSave } from '../sistemas/progresso-cacador.mjs';
import { idDeFichaBestiarioValido, restaurarAbatesBestiario } from '../sistemas/progresso-bestiario.mjs';
import { restaurarCreditoTreinoChefes, restaurarTreinamento } from '../tecnicas/treinamento.mjs';
import { importarAbatesBoss, restaurarBosstiario } from '../sistemas/bosstiario.mjs';
import { bonusAtributosTreino } from '../tecnicas/treinamento-config.mjs';
import { FORMAS_BOO, FORMAS_PICCOLO } from '../tecnicas/formas.mjs';
import { DURACAO_EXTENSOR, ITENS_PREMIUM, extensorValido, pocaoXpValida } from '../sistemas/itens-premium.mjs';
import { restaurarBonusPremium } from '../sistemas/bonus-premium.mjs';
import { CONSUMIVEIS_LOOT } from '../tecnicas/consumiveis-loot.mjs';
import { NOVOS_ITENS, SET_INICIAL } from '../sistemas/catalogo-itens.mjs';
import {montariaValida} from '../sistemas/montarias.mjs';
import {restaurarBattlePass} from '../sistemas/battle-pass.mjs';
import {comidaValida,hotkeysConsumiveisValidas} from '../tecnicas/consumiveis-hotkeys.mjs';
import { validarCombo } from '../tecnicas/combo-auto-hunt.mjs';
import {barraPadrao,barraValida,atualizarBarraPadrao,tecnicaDaVocacao} from '../tecnicas/barra-tecnicas.mjs';
import {vocacaoDoPersonagem} from '../sistemas/vocacoes.mjs';
import {preferenciasValidas} from '../sistemas/preferencias.mjs';
import {restaurarMissoes} from '../sistemas/missoes.mjs';
import { restaurarPlacarDuelo } from '../sistemas/duelo.mjs';
import {restaurarSagaCell} from '../sistemas/saga-cell.mjs';
import {restaurarSagaAndroides} from '../sistemas/saga-androides.mjs';
import {restaurarChefesFloresta} from '../sistemas/chefes-floresta.mjs';
import {restaurarProficiencia, somarBonusArma} from '../sistemas/proficiencia.mjs';
// Personagem jogável (Goku) e sua progressão. Novos personagens jogáveis
// podem ser descritos aqui no futuro, sem mexer na lógica de combate.
import { clamp } from './math.mjs';
import { CONFIG, PLANETS, GODMODE } from './config.mjs';
import { exportarDeposito, restaurarDeposito } from '../sistemas/deposito.mjs';
import { restaurarNovidades } from '../sistemas/novidades.mjs';
import { REGENERACAO_NAMEKUSEIJIN } from '../tecnicas/regeneracao-namekuseijin.mjs';
import { CURA } from '../tecnicas/cura.mjs';
import { xpForLevel } from '../sistemas/progressao.mjs';
import { restaurarPrey } from '../sistemas/prey-estado.mjs';
import { PREY } from '../sistemas/prey-config.mjs';
export { xpForLevel } from '../sistemas/progressao.mjs';

// Arma estilo Tibia (Pedro, 02/12/2026): o Atk da arma MULTIPLICA o ataque físico, em vez de somar. Como ainda não
// existe skill, a base é o ataque do personagem: dano físico = ataque × (1 + Atk ÷ DIVISOR_ATK_ARMA). Atk 30 → ×1,6;
// Atk 12 → ×1,24. Vale só para golpes físicos (soco); técnicas de Ki não usam a arma. Valores PROVISÓRIOS.
export const DIVISOR_ATK_ARMA = 50;
const BONUS_COMBATE_PECA = Object.freeze(['danoKi', 'danoChefes', 'curaVida']);
export const fatorArma = atkArma => 1 + Math.max(0, Number(atkArma) || 0) / DIVISOR_ATK_ARMA;
// Os atributos são sempre recalculados do zero a partir do nível, da vocação, dos equipamentos e dos ranks de
// treino; nada é somado sobre p.stats anterior, então nenhum recálculo acumula o bônus do treino duas vezes.
export function statsFor(level, vocacao = 'goku', equipamentos, bonusCapacidade = 0, treinamento = null, proficiencia = null) {
  const stats = vocacaoDoPersonagem(vocacao).atributos(level);
  const treino = bonusAtributosTreino(treinamento);
  if (treino.kiMaximo) stats.ki = Math.round(stats.ki * (1 + treino.kiMaximo));
  // Peças válidas (nível atingido). A "% de defesa" das peças (Força Freeza) soma com o treino de Defesa e, como ele,
  // multiplica só a defesa da vocação; a defesa fixa das peças soma depois.
  const itens = Object.values(equipamentos ?? {}).map(id => NOVOS_ITENS[id]).filter(item => item && item.nivel <= level);
  // "% de vida máxima" das peças (Manto de Piccolo Daimaoh, 19/12/2026): soma com o treino de Vida e multiplica só a vida
  // da vocação; a vida fixa das peças e da proficiência soma depois.
  const vidaPercentual = itens.reduce((total, item) => total + (item.vidaPercentual || 0), 0);
  if (treino.vida || vidaPercentual) stats.hp = Math.round(stats.hp * (1 + (treino.vida || 0) + vidaPercentual));
  if (vidaPercentual) stats.vidaPercentual = vidaPercentual;
  const defesaPercentual = itens.reduce((total, item) => total + (item.defesaPercentual || 0), 0);
  if (treino.defesa || defesaPercentual) stats.defense *= 1 + treino.defesa + defesaPercentual;
  if (defesaPercentual) stats.defesaPercentual = defesaPercentual;
  if (treino.velocidade) stats.mobility += treino.velocidade;
  if (bonusCapacidade || treino.capacidade) stats.capacity *= 1 + bonusCapacidade / 100 + treino.capacidade;
  stats.atkArma = 0;
  for (const item of itens) {
    stats.defense += item.defesa;
    // Arma: Atk multiplicador do ataque físico. Luvas e manoplas (braço) continuam somando ataque fixo.
    if (item.slot === 'arma') stats.atkArma += item.ataque;
    else stats.attack += item.ataque;
    stats.kiEquipamento = (stats.kiEquipamento ?? 0) + item.kiPorSegundo;
    // Atributos raros de equipamento: só entram em stats quando alguma peça equipada os tem.
    if (item.hpPorSegundo) stats.hpEquipamento = (stats.hpEquipamento ?? 0) + item.hpPorSegundo;
    if (item.reducaoRecarga) stats.reducaoRecarga = (stats.reducaoRecarga ?? 0) + item.reducaoRecarga;
    if (item.velocidade) stats.mobility += item.velocidade;   // só a pé: montarias têm velocidade fixa
    if (item.vidaMaxima) stats.hp += item.vidaMaxima;          // Chapéu do Mestre Tsuru
    if (item.kiMaximo) stats.ki += item.kiMaximo;
    // Set do Goku (28/12/2026): dano das técnicas de Ki, dano contra chefes e Cura de Vida (frações).
    for (const chave of BONUS_COMBATE_PECA) if (item[chave]) stats[chave] = (stats[chave] ?? 0) + item[chave];
  }
  // Proficiência de Armas (18/12/2026): bônus de atributo da arma equipada (só com o nível dela atingido).
  const arma = proficiencia && itens.find(item => item.slot === 'arma');
  if (arma) {
    const b = somarBonusArma(equipamentos.arma, proficiencia);
    stats.hp += b.vidaMaxima; stats.ki += b.kiMaximo; stats.defense += b.defesa; stats.mobility += b.velocidade;
    if (b.regenVida) stats.hpEquipamento = (stats.hpEquipamento ?? 0) + b.regenVida;
    if (b.regenKi) stats.kiEquipamento = (stats.kiEquipamento ?? 0) + b.regenKi;
    if (b.recarga) stats.reducaoRecarga = (stats.reducaoRecarga ?? 0) + b.recarga / 100;
  }
  return stats;
}

export function atualizarAtributosEquipamento(p) {
  const { attack, defense, kiEquipamento = 0, atkArma, hpEquipamento, reducaoRecarga, defesaPercentual, vidaPercentual, danoKi, danoChefes, curaVida, mobility, hp, ki } = statsFor(p.level, p.vocacao, p.equipamentos, 0, p.treinamento, p.proficiencia);
  // Vida e Ki máximos de peça (Chapéu do Mestre Tsuru): equipar soma no máximo e no atual; tirar subtrai dos dois, então
  // trocar a peça várias vezes não cura nada. A vida não cai abaixo de 1.
  const difVida = hp - p.stats.hp, difKi = ki - p.stats.ki;
  if (difVida) p.hp = Math.max(1, Math.min(hp, p.hp + difVida));
  if (difKi) p.ki = Math.max(0, Math.min(ki, p.ki + difKi));
  // mobility já vem com o treino e com a velocidade dos equipamentos, calculada do zero (não acumula).
  Object.assign(p.stats, { attack, defense, kiEquipamento, atkArma, mobility, hp, ki });
  // Atributos raros: presentes só com a peça equipada; ao tirar, saem de stats (nada fica acumulado).
  for (const [chave, valor] of [['hpEquipamento', hpEquipamento], ['reducaoRecarga', reducaoRecarga], ['defesaPercentual', defesaPercentual], ['vidaPercentual', vidaPercentual],
    ['danoKi', danoKi], ['danoChefes', danoChefes], ['curaVida', curaVida]])
    if (valor) p.stats[chave] = valor; else delete p.stats[chave];
}


export function bonusDoExtensor(p) {
  const id = p.bonusPremium?.extensor?.id;
  return extensorValido(id) ? ITENS_PREMIUM[id].bonusCapacidade : 0;
}

export function atualizarCapacidade(p) {
  const base = statsFor(p.level, p.vocacao, null, bonusDoExtensor(p), p.treinamento).capacity;
  const bonus = p.bonusPremium;
  if (bonus.capacidadeRetida) {
    const retida = Math.min(bonus.capacidadeRetida, bagWeight(p.inventory));
    const baseReal = p.levelReal == null ? base : statsFor(p.levelReal, p.vocacao, null, bonusDoExtensor(p), p.treinamento).capacity;
    bonus.capacidadeRetida = retida > baseReal ? retida : 0;
  }
  p.stats.capacity = p.godmode && p.godmodeOptions.capacityInfinite
    ? GODMODE_CAPACITY : Math.max(base, bonus.capacidadeRetida);
}

export function reterCapacidadeDoExtensor(p) {
  const capacidade = statsFor(p.levelReal ?? p.level, p.vocacao, null, bonusDoExtensor(p), p.treinamento).capacity;
  p.bonusPremium.capacidadeRetida = Math.max(p.bonusPremium.capacidadeRetida, capacidade);
}

// Fim do extensor: a capacidade que ele dava fica retida (ninguém perde o que já carrega) e o efeito some.
export function encerrarExtensor(p) {
  if (p.bonusPremium.extensor) {
    reterCapacidadeDoExtensor(p);
    p.bonusPremium.extensor = null;
  }
  atualizarCapacidade(p);
}

// Recalcula os atributos depois de comprar ou devolver ranks de treino. Vida e Ki atuais não sobem junto com o
// máximo (comprar não cura; decisão de 15/12/2026), só ficam limitados ao novo máximo ao redistribuir.
export function recalcularAtributos(p) {
  p.stats = statsFor(p.level, p.vocacao, p.equipamentos, 0, p.treinamento, p.proficiencia);
  atualizarCapacidade(p);
  if (p.godmode && p.godmodeOptions.hpInfinite) p.hp = p.stats.hp;
  if (p.godmode && p.godmodeOptions.kiInfinite) p.ki = p.stats.ki;
  p.hp = Math.min(p.hp, p.stats.hp);
  p.ki = Math.min(p.ki, p.stats.ki);
}

// Valores "praticamente infinitos" usados pelo god mode de teste.
export const GODMODE_ZENI = 999999999;
export const GODMODE_CAPACITY = 999999999999;
export const GODMODE_PADRAO = Object.freeze({ level: CONFIG.progression.nivelMaximo, hpInfinite: true, kiInfinite: true, zeniInfinite: true, capacityInfinite: true, cooldownNormal: false, velocidadeMaxima: false });

export function opcoesGodmodeValidas(valor = {}) {
  const limite = CONFIG.progression.nivelMaximo;
  const level = Number(valor.level);
  return {
    level: Number.isSafeInteger(level) ? clamp(level, 1, limite) : GODMODE_PADRAO.level,
    hpInfinite: valor.hpInfinite !== false,
    kiInfinite: valor.kiInfinite !== false,
    zeniInfinite: valor.zeniInfinite !== false,
    capacityInfinite: valor.capacityInfinite !== false,
    cooldownNormal: valor.cooldownNormal === true,
    velocidadeMaxima: valor.velocidadeMaxima === true
  };
}

// God Mode de teste permite escolher o nível e ativar recursos infinitos separadamente.
// Ao ligar, guarda os valores reais e os restaura ao desligar; itens de teste permanecem na mochila.
export function aplicarGodmode(p, on, opcoes = p.godmodeOptions) {
  if (on) {
    if (p.levelReal == null) p.levelReal = p.level;
    if (p.xpReal == null) p.xpReal = p.xp;
    if (p.zeniReal == null) p.zeniReal = p.zeni;
    if (p.hpReal == null) p.hpReal = p.hp;
    if (p.kiReal == null) p.kiReal = p.ki;
    // Proficiência real guardada: o nível de teste da janela (God Mode) some ao desligar.
    if (p.proficienciaReal == null) p.proficienciaReal = structuredClone(p.proficiencia);
    p.godmodeOptions = opcoesGodmodeValidas(opcoes);
    p.godmode = true; p.level = p.godmodeOptions.level; p.xp = 0;
    p.restoXpGodmode = 0;
    p.stats = statsFor(p.level, p.vocacao, p.equipamentos, 0, p.treinamento, p.proficiencia);
    atualizarCapacidade(p);
    atualizarBarraPadrao(p);
    aplicarOpcoesGodmode(p);
  } else {
    p.godmode = false;
    if (p.levelReal != null) p.level = p.levelReal;
    if (p.xpReal != null) p.xp = p.xpReal;
    if (p.zeniReal != null) p.zeni = p.zeniReal;
    if (p.proficienciaReal != null) p.proficiencia = p.proficienciaReal;
    p.proficienciaReal = null;
    p.stats = statsFor(p.level, p.vocacao, p.equipamentos, 0, p.treinamento, p.proficiencia);
    atualizarCapacidade(p);
    atualizarBarraPadrao(p);
    p.hp = Math.min(p.hpReal != null ? p.hpReal : p.hp, p.stats.hp);
    p.ki = Math.min(p.kiReal != null ? p.kiReal : p.ki, p.stats.ki);
    p.levelReal = null; p.xpReal = null; p.zeniReal = null; p.hpReal = null; p.kiReal = null;
    p.restoXpGodmode = 0;
  }
}

export function configurarGodmode(p, opcoes) {
  const nivelInicial = p.godmodeOptions.level;
  p.godmodeOptions = opcoesGodmodeValidas(opcoes);
  if (!p.godmode) return;
  const hpRatio = p.stats.hp > 0 ? p.hp / p.stats.hp : 1;
  const kiRatio = p.stats.ki > 0 ? p.ki / p.stats.ki : 1;
  if (p.godmodeOptions.level !== nivelInicial) {
    p.level = p.godmodeOptions.level;
    p.xp = 0;
    p.restoXpGodmode = 0;
  }
  p.stats = statsFor(p.level, p.vocacao, p.equipamentos, 0, p.treinamento, p.proficiencia);
  atualizarCapacidade(p);
  atualizarBarraPadrao(p);
  p.hp = p.godmodeOptions.hpInfinite ? p.stats.hp : Math.min(p.stats.hp, Math.round(p.stats.hp * hpRatio));
  p.ki = p.godmodeOptions.kiInfinite ? p.stats.ki : Math.min(p.stats.ki, Math.round(p.stats.ki * kiRatio));
  if (p.godmodeOptions.capacityInfinite) p.stats.capacity = GODMODE_CAPACITY;
  p.zeni = p.godmodeOptions.zeniInfinite ? GODMODE_ZENI : (p.zeniReal ?? p.zeni);
}

function aplicarOpcoesGodmode(p) {
  const opcoes = p.godmodeOptions;
  p.hp = opcoes.hpInfinite ? p.stats.hp : Math.min(p.hp, p.stats.hp);
  p.ki = opcoes.kiInfinite ? p.stats.ki : Math.min(p.ki, p.stats.ki);
  if (opcoes.capacityInfinite) p.stats.capacity = GODMODE_CAPACITY;
  p.zeni = opcoes.zeniInfinite ? GODMODE_ZENI : (p.zeniReal ?? p.zeni);
}
export function bagWeight(inv) {
  return Object.entries(inv).reduce((sum, [id, qtd]) => sum + (Object.hasOwn(CONFIG.itemWeights, id) ? qtd * CONFIG.itemWeights[id] : 0), 0);
}

// Layout dos espaços da mochila. O inventário por TIPO (p.inventory) continua a fonte de verdade de tudo
// (peso, loja, loot, venda, missões...); os slots só distribuem esses totais pelos espaços visíveis, para
// permitir reorganizar, dividir e descartar pilhas. Cada slot é null ou { item, qty }. Invariante: a soma de
// qty de cada tipo nos slots é igual ao total do inventário daquele tipo.
// Quantos espaços a mochila deste personagem tem. Objeto parcial ({ inventory, slots }) precisa levar `mochilaExpandida`, senão conta 30.
export const slotsDaMochila = p => p?.mochilaExpandida === true ? CONFIG.mochilaSlotsExpandida : CONFIG.mochilaSlots;
export function slotsPadrao(inventory, n = CONFIG.mochilaSlots) {
  const slots = Array.from({ length: n }, () => null);
  let i = 0;
  for (const item of Object.keys(inventory)) {
    if (!Object.hasOwn(CONFIG.itemWeights, item)) continue;
    const qtd = Math.floor(inventory[item] || 0);
    if (qtd > 0 && i < n) slots[i++] = { item, qty: qtd };
  }
  return slots;
}
// Mantém os slots coerentes com os totais quando o estoque muda (loot, uso, compra, venda, descarte...).
// Preserva ao máximo o arranjo do jogador: só acrescenta o que faltou (no primeiro slot do tipo, senão num
// vazio) e tira o que sobrou (dos últimos para os primeiros). Entradas inválidas viram vazio.
export function reconciliarSlots(p, n = slotsDaMochila(p)) {
  const slots = (Array.isArray(p.slots) ? p.slots : []).slice(0, n)
    .map(s => s && Object.hasOwn(CONFIG.itemWeights, s.item) && p.inventory[s.item] > 0 && Math.floor(s.qty) > 0
      ? { item: s.item, qty: Math.floor(s.qty) } : null);
  while (slots.length < n) slots.push(null);
  for (const [item, quantidade] of Object.entries(p.inventory)) {
    const total = Math.floor(quantidade);
    if (!(total > 0) || !Object.hasOwn(CONFIG.itemWeights, item)) continue;
    const soma = slots.reduce((t, s) => t + (s && s.item === item ? s.qty : 0), 0);
    if (soma === total) continue;
    if (soma < total) {
      let i = slots.findIndex(s => s?.item === item);
      if (i < 0) i = slots.findIndex(s => !s);
      if (i < 0) continue;
      slots[i] = { item, qty: (slots[i]?.qty || 0) + (total - soma) };
    } else {
      let excesso = soma - total;
      for (let i = n - 1; i >= 0 && excesso > 0; i--) {
        if (slots[i]?.item !== item) continue;
        const tira = Math.min(excesso, slots[i].qty); slots[i].qty -= tira; excesso -= tira;
        if (slots[i].qty <= 0) slots[i] = null;
      }
    }
  }
  p.slots = slots;
  return slots;
}
// Confere entradas e trocas antes de efetuar a operação sobre o inventário real.
export function mochilaComporta(p, entradas, retiradas = {}) {
  const inventory = { ...p.inventory };
  for (const [id, qtd] of Object.entries(retiradas)) inventory[id] -= qtd;
  for (const [id, qtd] of Object.entries(entradas)) {
    inventory[id] = (inventory[id] || 0) + qtd;
    if (inventory[id] > 99999) return false;
  }
  if (bagWeight(inventory) > p.stats.capacity + 0.0001) return false;
  const n = slotsDaMochila(p);
  const slots = reconciliarSlots({ inventory, slots: reconciliarSlots({ inventory: p.inventory, slots: p.slots }, n) }, n);
  return Object.keys(entradas).every(id => slots.some(s => s?.item === id));
}

// Move/junta/troca pilhas entre dois espaços (arrastar). É aplicado sobre os slots ATUAIS do servidor (depois
// de reconciliar), então não sofre corrida com loot/uso que mudam os totais enquanto o jogador arrasta. Não
// altera os totais do inventário, só a distribuição: vazio recebe, mesmo item empilha, item diferente troca.
export function moverSlotMochila(p, de, para, n = slotsDaMochila(p)) {
  if (!Number.isInteger(de) || !Number.isInteger(para) || de < 0 || para < 0 || de >= n || para >= n || de === para) return false;
  reconciliarSlots(p);
  const slots = p.slots, o = slots[de]; if (!o) return false;
  const alvo = slots[para];
  if (!alvo) { slots[para] = o; slots[de] = null; }
  else if (alvo.item === o.item) { alvo.qty += o.qty; slots[de] = null; }
  else { slots[de] = alvo; slots[para] = o; }
  return true;
}
// Divide uma pilha: tira `qtd` do slot `de` e põe num espaço vazio (pilha nova do mesmo item). Só layout,
// os totais não mudam. Falha se qtd for inválida (precisa sobrar pelo menos 1 no original) ou não houver vazio.
export function dividirSlotMochila(p, de, qtd, n = slotsDaMochila(p)) {
  if (!Number.isInteger(de) || de < 0 || de >= n) return false;
  reconciliarSlots(p);
  const slots = p.slots, o = slots[de]; if (!o) return false;
  const mover = Math.floor(Number(qtd));
  if (!Number.isFinite(mover) || mover < 1 || mover >= o.qty) return false;
  const vazio = slots.findIndex(s => !s); if (vazio < 0) return false;
  slots[vazio] = { item: o.item, qty: mover }; o.qty -= mover;
  return true;
}
// Descarta a pilha de UM espaço específico: reduz o total do inventário pela qty daquele slot e esvazia o
// espaço. Mira o slot (não o tipo), então divide/descarta funcionam com o mesmo item em dois quadrados.
export function descartarSlotMochila(p, de, n = slotsDaMochila(p)) {
  if (!Number.isInteger(de) || de < 0 || de >= n) return false;
  reconciliarSlots(p);
  const slots = p.slots, o = slots[de]; if (!o) return false;
  p.inventory[o.item] = Math.max(0, Math.floor(p.inventory[o.item] || 0) - o.qty);
  slots[de] = null;
  reconciliarSlots(p);
  return true;
}

// Inventário inicial que o personagem recebe ao entrar.
const STARTING_INVENTORY = { food: 5, ki: 4, seed15: 2, seed30: 1, seed50: 1, seed100: 1 };
// Versão da shape do save do personagem. Suba quando mudar a estrutura e adicione a migração em
// migrarSave, para não quebrar personagens já salvos (item 4 do backlog de arquitetura).
export const SAVE_SCHEMA = 2;
// Migra um save antigo para a shape atual. Cada bloco sobe UMA versão, em ordem. Saves sem `schema`
// são a versão 0 (o formato atual já é a 1, então por ora só carimba). Muta e devolve o próprio objeto.
// Itens que deixaram de existir e o item que os substitui (o mercado usa a mesma tabela).
export const ITENS_RENOMEADOS = Object.freeze({ 'couraca-vulcanica': 'gi-goku' });
function trocarIdNoSave(valor, tabela) {
  if (typeof valor === 'string') return tabela[valor] ?? valor;
  if (Array.isArray(valor)) return valor.map(v => trocarIdNoSave(v, tabela));
  if (!valor || typeof valor !== 'object') return valor;
  const novo = {};
  for (const [chave, v] of Object.entries(valor)) {
    const destino = tabela[chave] ?? chave, convertido = trocarIdNoSave(v, tabela);
    // Quantidades do item antigo somam às do novo (ex.: inventory com os dois).
    novo[destino] = typeof convertido === 'number' && typeof novo[destino] === 'number' ? novo[destino] + convertido : convertido;
  }
  return novo;
}
export function migrarSave(saved) {
  if (!saved || typeof saved !== 'object') return saved;
  let versao = Number.isInteger(saved.schema) ? saved.schema : 0;
  // v1 → v2 (Pedro, 01/12/2026): a Couraça Vulcânica deixou de existir e vira a Armadura do Goku em todo o save
  // (mochila, equipados, espaços da grade e registros com o id).
  if (versao < 2) { saved = trocarIdNoSave(saved, ITENS_RENOMEADOS); versao = 2; }
  saved.schema = Math.max(versao, SAVE_SCHEMA);
  return saved;
}

// Cria o estado completo de um jogador, aplicando o progresso salvo quando houver.
// Autoloot (Pedro, 02/12/2026): itens que o personagem escolheu não recolher mais. O drop deles some sem aviso.
// Só ids de itens que existem e entram na mochila; sem repetidos.
export const LIMITE_LOOT_IGNORADO = 200;
export function lootIgnoradoValido(lista) {
  return [...new Set((Array.isArray(lista) ? lista : []).filter(id => typeof id === 'string' && Object.hasOwn(CONFIG.itemWeights, id)))]
    .slice(0, LIMITE_LOOT_IGNORADO);
}
export function createPlayer(id, name = 'Guerreiro', saved = null, now = 0) {
  if (saved) saved = migrarSave(saved); // sobe saves antigos para a shape atual antes de usar
  const bestiarioAbates = restaurarAbatesBestiario(saved?.bestiarioAbates);
  const level = clamp(Math.floor(Number(saved?.level) || 1), 1, CONFIG.progression.nivelMaximo);
  const vocacao = vocacaoDoPersonagem(saved);
  const equipamentos = Object.fromEntries(Object.entries(saved?.equipamentos ?? {}).filter(([slot, id]) =>
    (NOVOS_ITENS[id]?.slot ?? ITENS_PREMIUM[id]?.slot) === slot));
  const inventory = { ...STARTING_INVENTORY };
  if (saved?.inventory) {
    for (const key of Object.keys(inventory)) inventory[key] = clamp(Math.floor(Number(saved.inventory[key]) || 0), 0, 99999);
    for (const key of Object.keys({ ...NOVOS_ITENS, ...ITENS_PREMIUM })) {
      // Cristais de dois estoques legados podem superar o limite de uma pilha de inventário.
      const limite = key === 'cristal-azul' ? 199998 : 99999;
      const qtd = clamp(Math.floor(Number(saved.inventory[key]) || 0), 0, limite);
      if (qtd > 0) inventory[key] = qtd;
    }
    const cristaisLegados = clamp(Math.floor(Number(saved.inventory.crystal) || 0), 0, 99999);
    if (cristaisLegados > 0) {
      inventory['cristal-azul'] = (inventory['cristal-azul'] ?? 0) + cristaisLegados;
    }
  }
  for (const [slotAntigo, id] of [['cinto', 'saia-freeza'], ['braco', 'faixa-treino']]) {
    if (saved?.equipamentos?.[slotAntigo] !== id) continue;
    const { slot } = NOVOS_ITENS[id];
    if (equipamentos[slot]) inventory[id] = (inventory[id] || 0) + 1;
    else equipamentos[slot] = id;
  }
  const entregasPremium = Object.fromEntries(Object.keys(ITENS_PREMIUM)
    .map(id => [id, saved?.entregasPremium?.[id]])
    .filter(([, quantidade]) => Number.isSafeInteger(quantidade) && quantidade > 0 && quantidade <= 99999));
  const personagemNovo = level === 1 && saved?.equipamentos == null && !saved?.inventory;
  const personagemExistente = Boolean(saved?.inventory && typeof saved.mercadoId === 'string');
  const jaPossuiPecaInicial = Object.values(SET_INICIAL).some(id => inventory[id] > 0 || Object.values(equipamentos).includes(id));
  if (!saved?.setInicialProcessado && !jaPossuiPecaInicial && (personagemNovo || personagemExistente)) {
    // A entrega preenche os encaixes livres, inclusive quando o inventário já excede seu peso.
    for (const [slot, id] of Object.entries(SET_INICIAL)) equipamentos[slot] ??= id;
  }
  const bonusPremium = restaurarBonusPremium(saved?.bonusPremium);
  // O extensor deixou de ser equipamento em 20/12/2026. Lê o save original (o filtro de encaixes acima já
  // descartou o extensor equipado): o que estava no encaixe vira efeito ativo com o tempo que restava, e o
  // formato mais antigo (bonusPremium.capacidade) vira efeito inteiro. Os guardados na mochila seguem como itens.
  const capacidadeLegada = saved?.bonusPremium?.capacidade;
  const extensorEquipado = [saved?.equipamentos?.mochila, [10, 20].includes(capacidadeLegada) ? 'extensor-mochila-' + capacidadeLegada : null]
    .find(extensorValido);
  if (extensorEquipado && !bonusPremium.extensor) {
    const resto = saved.bonusPremium?.extensores?.[extensorEquipado];
    bonusPremium.extensor = { id: extensorEquipado, segundos: Number.isFinite(resto) && resto > 0 ? Math.min(DURACAO_EXTENSOR, resto) : DURACAO_EXTENSOR };
  }
  const treinamento = restaurarTreinamento(saved?.treinamento);
  const proficiencia = restaurarProficiencia(saved?.proficiencia);
  const stats = statsFor(level, vocacao.id, equipamentos, 0, treinamento, proficiencia);
  const hotkeys=hotkeysConsumiveisValidas(saved?.hotkeysConsumiveis,saved?.seedSelected);
  const padrao = barraPadrao(hotkeys, saved?.seedSelected, level, 'base', vocacao.id);
  const possuiBarra = Array.isArray(saved?.barraTecnicas) && saved.barraTecnicas.length === 8;
  const barraSalva = possuiBarra ? barraValida(saved.barraTecnicas) : [...padrao];
  if (possuiBarra && vocacao.id === 'boo' && saved.barraPersonalizada !== true) {
    const anterior = ['skill:heal', 'skill:chocolateBeam', null, null, null, null, 'item:food', 'item:ki'];
    if (barraSalva.every((id, i) => id === anterior[i])) barraSalva.splice(0, 8, ...padrao);
  }
  if (possuiBarra && vocacao.id === 'piccolo' && saved.barraPersonalizada !== true) {
    // Reconhece o preset anterior e as barras antigas com técnicas ainda vazias.
    const anterior = ['skill:heal','skill:makankosappo','skill:mysticAttack','skill:hellzoneGrenade',
      'skill:regeneracaoNamekuseijin','skill:lightGrenade',padrao[6],padrao[7]];
    const eraPadrao = barraSalva.every((id,i) =>
      id === padrao[i] || (id === null && i >= 1 && i <= 5));
    const eraPadraoAnterior = barraSalva.every((id,i) =>
      id === anterior[i] || (id === null && i >= 1 && i <= 5));
    if (eraPadrao || eraPadraoAnterior) barraSalva.splice(0,8,...padrao);
  }
  if (possuiBarra && vocacao.id !== 'boo' && vocacao.id !== 'piccolo' && saved.barraPersonalizada !== true) {
    // Migra a ordem anterior apenas quando ela corresponde à barra padrão da vocação.
    const vegeta = vocacao.id === 'vegeta';
    const anterior = vegeta
      ? ['skill:heal', 'skill:galick', 'form:auto', null, 'skill:finalFlash', 'item:food', 'item:ki', null]
      : ['skill:heal', 'skill:kame', 'form:auto', 'skill:barrier', 'skill:genki', padrao[6], padrao[7], 'skill:ryuken'];
    const eraPadrao = barraSalva.every((id, i) => id === anterior[i]
      || (vegeta && i === 2 && (id === null || id === 'form:ssj'))
      || (vegeta && i === 4 && id === null)
      || (!vegeta && i === 1 && id === 'skill:superKamehameha'));
    const eraPadraoSemBigBang = vegeta && barraSalva.every((id, i) => id === (i === 2 ? null : padrao[i]));
    if (eraPadraoSemBigBang || (eraPadrao && (vegeta || saved.barraKameManual !== true))) barraSalva.splice(0, 8, ...padrao);
  }
  if (vocacao.id === 'vegeta') {
    const permitidas = new Set(['skill:heal', 'skill:ki', 'skill:galick', 'skill:finalFlash', 'skill:bigBangAttack']);
    for (let i = 0; i < barraSalva.length; i++) {
      const id = barraSalva[i];
      if (id?.startsWith('skill:') && !permitidas.has(id)) barraSalva[i] = null;
    }
  }
  for (let i = 0; i < barraSalva.length; i++) {
    const id = barraSalva[i];
    if (id && !tecnicaDaVocacao(id, vocacao.id)) barraSalva[i] = null;
    if ((id?.startsWith('form:') || ['skill:finalFlash', 'skill:bigBangAttack'].includes(id)) && !tecnicaDaVocacao(id, vocacao.id)) barraSalva[i] = null;
  }
  if (vocacao.id === 'vegeta' && barraSalva[2] === null && !barraSalva.some(id => id?.startsWith('form:'))) {
    // Barras antigas personalizadas usavam a tecla 3 como atalho de transformação.
    barraSalva[2] = 'form:auto';
  }
  // Saves anteriores não tinham este indicador: só uma barra diferente do padrão antigo revela edição manual.
  const barraPersonalizada=saved?.barraPersonalizada===true||(saved?.barraPersonalizada!==false&&Array.isArray(saved?.barraTecnicas)&&barraSalva.some((id,i)=>id!==padrao[i]));
  const barraKameManual=saved?.barraKameManual===true||(saved?.barraKameManual!==false&&Array.isArray(saved?.barraTecnicas)&&!['skill:kame','skill:superKamehameha'].includes(barraSalva[1]));
  const healThreshold = Number.isInteger(saved?.healThreshold) && saved.healThreshold >= 1 && saved.healThreshold <= 100
    ? saved.healThreshold : CURA.limitePadrao;
  const ofereceCuraExtra = tecnicaDaVocacao('skill:'+REGENERACAO_NAMEKUSEIJIN.id,vocacao.id);
  const curaExtraLegada = level>=REGENERACAO_NAMEKUSEIJIN.nivel && saved?.autoHeal !== false;
  const limiteExtraPadrao = Math.round(REGENERACAO_NAMEKUSEIJIN.limiteAuto*100);
  const p = { montaria:montariaValida(saved?.montaria), montariaPreferida:montariaValida(saved?.montariaPreferida)||montariaValida(saved?.montaria)||'nimbus', battlePass:restaurarBattlePass(saved?.battlePass), id, mercadoId: typeof saved?.mercadoId === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(saved.mercadoId) ? saved.mercadoId : id, name: String(name).trim().slice(0, 18) || 'Guerreiro', character:vocacao.personagem,vocacao:vocacao.id, level,
    bonusPremium, entregasPremium, vipAte: 0,
    // Lua de Sangue do jogador (item Lua Cheia): até quando ela vale, salva para não se perder ao reiniciar o servidor.
    luaDeSangueAte: Number.isSafeInteger(saved?.luaDeSangueAte) && saved.luaDeSangueAte > 0 ? saved.luaDeSangueAte : 0,
    levelReal: null, xpReal: null, zeniReal: null, hpReal: null, kiReal: null, godmode: false,
    // Preserve XP saved at the old level cap: it may exceed the former per-level threshold.
    xp: Number.isFinite(Number(saved?.xp)) ? clamp(Number(saved.xp), 0, Number.MAX_SAFE_INTEGER) : 0, stats,
    godmodeOptions: opcoesGodmodeValidas(saved?.godmodeOptions),
    x: PLANETS.terra.spawn.x, y: PLANETS.terra.spawn.y, planet: 'terra', area: null, seguroAte: 0,
    hp: clamp(saved?.hp == null ? stats.hp : Number(saved.hp), 1, stats.hp),
    ki: clamp(saved?.ki == null ? stats.ki : Number(saved.ki), 0, stats.ki),
    zeni: clamp(Number(saved?.zeni ?? 200), 0, 9999999), inventory, equipamentos, kills: Number(saved?.kills) || 0,
    input: { x: 0, y: 0 }, facing: { x: 1, y: 0 }, aim: null, inputAt: now,
    abatesCacador: abatesCacadorDoSave(saved), abatesChefesRarosHunt: abatesChefesRarosDoSave(saved),
    relogioCaca: restaurarRelogioCaca(saved?.relogioCaca), ultimoAbate: -Infinity,
    bestiarioAbates, bestiarioRevisao: 0,
    creditoTreinoChefes: restaurarCreditoTreinoChefes(saved?.creditoTreinoChefes, bestiarioAbates),
    // Pontos de treino da recompensa diária (dia 6), deste personagem.
    creditoTreinoDaily: Number.isSafeInteger(saved?.creditoTreinoDaily) && saved.creditoTreinoDaily > 0 ? saved.creditoTreinoDaily : 0,
    prey: restaurarPrey(saved?.prey, saved?.inventory?.[PREY.card]),
    bosstiario: restaurarBosstiario(saved?.bosstiario),
    bestiarioAcompanhado: idDeFichaBestiarioValido(saved?.bestiarioAcompanhado) ? saved.bestiarioAcompanhado : null,
    treinamento,
    autoAttack: false, autoSkills: false, autoHunt: false, targetId: null,
    // Entrar na Fenda Dimensional no Auto Hunt: escolha do jogador, de propósito fora do save (sempre começa desmarcada).
    autoFenda: false,
    // Aba Consumíveis do Auto Hunt (20/12/2026): itens pagos só gastam com a opção marcada (começa desligada).
    autoPocaoXp: saved?.autoPocaoXp === true, pocaoXpAuto: pocaoXpValida(saved?.pocaoXpAuto) ? saved.pocaoXpAuto : null,
    autoExtensor: saved?.autoExtensor === true, extensorAuto: extensorValido(saved?.extensorAuto) ? saved.extensorAuto : null,
    comidaEscolhida: comidaValida(saved?.comidaEscolhida) ? saved.comidaEscolhida : null,
    comboAutoHunt: validarCombo(saved?.comboAutoHunt, vocacao.id),
    hotkeysConsumiveis:hotkeys,barraPersonalizada,barraKameManual,barraTecnicas:barraSalva,
    lootIgnorado: lootIgnoradoValido(saved?.lootIgnorado), lootVenda: lootIgnoradoValido(saved?.lootVenda), autoVenda: saved?.autoVenda === true, mochilaExpandida: saved?.mochilaExpandida === true,
    deposito: restaurarDeposito(saved?.deposito),
    moving: false, moveTo: null, seedSelected: CONFIG.seedPotencies.includes(saved?.seedSelected) ? saved.seedSelected : 15, foodUntil: Number(saved?.foodUntil) || 0, foodId: CONSUMIVEIS_LOOT[saved?.foodId]?.tipo === 'comida' ? saved.foodId : 'food',
    seedReady: Number(saved?.seedReady) || 0, kiReady: Number(saved?.kiReady) || 0,
    basicReady: 0, shotReady: 0, kameReady: 0, galickReady: 0, chocolateBeamReady: 0, finalFlashReady: 0, bigBangAttackReady: 0, superKameReady: 0, ryukenReady: 0, dashReady: 0, dashUntil: 0, charge: null,
    healReady: Number.isFinite(saved?.healReady) ? Math.max(0, saved.healReady) : 0,
    autoHeal: saved?.autoHeal !== false,
    healThreshold,
    autoHealExtra: ofereceCuraExtra && (typeof saved?.autoHealExtra === 'boolean' ? saved.autoHealExtra : curaExtraLegada),
    healExtraThreshold: ofereceCuraExtra && Number.isInteger(saved?.healExtraThreshold) && saved.healExtraThreshold >= 1 && saved.healExtraThreshold <= 100
      ? saved.healExtraThreshold : ofereceCuraExtra && curaExtraLegada && saved?.autoHealExtra === undefined
        ? Math.min(healThreshold,limiteExtraPadrao) : limiteExtraPadrao,
    kiThreshold: Number.isInteger(saved?.kiThreshold) && saved.kiThreshold >= 1 && saved.kiThreshold <= 100 ? saved.kiThreshold : 25,
    energyPotionThreshold: Number.isInteger(saved?.energyPotionThreshold) && saved.energyPotionThreshold >= 1 && saved.energyPotionThreshold <= 100 ? saved.energyPotionThreshold : 50,
    seedThreshold: Number.isInteger(saved?.seedThreshold) && saved.seedThreshold >= 1 && saved.seedThreshold <= 100 ? saved.seedThreshold : 30,
    barrierReady: 0, barrierUntil: 0, genkiReady: 0,
    // Forma transitória única; o alias mantém os consumidores antigos de SSJ compatíveis.
    forma: 'base', formaAte: 0, get transformed() { return ['ssj', 'ssj2', 'ssj3', 'majin', 'ssj4', 'ssjGod', 'ssjBlue', 'ultraEgo', 'gogeta', 'vegito'].includes(this.forma) || (this.vocacao === 'boo' && FORMAS_BOO.some(f => f.forma === this.forma)) || (this.vocacao === 'piccolo' && FORMAS_PICCOLO.some(f => f.forma === this.forma)); },
    set transformed(ativa) { this.forma = ativa ? 'ssj' : 'base'; },
    respawnAt: 0, connected: true, autoFood: saved?.autoFood !== false, autoKi: saved?.autoKi === true, autoEnergyPotion: saved?.autoEnergyPotion === true, autoSeed: saved?.autoSeed === true,
    // TODO (dev): jogador NOVO (sem preferências salvas) começa com a música DESLIGADA, só pra facilitar o teste.
    // Depois, restringir isso ao ambiente de desenvolvimento (voltar ao padrão com música ligada em produção). Ver memória "onde paramos".
    placarDuelo:restaurarPlacarDuelo(saved?.placarDuelo),
    correioResgatadas:(Array.isArray(saved?.correioResgatadas)?saved.correioResgatadas:[]).filter(id=>typeof id==='string'&&id.length<=120),preferencias:preferenciasValidas(saved?.preferencias??{musicaAtiva:false}),sagaCell:restaurarSagaCell(saved?.sagaCell),sagaAndroides:restaurarSagaAndroides(saved?.sagaAndroides,saved?.missoes),chefesFloresta:restaurarChefesFloresta(saved?.chefesFloresta),proficiencia,missoes:restaurarMissoes(saved?.missoes),
    novidades: restaurarNovidades(saved?.novidades),
    lastBagNotice: -Infinity, bossKills: Number(saved?.bossKills) || 0 };
  importarAbatesBoss(p);
  // Layout dos espaços da mochila: restaura o do save (sanitizado em reconciliarSlots) ou gera o padrão.
  p.slots = Array.isArray(saved?.slots)
    ? saved.slots.map(slot => slot?.item === 'crystal' ? { ...slot, item: 'cristal-azul' } : slot)
    : slotsPadrao(inventory, slotsDaMochila(p));
  reconciliarSlots(p);
  atualizarCapacidade(p);
  p.skin = vocacao.id === 'goku' && saved?.skin === 'natalino' ? 'natalino' : 'base';
  if (saved?.godmode != null ? !!saved.godmode : GODMODE) aplicarGodmode(p, true);
  atualizarBarraPadrao(p);
  return p;
}

// Campos persistidos no save do servidor.
export function exportPlayer(p) {
  return { schema: SAVE_SCHEMA, skin:p.skin, montaria:montariaValida(p.montaria), montariaPreferida:montariaValida(p.montariaPreferida)||'nimbus', battlePass:restaurarBattlePass(p.battlePass), mercadoId:p.mercadoId,character:p.character,vocacao:p.vocacao, name: p.name, level: p.godmode && p.levelReal != null ? p.levelReal : p.level, xp: p.godmode && p.xpReal != null ? p.xpReal : p.xp, x: p.x, y: p.y,
    hp: p.godmode && p.hpReal != null ? p.hpReal : p.hp, ki: p.godmode && p.kiReal != null ? p.kiReal : p.ki,
    zeni: p.godmode && p.zeniReal != null ? p.zeniReal : p.zeni, godmode: p.godmode, godmodeOptions:opcoesGodmodeValidas(p.godmodeOptions),
    abatesCacador: p.abatesCacador, abatesChefesRarosHunt:p.abatesChefesRarosHunt,
    relogioCaca: structuredClone(p.relogioCaca),
    bestiarioAbates: { ...p.bestiarioAbates }, creditoTreinoChefes:p.creditoTreinoChefes, creditoTreinoDaily:p.creditoTreinoDaily, prey:structuredClone(p.prey),
    bosstiario:restaurarBosstiario(p.bosstiario),
    bestiarioAcompanhado: p.bestiarioAcompanhado,
    treinamento: restaurarTreinamento(p.treinamento),
    placarDuelo:restaurarPlacarDuelo(p.placarDuelo),
    correioResgatadas:[...p.correioResgatadas],preferencias:preferenciasValidas(p.preferencias),missoes:structuredClone(p.missoes),sagaCell:structuredClone(p.sagaCell),sagaAndroides:structuredClone(p.sagaAndroides),chefesFloresta:structuredClone(p.chefesFloresta),proficiencia:structuredClone(p.godmode && p.proficienciaReal ? p.proficienciaReal : p.proficiencia),
    novidades: restaurarNovidades(p.novidades),
    bonusPremium: restaurarBonusPremium(p.bonusPremium), entregasPremium: { ...p.entregasPremium },
    lootIgnorado: lootIgnoradoValido(p.lootIgnorado), lootVenda: lootIgnoradoValido(p.lootVenda), autoVenda: p.autoVenda === true, mochilaExpandida: p.mochilaExpandida === true,
    deposito: exportarDeposito(p.deposito),
    hotkeysConsumiveis:hotkeysConsumiveisValidas(p.hotkeysConsumiveis,p.seedSelected),barraPersonalizada:!!p.barraPersonalizada,barraKameManual:!!p.barraKameManual,barraTecnicas:barraValida(p.barraTecnicas),inventory: p.inventory, equipamentos: { ...p.equipamentos }, setInicialProcessado: true, slots: p.slots, kills: p.kills, bossKills: p.bossKills,
    luaDeSangueAte: p.luaDeSangueAte || 0, foodUntil: p.foodUntil, foodId: p.foodId, seedReady: p.seedReady, kiReady: p.kiReady,
    autoPocaoXp: p.autoPocaoXp, pocaoXpAuto: p.pocaoXpAuto, autoExtensor: p.autoExtensor, extensorAuto: p.extensorAuto, comidaEscolhida: p.comidaEscolhida,
    healReady: p.healReady, autoHeal: p.autoHeal, healThreshold: p.healThreshold,
    autoHealExtra: p.autoHealExtra, healExtraThreshold: p.healExtraThreshold,
    kiThreshold: p.kiThreshold, energyPotionThreshold: p.energyPotionThreshold, seedThreshold: p.seedThreshold, seedSelected: p.seedSelected,
    autoFood: p.autoFood, autoKi: p.autoKi, autoEnergyPotion: p.autoEnergyPotion, autoSeed: p.autoSeed, comboAutoHunt: p.comboAutoHunt };
}
