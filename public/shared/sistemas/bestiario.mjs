import { PLANETS, areaPorId } from '../nucleo/config.mjs';
import { mobStats, janelaRenascimento, TIPOS_CHEFE } from '../nucleo/enemies.mjs';
import { CATEGORIA_DO_CHEFE, CATEGORIAS_CHEFE } from './sorteio-chefes.mjs';
import { chaveBestiario, metaDrops, abatesDeChefeUnico } from './progresso-bestiario.mjs';
import { SOCA_E_ATIRA } from '../nucleo/game.mjs';
import { NOVOS_ITENS, dropsEspecificos } from './catalogo-itens.mjs';
import { RECOMPENSAS_MOBS, faixaZeniMob, fracaoCristalAzul } from './recompensas-mobs.mjs';
import { CHEFES_TASK } from './chefes-task.mjs';
import { chefeDoCatalogo } from './bosstiario.mjs';
import { JARRA_SELADA } from './jarra-selada-config.mjs';
import { PASSAGEM_INFERNAL } from './passagem-infernal-config.mjs';
import { CHEFE_INFERNAL } from './saga-androides.mjs';
import { huntInstanciada } from '../mundo/instancias.mjs';
import { huntDaForca } from './jarra-selada.mjs';
import { marcosDaEspecie, progressoPorEspecie } from '../tecnicas/treinamento.mjs';

// Usa as espécies cadastradas no mundo, inclusive os chefes que ainda não nasceram.
// Atributos vêm da ficha base, nunca da vida/dano temporário do mob em combate.
export function criarBestiario(inimigos) {
  const vistos = new Set();
  return [...inimigos].filter(m => {
    const id = chaveBestiario(m);
    if (!areaPorId(m.area) || vistos.has(id)) return false;
    vistos.add(id); return true;
  }).map(m => {
    const z = areaPorId(m.area), atributos = mobStats(m.type, m.area), raro = Boolean(m.raro);
    const fracaoCristal = fracaoCristalAzul(m.type);
    const respawn = janelaRenascimento(m.type, m.area);
    const chefeDeTask = CHEFES_TASK.some(c => c.type === m.type && c.area === m.area) || ['taoCyborg', 'c17Infernal'].includes(m.type);
    const jarra = m.type === JARRA_SELADA.chefe;
    const categoria = jarra ? 'Chefe da Jarra Selada' : chefeDeTask ? 'Chefe de task' : raro ? 'Chefe raro' : TIPOS_CHEFE.has(m.type) ? 'Subchefe' : 'Comum';
    const ataques = jarra ? 'Corpo a corpo, projéteis de Ki TARGET e o Selo (Mafuba): paralisa quem fica no círculo' : m.type === 'neva' ? 'Magia da mão de curto alcance e rajada de Ki TARGET' : m.type === 'freezaBoss' ? 'Death Beam; Supernova na forma de nave' : m.type === 'oozaruDourado' ? 'Pancada em área e bola de energia negra' : m.type === 'subboss' ? 'Golpe em área' : SOCA_E_ATIRA.has(m.type) || m.type === 'veterano' ? 'Corpo a corpo e projéteis de Ki TARGET' : 'Corpo a corpo';
    // Rei Piccolo da Jarra Selada: sem lugar fixo (aparece na Sala do Selo de quem abre a jarra); `m.area` é só a hunt
    // que dá a força dele (ver fichaDaJarra), por isso sem planeta.
    return { id:chaveBestiario(m), chefe:chefeDoCatalogo(m), abatesParaDrops:metaDrops(m), tipo:m.type, nome:atributos.name, area:m.area,
      local:jarra ? 'Sala do Selo (Jarra Selada)' : z.name, planeta:jarra ? null : z.planet, nomePlaneta:jarra ? null : PLANETS[z.planet].name, nivel:atributos.level, recomendado:[...z.nivel], categoria, raro,
      hp:atributos.hp, ataque:atributos.attack, defesa:atributos.defesa, xp:atributos.xp, velocidade:atributos.speed,
      agressivo:atributos.agressivo, aggro:atributos.aggro, perseguicao:atributos.perseguicao, ataques,
      // Chefe por tempo: não renasce sozinho, sai no sorteio da hora de caça (Pedro, 10/12/2026).
      ...(jarra ? { renascimento:null, aparece:'Ao abrir uma Jarra Selada numa zona segura' } : CATEGORIA_DO_CHEFE[m.type] ? { renascimento:null, aparecimento:{ categoria:CATEGORIAS_CHEFE[CATEGORIA_DO_CHEFE[m.type]].nome, chance:CATEGORIAS_CHEFE[CATEGORIA_DO_CHEFE[m.type]].chance } }
        : chefeDeTask ? { renascimento:null, chefeDeTask } : { renascimento:[respawn.minimo, respawn.maximo] }),
      zeni:faixaZeniMob(atributos.level, raro),
      drops:[{item:'cristal-azul',nome:NOVOS_ITENS['cristal-azul'].nome,fracaoLoot:fracaoCristal},
        ...(jarra ? [] : [{item:'seed15',nome:'Semente dos Deuses 15%',chance:RECOMPENSAS_MOBS.chanceSemente15}]),
        // Jarra Selada (19/12/2026): todo mob comum de hunt.
        ...(!raro && !TIPOS_CHEFE.has(m.type) && huntInstanciada(m.area) ? [{item:JARRA_SELADA.fragmento,nome:NOVOS_ITENS[JARRA_SELADA.fragmento].nome,chance:JARRA_SELADA.chanceFragmento}] : []),
        // Passagem Infernal (20/12/2026): o C17 Infernal da task deixa cair o Fragmento do Inferno.
        ...(m.type === CHEFE_INFERNAL.type ? [{item:PASSAGEM_INFERNAL.fragmento,nome:NOVOS_ITENS[PASSAGEM_INFERNAL.fragmento].nome,chance:PASSAGEM_INFERNAL.chanceFragmento}] : []),
        ...dropsEspecificos(m.type)],
      observacoes:[...(jarra ? ['Tem a força da hunt indicada para o seu nível: os atributos e a faixa mostrados são os que você enfrentaria agora.'] : []),...(atributos.projetil ? ['Projétil TARGET: segue o jogador e acerta enquanto o alvo estiver vivo e válido. Safe zones e troca de área cancelam o ataque.'] : []),...(raro && !jarra ? ['Chefe raro: a faixa recomendada é da hunt. Pode exigir grupo, equipamento e nível superior.'] : []),
        ...(atributos.nave ? ['Ao chegar a 40% do HP, Freeza entra na nave: ataque ×1,35, defesa ×1,25 e velocidade ×0,8.'] : [])]
    };
  }).sort((a,b) => a.recomendado[0]-b.recomendado[0] || Number(a.raro)-Number(b.raro) || a.nome.localeCompare(b.nome,'pt-BR'));
}

