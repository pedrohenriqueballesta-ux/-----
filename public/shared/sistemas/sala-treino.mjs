import { SALA_TREINO, idSalaTreino, lugar } from '../nucleo/config.mjs';

const prontaEm = Object.freeze({ basic:'basicReady', ki:'shotReady', dash:'dashReady', heal:'healReady', barrier:'barrierReady',
  kame:'kameReady', galick:'galickReady', superKamehameha:'superKameReady', genki:'genkiReady' });
const alvos = [[400,365], [540,320], [680,365]];

export function entrarNaSalaTreino(game, p) {
  const retorno = p.area || 'terra';
  const inicio = { x:p.x, y:p.y, hp:p.hp, ki:p.ki };
  const recargas = Object.fromEntries(Object.keys(p).filter(chave => chave.endsWith('Ready')).map(chave => [chave,p[chave]]));
  const destino = lugar(idSalaTreino(p.id));
  game.levar(p, destino);
  p.salaTreino = { retorno, inicio, recargas, ultimoDano:0, danoTotal:0, acertos:0, ultimaTecnica:null };
  p.seguroAte = 0;
  p.barrierStarted = null;
  p.barrierUntil = p.dashUntil = 0;
  for (const [indice,[x,y]] of alvos.entries()) {
    const alvo = game.addMob('melee', x, y, destino.area);
    Object.assign(alvo,{ dono:p.id, teste:true, bonecoTreino:true, name:'Boneco de treino ' + (indice + 1),
      defesa:0, hp:1000000, maxHp:1000000 });
  }
}

export function sairDaSalaTreino(game, p) {
  const sala = p.salaTreino;
  if (!sala) return false;
  for (const [id,mob] of game.mobs) if (mob.bonecoTreino && mob.dono === p.id) game.mobs.delete(id);
  game.projectiles = game.projectiles.filter(projetil => projetil.area !== p.area);
  game.levar(p, lugar(sala.retorno));
  p.hp = Math.min(p.stats.hp, sala.inicio.hp);
  p.ki = Math.min(p.stats.ki, sala.inicio.ki);
  for (const chave of Object.keys(p)) if (chave.endsWith('Ready')) p[chave] = sala.recargas[chave] ?? 0;
  p.barrierStarted = null;
  p.barrierUntil = p.dashUntil = 0;
  p.salaTreino = null;
  return true;
}

export function registrarTecnicaDaSala(p, id, nome, ki) {
  if (!p.salaTreino) return;
  p.salaTreino.ultimaTecnica = { id, nome, ki };
}

export function registrarDanoDaSala(p, dano) {
  if (!p?.salaTreino) return;
  p.salaTreino.ultimoDano = dano;
  p.salaTreino.danoTotal += dano;
  p.salaTreino.acertos++;
}

export function estadoSalaTreino(p, agora) {
  const sala = p.salaTreino;
  if (!sala) return null;
  const tecnica = sala.ultimaTecnica;
  const recarga = tecnica ? Math.max(0, (p[prontaEm[tecnica.id] ?? (tecnica.id + 'Ready')] ?? 0) - agora) : 0;
  return { retorno:sala.retorno, ultimoDano:sala.ultimoDano, danoTotal:sala.danoTotal, acertos:sala.acertos,
    tecnica:tecnica ? { ...tecnica, recarga } : null };
}
