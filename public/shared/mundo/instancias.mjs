// Hunts instanciadas (Pedro, 10/12/2026): cada jogador caça numa cópia só dele da hunt, com mobs próprios (o quadrado de
// chegada faz parte da cópia). Ninguém entra na cópia de outro jogador, por enquanto.
// Cidades (Pedro, 10/12/2026): Terra, Vila Namekiana, Cidade dos Saiyajins e Clareira do Centro (as áreas seguras do
// mapa e a Terra; as salas individuais — Treino, Selo, Infernal — ficam de fora) viram instâncias compartilhadas de até 150 jogadores. Cada chegada vai para a mais cheia com vaga; o número da
// instância não aparece. Dois jogadores na mesma cidade se juntam por pedido de encontro (o outro aceita em até 1 min).
import { areaDaArenaDuelo, areaDaSalaSelo, areaDaSalaTreino, areaPorId } from '../nucleo/config.mjs';

export const INSTANCIA_HUNT = Object.freeze({
  guarda: 5 * 60   // segundos que a cópia fica guardada depois que o jogador sai (volta e encontra tudo como deixou)
});

export const INSTANCIA_CIDADE = Object.freeze({
  vagas: 150,          // jogadores por instância de cidade
  prazoEncontro: 60    // segundos para aceitar um pedido de encontro
});
// Chave da cidade (planeta + área; a Terra não tem área).
export const lugarCidade = p => p.planet + '|' + (p.area || '');
// Lugar que vira instância de cidade: a Terra (sem área) e as áreas seguras do mapa, menos as salas individuais.
export function cidadeInstanciada(p) {
  if (!p) return false;
  if (!p.area) return p.planet === 'terra';
  if (areaDaSalaTreino(p.area) || areaDaSalaSelo(p.area)) return false;
  return Boolean(areaPorId(p.area)?.segura);
}

// Toda área de hunt (não segura) é instanciada.
// Guardado por área: a pergunta é feita muitas vezes por tick (mesmoLugar).
const cache = new Map();
export function huntInstanciada(area) {
  if (!area || areaDaSalaTreino(area) || areaDaSalaSelo(area) || areaDaArenaDuelo(area)) return false;
  let sim = cache.get(area);
  if (sim === undefined) { const z = areaPorId(area); sim = Boolean(z && !z.segura); cache.set(area, sim); }
  return sim;
}

// Chave da cópia de um jogador numa hunt.
export const chaveInstancia = (jogadorId, area) => jogadorId + '|' + area;

// As salas lógicas compartilham o processo e os moldes do mapa. As entradas continuam
// sendo autorizadas pelos portais, pelo encontro entre jogadores ou pelo evento.
export class RegistroInstancias {
  constructor(vagas=INSTANCIA_CIDADE.vagas) {
    if(!Number.isSafeInteger(vagas)||vagas<2||vagas>1000)throw Error('Capacidade provisória de cidade inválida.');
    this.vagas=vagas;
    this.cidades=new Map();
    this.hunts=new Map();
    this.moldes=new Map();
  }

  cidade(lugar) {
    if(!this.cidades.has(lugar))this.cidades.set(lugar,new Map());
    return this.cidades.get(lugar);
  }

  metricas() {
    let canais=0, membros=0, mobsEmHunts=0, huntsGuardadas=0;
    for(const mapa of this.cidades.values())for(const canal of mapa.values()){canais++;membros+=canal.size;}
    for(const h of this.hunts.values()){mobsEmHunts+=h.mobs.size;if(h.saiuEm!==null)huntsGuardadas++;}
    return {canais,membros,hunts:this.hunts.size,huntsGuardadas,mobsEmHunts,vagasPorCanal:this.vagas};
  }
}
