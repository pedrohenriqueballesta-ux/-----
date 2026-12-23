// Lua de Sangue nos Campos de Lava (ideia de 22/12/2026, feita por etapas).
// Fora dela a lava da hunt fica adormecida (crosta escura) e os vulcões apagados; durante ela a lava acende, a tela fica
// vermelha e caem brasas e cinzas.
// Decidido: dura 2 horas; o evento automático vem a cada fase da lua (29,53 dias / 4 ≈ 7 dias e 9 horas) e vale para todos;
// o item Lua Cheia (forja: 100 cristais azuis, esmeralda e vermelhos) ativa só na hunt de quem usou e soma +2 h se já ativa.
// Decidido: na Lua, Oozaru, Oozaru Guerreiro e o chefe Oozaru Dourado ficam 2× mais fortes (vida e ataque), dão 50% a mais de XP e ganham aura
// vermelha; o influenciado da Fenda que aparecer na Lua soma as duas forças (vida 3×2 = 6×, ataque 2×2 = 4×) e as duas auras.
// Feito: etapa 1 (lava adormecida, clima e o comando de teste /lua no dev local), etapa 2 (força, XP e aura dos Oozarus) e
// etapa 3 (Lua de Sangue automática para todos, a cada 7 dias e 9 horas, com aviso 15 minutos antes, no começo e no fim).
// Etapa 4: o Oozaru da Lua (inclusive o chefe) deixa cair as peças do conjunto do Goku (LUA_DE_SANGUE.drops); o drop
// de sempre do chefe (Armadura do Goku) continua valendo fora da Lua.
// Etapa 5: o item Lua Cheia (LUA_DE_SANGUE.item; forja e uso em lua-cheia.mjs). O tempo da Lua de cada jogador é salvo.
// Falta: a Lua de Sangue Cheia (a cada 29 dias uma das quatro é mais
// especial; os detalhes ainda serão decididos).
export const LUA_DE_SANGUE = Object.freeze({
  area: 'vegeta-lava',
  duracaoMs: 2 * 3600_000,
  mobs: Object.freeze(['oozaru', 'oozaruGuerreiro', 'oozaruDourado']),
  vida: 2, ataque: 2, xp: 1.5,
  // Ciclo automático: uma por fase da lua. A primeira nasce em ancora e as outras a cada cicloMs, então uma
  // reinicialização do servidor nunca muda o horário. Como 7 d 9 h não fecha em dia inteiro, o horário anda 9 horas a
  // cada Lua (21h, 6h, 15h, 0h, 9h, 18h, 3h, 12h no horário de Brasília) e repete a cada 8 Luas.
  cicloMs: (7 * 24 + 9) * 3600_000,
  ancora: Date.UTC(2026, 11, 26, 0, 0),   // PROVISÓRIO: 25/12/2026 às 21h de Brasília
  avisoAntesMs: 15 * 60_000,
  // Drops do conjunto do Goku nos Oozarus da Lua (decidido: todas as peças, inclusive no mob comum). Chance por abate, por
  // peça, com os bônus de loot de sempre. Decidido (23/12/2026): bem difícil, no ritmo do Oozaru Dourado (Raro, 1,5% por hora
  // de caça, ~67 h em média): cada peça cai em média a cada ~50/67/100 h de caça sob a Lua (estimando ~250 abates/h).
  drops: Object.freeze([
    Object.freeze({ item: 'botas-goku', chance: .00008 }),
    Object.freeze({ item: 'gi-goku', chance: .00006 }),
    Object.freeze({ item: 'calca-goku', chance: .00004 }),
  ]),
  // Item Lua Cheia (etapa 5): o Dr. Brief forja com 100 de cada cristal (decidido) + zeni (decidido cobrar; valor
  // PROVISÓRIO). Usado na zona segura dos Campos de Lava, liga a Lua só para quem usou (a cópia da hunt dele) ou soma
  // +2 horas se ela já estiver valendo. O item é gasto: para usar de novo, forja outro.
  item: 'lua-cheia',
  receita: Object.freeze({ 'cristal-azul': 100, 'cristal-esmeralda': 100, 'cristal-vermelho': 100 }),
  zeniPorLua: 20000,
});

// Lua de Sangue automática (de todos): quanto falta para ela acabar (0 se não está valendo) e quando nasce a próxima.
export function luaDeSangueGlobal(agora) {
  const { ancora, cicloMs, duracaoMs } = LUA_DE_SANGUE;
  if (agora < ancora) return { restante: 0, proxima: ancora };
  const n = Math.floor((agora - ancora) / cicloMs), inicio = ancora + n * cicloMs;
  return { restante: Math.max(0, inicio + duracaoMs - agora), proxima: inicio + cicloMs };
}

// Quanto falta da Lua de Sangue para o jogador: a dele (item Lua Cheia, ou /lua no teste) ou a de todos, a que acabar
// mais tarde. `global` é o que sobra da Lua de todos (Game.luaGlobalRestante); fora do servidor fica 0.
export const luaDeSangueRestante = (p, agora, global = 0) => Math.max(0, (p?.luaDeSangueAte ?? 0) - agora, global);
export const luaDeSangueAtiva = (p, agora, global = 0) => luaDeSangueRestante(p, agora, global) > 0;
export const mobDaLuaDeSangue = m => m?.area === LUA_DE_SANGUE.area && LUA_DE_SANGUE.mobs.includes(m.type);

// Liga ou desliga a força da Lua num mob, guardando os valores sem a Lua para voltar sem erro de arredondamento.
// A vida atual acompanha na mesma proporção (o mob ferido continua com a mesma fração da barra).
export function aplicarLuaDeSangue(m, ativa) {
  if (Boolean(m.luaDeSangue) === ativa) return false;
  const fracao = m.maxHp > 0 ? m.hp / m.maxHp : 1;
  if (ativa) {
    m.semLua = { maxHp: m.maxHp, attack: m.attack };
    m.maxHp = Math.round(m.maxHp * LUA_DE_SANGUE.vida); m.attack = m.attack * LUA_DE_SANGUE.ataque; m.luaDeSangue = true;
  } else {
    const base = m.semLua ?? { maxHp: Math.round(m.maxHp / LUA_DE_SANGUE.vida), attack: m.attack / LUA_DE_SANGUE.ataque };
    m.maxHp = base.maxHp; m.attack = base.attack; m.luaDeSangue = false; m.semLua = null;
  }
  if (m.hp > 0) m.hp = Math.max(1, Math.round(m.maxHp * fracao));
  return true;
}

// Comando de teste: liga por 2 horas ou desliga.
export function alternarLuaDeSangueTeste(p, agora) {
  p.luaDeSangueAte = luaDeSangueAtiva(p, agora) ? 0 : agora + LUA_DE_SANGUE.duracaoMs;
  return luaDeSangueAtiva(p, agora);
}
