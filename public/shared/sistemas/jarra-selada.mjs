// Jarra Selada (pedido de 19/12/2026): selar fragmentos no Dr. Brief e conferir onde a jarra pode ser aberta.
// O chefe nasce e a luta acaba em game.mjs (abrirJarraSelada, sairDaSalaSelo e sincronizarSalasSelo).
import { JARRA_SELADA } from './jarra-selada-config.mjs';
import { drBriefPerto, saldoZeniForja, debitarZeni } from './forja.mjs';
import { mochilaComporta, reconciliarSlots } from '../nucleo/characters.mjs';
import { ZONES } from '../nucleo/config.mjs';

export { JARRA_SELADA };

function mexer(p, id, delta) {
  const total = (p.inventory[id] ?? 0) + delta;
  if (total > 0) p.inventory[id] = total; else delete p.inventory[id];
}

// Dr. Brief: Fragmentos + zeni viram jarras (1 a 10 por vez).
export function selarJarra(p, { quantidade = 1 } = {}) {
  const falha = reason => ({ ok: false, reason });
  if (!p.connected || p.hp <= 0) return falha('Personagem indisponível.');
  if (!drBriefPerto(p)) return falha('Fale com o Dr. Brief na Corporação Cápsula para selar uma jarra.');
  if (!Number.isSafeInteger(quantidade) || quantidade < 1 || quantidade > 10) return falha('Quantidade inválida.');
  const fragmentos = JARRA_SELADA.fragmentosPorJarra * quantidade, zeni = JARRA_SELADA.zeniPorJarra * quantidade;
  if ((p.inventory[JARRA_SELADA.fragmento] ?? 0) < fragmentos)
    return falha('Faltam Fragmentos de Selo: cada jarra precisa de ' + JARRA_SELADA.fragmentosPorJarra + '.');
  if (saldoZeniForja(p) < zeni) return falha('Zeni insuficiente para selar a jarra.');
  if (!mochilaComporta(p, { [JARRA_SELADA.jarra]: quantidade }, { [JARRA_SELADA.fragmento]: fragmentos }))
    return falha('Libere espaço ou capacidade na mochila para a jarra.');
  debitarZeni(p, zeni);
  mexer(p, JARRA_SELADA.fragmento, -fragmentos);
  mexer(p, JARRA_SELADA.jarra, quantidade);
  p.slots = reconciliarSlots(p);
  return { ok: true, quantidade, custo: zeni, fragmentos,
    mensagem: quantidade === 1 ? 'O Dr. Brief selou uma Jarra Selada.' : 'O Dr. Brief selou ' + quantidade + ' Jarras Seladas.' };
}

// Onde a jarra abre (pedido de 19/12/2026): numa zona segura (Depot da Terra, vila ou o quadrado de chegada de uma hunt). Quem abre
// vai para a Sala do Selo, uma cópia só sua com o cenário da Sala de Treino, e volta ao mesmo ponto no fim da luta.
export function motivoSemJarra(p, { naZonaSegura }) {
  if (!p.connected || p.hp <= 0) return 'Personagem indisponível.';
  if ((p.inventory[JARRA_SELADA.jarra] ?? 0) < 1) return 'Você não tem uma Jarra Selada.';
  if (p.salaTreino || p.salaSelo || p.dueloId) return 'Saia desta sala antes de abrir outra jarra.';
  if (!naZonaSegura) return 'Abra a jarra numa zona segura: Depot da Terra, vila ou o quadrado de chegada de uma hunt.';
  return null;
}

// Força do Rei Piccolo (pedido de 19/12/2026): a da hunt indicada para o nível de quem abre (a de maior nível inicial
// que ele já alcança). Assim um nível alto não enfrenta um chefe fraco. O Vale da Cachoeira (1–10) fica de fora: a escala
// dele é outra; abaixo do nível 10 vale a primeira hunt depois dele.
const HUNTS_DA_FORCA = ZONES.filter(z => !z.segura && z.nivel && z.nivel[0] > 1).sort((a, b) => a.nivel[0] - b.nivel[0]);
export function huntDaForca(nivel) {
  return [...HUNTS_DA_FORCA].reverse().find(z => z.nivel[0] <= nivel) ?? HUNTS_DA_FORCA[0];
}
