// Floresta do Sudeste (Pedro, 04/12/2026): mobs comuns Tao Pai Pai, Tenshinhan e Chaos e três chefes.
//   1. Tao Pai Pai Cyborg BOSS: chefe pessoal liberado pela task. Depois da primeira vitória ele volta a cada 2.500 abates.
//   2. Tenshinhan BOSS: chefe raro do mundo, num ponto sorteado da Floresta, com respawn por tempo (o de chefe raro,
//      45–90 min, PROVISÓRIO: Pedro vai definir no balanceamento).
//   3. Mestre Tsuru BOSS: chefe final da hunt, PESSOAL. Só aparece para quem venceu o Cyborg e o Tenshinhan; vencido o
//      Tsuru, as duas vitórias zeram e é preciso vencer os dois de novo para ele voltar (força ficar na hunt).
// Os chefes pessoais seguem o padrão das sagas (campo `dono` do mob, Game.sincronizarChefesPessoais).
// QUANTIDADES E NÚMEROS SÃO PROVISÓRIOS.
export const AREA_FLORESTA = 'terra-floresta';
export const TAOS_POR_CYBORG = 2500;
export const CHEFE_CYBORG = Object.freeze({ type: 'taoCyborg', area: AREA_FLORESTA, distancia: 240 });
export const CHEFE_TSURU = Object.freeze({ type: 'mestreTsuru', area: AREA_FLORESTA, distancia: 300 });
export const CHEFE_TENSHINHAN = 'tenshinhanBoss';
// Especial de cada chefe (folha 5 do Pedro, 04/12/2026), no mesmo sistema dos chefes dos Androides: aviso curto com a pose
// do golpe e, ao soltar, o projétil PERSEGUE o alvo e acerta (golpe de chefe é target). Números PROVISÓRIOS.
export const ESPECIAIS_FLORESTA = Object.freeze({
  taoCyborg: Object.freeze({ golpe: 'superDodonpa', visual: 'superDodonpa', alcance: 520, aviso: 0.7, recarga: 8, dano: 2.0, velocidade: 540 }),
  tenshinhanBoss: Object.freeze({ golpe: 'kikoho', visual: 'kikoho', alcance: 520, aviso: 0.9, recarga: 9, dano: 2.2, velocidade: 420 }),
  mestreTsuru: Object.freeze({ golpe: 'dodonpaTsuru', visual: 'dodonpaTsuru', alcance: 560, aviso: 0.6, recarga: 7, dano: 2.4, velocidade: 640 })
});

const inteiro = n => Number.isSafeInteger(n) && n >= 0 ? n : 0;
export function restaurarChefesFloresta(v) {
  return { taos: Math.min(inteiro(v?.taos), TAOS_POR_CYBORG), cyborg: v?.cyborg === true, tenshinhan: v?.tenshinhan === true,
    cyborgVencido: v?.cyborgVencido === true || v?.cyborg === true || inteiro(v?.tsuruVencidos) > 0,
    tsuruVencidos: Math.min(inteiro(v?.tsuruVencidos), 1e6) };
}
const cyborgPendente = (s, objetivoCumprido) => s.cyborgVencido ? s.taos >= TAOS_POR_CYBORG : objetivoCumprido;
const tsuruLiberado = s => s.cyborg && s.tenshinhan;

// Chefes pessoais da Floresta que o personagem deve encontrar agora.
export function chefesFlorestaPendentes(p, objetivoCumprido) {
  const s = p.chefesFloresta; if (!s) return [];
  return [cyborgPendente(s, objetivoCumprido) && CHEFE_CYBORG, tsuruLiberado(s) && CHEFE_TSURU].filter(Boolean);
}

const faltaTsuru = s => s.cyborg && s.tenshinhan ? ' O Mestre Tsuru veio atrás de você na Floresta do Sudeste!'
  : s.cyborg ? ' Vença também o Tenshinhan BOSS para enfrentar o Mestre Tsuru.'
  : ' Vença também o Tao Pai Pai Cyborg BOSS para enfrentar o Mestre Tsuru.';

// Abate feito pelo personagem (o chefe invocado pelo God Mode não chega aqui). Devolve um aviso quando algo mudou.
export function registrarAbateFloresta(p, mob, objetivoCumprido) {
  const s = p.chefesFloresta; if (!s || (p.godmode && !p.beneficiosDeTeste) || mob.area !== AREA_FLORESTA) return null;
  if (mob.dono === p.id && mob.type === CHEFE_CYBORG.type && cyborgPendente(s, objetivoCumprido)) {
    s.taos = 0; s.cyborg = s.cyborgVencido = true;
    return 'Tao Pai Pai Cyborg derrotado!' + faltaTsuru(s);
  }
  if (!mob.dono && mob.type === CHEFE_TENSHINHAN) {
    if (s.tenshinhan) return null;
    s.tenshinhan = true;
    return 'Tenshinhan BOSS derrotado!' + faltaTsuru(s);
  }
  if (mob.dono === p.id && mob.type === CHEFE_TSURU.type && tsuruLiberado(s)) {
    s.cyborg = false; s.tenshinhan = false; s.tsuruVencidos++;
    return 'Mestre Tsuru derrotado! Para ele voltar, vença de novo o Tao Pai Pai Cyborg e o Tenshinhan.';
  }
  if (!mob.dono && mob.type === 'taoPaiPai' && s.cyborgVencido && !cyborgPendente(s)) {
    s.taos++;
    if (cyborgPendente(s)) return TAOS_POR_CYBORG + ' Tao Pai Pai derrotados! O Tao Pai Pai Cyborg BOSS está vindo atrás de você.';
  }
  return null;
}