export function fichaBestiario(ficha, abates, progresso) {
  const { id, tipo, nome, local, planeta, nomePlaneta, recomendado, abatesParaDrops, drops, ...atributos } = ficha;
  const resumo = { id, tipo, nome, local, planeta, nomePlaneta, recomendado, abatesParaDrops, abates, progresso };
  if (!abates) return resumo;
  return { ...resumo, ...atributos, ...(abates >= abatesParaDrops ? { drops } : {}) };
}

// Ficha do Rei Piccolo da Jarra Selada (21/12/2026): ele não mora em hunt nenhuma, então não entra no catálogo montado com
// os mobs do mundo. A ficha usa a força da hunt indicada para o nível de quem consulta (a mesma da Sala do Selo).
const fichasDaJarra = new Map();
export function fichaDaJarra(nivel) {
  const area = huntDaForca(nivel).id;
  if (!fichasDaJarra.has(area)) fichasDaJarra.set(area, criarBestiario([{ type:JARRA_SELADA.chefe, area, raro:true }])[0]);
  return fichasDaJarra.get(area);
}

export function bestiarioDoPersonagem(catalogo, p, especies = progressoPorEspecie(p.bestiarioAbates)) {
  return catalogo.map(ficha => {
    const abates = Math.max(p.bestiarioAbates[ficha.id] ?? 0, abatesDeChefeUnico(p, ficha.id));
    return fichaBestiario(ficha, abates, marcosDaEspecie(Math.max(abates, especies.get(ficha.tipo) ?? 0)));
  });
}

export function acompanhamentoBestiario(ficha, p, especies = progressoPorEspecie(p.bestiarioAbates)) {
  const { id, tipo, nome, nomePlaneta, local } = ficha;
  const abates = Math.max(especies.get(tipo) ?? 0, abatesDeChefeUnico(p, id));
  return { id, tipo, nome, nomePlaneta, local, progresso: marcosDaEspecie(abates) };
}
