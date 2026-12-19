// Hunts instanciadas (Pedro, 10/12/2026): cada jogador caça numa cópia só dele da hunt, com mobs próprios (o quadrado de
// chegada faz parte da cópia). Cidades e vilas (áreas seguras e a Terra) continuam compartilhadas — viram instâncias de
// até 150 jogadores numa etapa seguinte. Ninguém entra na cópia de outro jogador, por enquanto.
import { areaDaSalaSelo, areaDaSalaTreino, areaPorId } from '../nucleo/config.mjs';

export const INSTANCIA_HUNT = Object.freeze({
  guarda: 5 * 60   // segundos que a cópia fica guardada depois que o jogador sai (volta e encontra tudo como deixou)
});

// Toda área de hunt (não segura) é instanciada.
// Guardado por área: a pergunta é feita muitas vezes por tick (mesmoLugar).
const cache = new Map();
export function huntInstanciada(area) {
  if (!area || areaDaSalaTreino(area) || areaDaSalaSelo(area)) return false;
  let sim = cache.get(area);
  if (sim === undefined) { const z = areaPorId(area); sim = Boolean(z && !z.segura); cache.set(area, sim); }
  return sim;
}

// Chave da cópia de um jogador numa hunt.
export const chaveInstancia = (jogadorId, area) => jogadorId + '|' + area;
