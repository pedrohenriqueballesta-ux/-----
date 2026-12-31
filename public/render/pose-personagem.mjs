import { FINAL_FLASH } from '../shared/tecnicas/final-flash.mjs';

// Quem caiu some inteiro (corpo, sombra, nome e barra de vida), como os monstros (pedido de 30/12/2026).
export const personagemVisivel = p => !p.invisivel && !p.dead;
export function poseCombate(jogador, snapshot, tempo, eventos = snapshot.events || []) {
  const recente = tipo => eventos.find(e => e.playerId === jogador.id && e.type === tipo && (e.forma === undefined || e.forma === jogador.forma) && tempo >= e.at && tempo - e.at < .36);
  const rajada = recente('kiShot'), soco = recente('punch');
  const direcao = evento => evento && { x: evento.dx, y: evento.dy };
  const kamehamehas = snapshot.kamehamehas || [];
  const peloJogador = k => k.owner === jogador.id && !(k.emissor && jogador.moving);
  const kame = kamehamehas.find(k => peloJogador(k) && !k.galick && !k.finalFlash && !k.makankosappo && (!k.impacto || tempo - k.impacto.started < .25));
  const galick = jogador.charge?.galick ? jogador.charge : kamehamehas.find(k => peloJogador(k) && k.galick);
  const finalFlash = jogador.charge?.finalFlash ? { ...jogador.charge, carga: true }
    : kamehamehas.find(k => peloJogador(k) && k.finalFlash && (!k.impacto || tempo - k.impacto.started < FINAL_FLASH.sustentacao));
  const bigBang = jogador.charge?.bigBangAttack ? jogador.charge : jogador.bigBangLancado;
  const cargaMaka = jogador.charge?.makankosappo ? jogador.charge : null;
  const feixeMaka = jogador.vocacao === 'piccolo' ? kamehamehas.find(k => k.owner===jogador.id && k.makankosappo &&
    !jogador.dead && !k.impacto && k.bloqueadoEm==null) : null;
  const maka = cargaMaka || feixeMaka;
  return { ...(maka ? { makankosappo:{started:maka.started,direction:maka.direction,disparado:!cargaMaka} } : {}),
    rajadaStarted: rajada?.at, socoStarted: soco?.at,
    ...(jogador.vocacao === 'piccolo' ? { direcaoRajada: direcao(rajada), direcaoSoco: direcao(soco) } : {}), kameStarted: kame?.started, galick, finalFlash, bigBang };
}

export function progressoDoSoco(inicio, tempo) {
  const decorrido = tempo - inicio;
  return decorrido >= 0 && decorrido < .36 ? decorrido / .36 : null;
}

// Os visuais do perfil partem de uma pose própria, sem estados de combate do mundo.
export function personagemParado({ vocacao, forma = 'base', skin = 'base', transformed = false, montaria = null }) {
  return { vocacao, forma, skin, transformed, montaria, moving: false, dead: false, facing: { x: 0, y: 1 } };
}
