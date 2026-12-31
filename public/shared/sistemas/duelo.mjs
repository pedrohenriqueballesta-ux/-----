// Duelo por convite (30/12/2026): numa cidade, um jogador desafia outro pelo nome; se ele aceita, os dois vão para uma
// arena só deles. Vence quem derrubar o outro, sem limite de tempo, com poções e sementes valendo (decidido). Ninguém
// perde XP nem item, e os dois voltam para onde estavam, com a vida, o Ki e as recargas de antes (o que foi consumido
// na luta foi gasto de verdade). Prazos e pontos de início PROVISÓRIOS.
import { ARENA_DUELO, idArenaDuelo, lugar } from '../nucleo/config.mjs';
import { cidadeInstanciada } from '../mundo/instancias.mjs';

export const DUELO = Object.freeze({
  prazoConvite: 60,        // segundos para aceitar
  contagem: 5,             // segundos parados antes da luta
  resultado: 5,            // segundos vendo o resultado antes de voltar
  semConexao: 15,          // segundos sem conexão até perder
  diferencaAviso: .2       // diferença de nível que gera aviso no convite
});
// Ações que não valem na arena.
const ACOES_BLOQUEADAS = new Set(['godmode', 'godmodeConfig', 'godmodeGrantItem', 'godmodeSpawnBoss', 'abrirJarra', 'usarPassagem', 'usarLuaCheia']);
const CONSUMIVEIS = new Set(['usarConsumivel', 'food', 'seed', 'potion']);
const inteiro = v => Number.isSafeInteger(v) && v > 0 ? v : 0;
export const restaurarPlacarDuelo = v => ({ vitorias: inteiro(v?.vitorias), derrotas: inteiro(v?.derrotas) });
export const niveisDistantes = (a, b) => Math.abs(a - b) > Math.max(a, b) * DUELO.diferencaAviso;

export class Duelos {
  constructor(game) { this.game = game; this.ativos = new Map(); this.pedidos = new Map(); }
  de(p) { return p?.dueloId ? this.ativos.get(p.dueloId) ?? null : null; }
  emLuta(p) { return this.de(p)?.fase === 'luta'; }
  adversario(p) { const d = this.de(p); return d ? this.game.players.get(d.ids[0] === p.id ? d.ids[1] : d.ids[0]) ?? null : null; }
  podemLutar(a, b) { return Boolean(a.dueloId && a.dueloId === b.dueloId && this.emLuta(a)); }

  // Por que este jogador não pode duelar agora (null = pode).
  motivo(p) {
    if (!p?.connected || p.observacaoCriador || p.hp <= 0) return 'não está disponível';
    if (p.dueloId) return 'já está num duelo';
    if (!cidadeInstanciada(p)) return 'não está numa cidade';
    if (p.godmode && p.godmodeOptions?.hpInfinite !== false) return 'está com a vida infinita do God Mode ligada';
    return null;
  }
  bloqueio(p, kind) {
    const d = this.de(p); if (!d) return null;
    if (ACOES_BLOQUEADAS.has(kind)) return 'Isso não vale durante o duelo.';
    return CONSUMIVEIS.has(kind) && d.fase !== 'luta' ? 'Espere o duelo começar.' : null;
  }

  desafiar(p, nome) {
    const g = this.game, procurado = String(nome ?? '').trim().toLocaleLowerCase('pt-BR');
    if (!procurado) return g.reject(p, 'Digite o nome do personagem.');
    const alvo = [...g.players.values()].find(j => j.connected && !j.observacaoCriador && j.name?.toLocaleLowerCase('pt-BR') === procurado);
    if (!alvo) return g.reject(p, 'Ninguém com esse nome está online.');
    if (alvo === p) return g.reject(p, 'Esse é você.');
    const meu = this.motivo(p), dele = this.motivo(alvo);
    if (meu) return g.reject(p, 'Você ' + meu + '.');
    if (dele) return g.reject(p, alvo.name + ' ' + dele + '.');
    let pedidos = this.pedidos.get(alvo.id); if (!pedidos) this.pedidos.set(alvo.id, pedidos = new Map());
    if (pedidos.get(p.id)?.ate > g.time) return g.reject(p, 'Você já desafiou ' + alvo.name + '. Espere a resposta.');
    pedidos.set(p.id, { ate: g.time + DUELO.prazoConvite });
    g.notify(p, 'Desafio enviado para ' + alvo.name + ' (Nv. ' + alvo.level + ').' + (niveisDistantes(p.level, alvo.level) ? ' Atenção: a diferença de nível é grande.' : ''));
    g.notify(alvo, p.name + ' (Nv. ' + p.level + ') desafiou você para um duelo. Responda em até 1 minuto.');
    return { ok: true };
  }
  responder(alvo, deId, aceitar) {
    const g = this.game, pedidos = this.pedidos.get(alvo.id), pedido = pedidos?.get(deId);
    if (!pedido || pedido.ate <= g.time) return g.reject(alvo, 'Esse desafio já expirou.');
    const p = g.players.get(deId);
    if (aceitar) { const meu = this.motivo(alvo); if (meu) return g.reject(alvo, 'Você ' + meu + '.'); }
    pedidos.delete(deId); if (!pedidos.size) this.pedidos.delete(alvo.id);
    if (!aceitar) { if (p?.connected) g.notify(p, alvo.name + ' recusou o duelo.'); return { ok: true }; }
    const dele = this.motivo(p);
    if (dele) return g.reject(alvo, (p?.name ?? 'O outro jogador') + ' ' + dele + '.');
    this.comecar(p, alvo);
    return { ok: true };
  }

  comecar(a, b) {
    const g = this.game, id = g.uid('duelo');
    const d = { id, ids: [a.id, b.id], fase: 'contagem', ate: g.time + DUELO.contagem, vencedor: null, motivo: null, inicio: new Map(),
      valendo: !a.godmode && !b.godmode };   // God Mode é teste: não conta no placar
    this.ativos.set(id, d);
    for (const [i, p] of [a, b].entries()) {
      d.inicio.set(p.id, { planet: p.planet, area: p.area ?? null, x: p.x, y: p.y, hp: p.hp, ki: p.ki,
        recargas: Object.fromEntries(Object.keys(p).filter(k => k.endsWith('Ready')).map(k => [k, p[k]])) });
      this.pedidos.delete(p.id);
      g.levar(p, { ...lugar(idArenaDuelo(id)), chegada: ARENA_DUELO.pontos[i] }, { preservarForma: true });
      p.dueloId = id;
      p.hp = p.stats.hp; p.ki = p.stats.ki; p.seguroAte = 0; p.aim = null;
      p.facing = { x: i ? -1 : 1, y: 0 };
      this.zerarRecargas(p);
    }
    a.targetId = b.id; b.targetId = a.id;
    for (const p of [a, b]) g.notify(p, 'Duelo contra ' + this.adversario(p).name + '! Começa em ' + DUELO.contagem + ' segundos.');
  }
  zerarRecargas(p, recargas = {}) {
    for (const k of Object.keys(p)) if (k.endsWith('Ready')) p[k] = recargas[k] ?? 0;
    p.enfraquecido = p.defesaQuebrada = null; p.barrierStarted = null; p.barrierUntil = p.dashUntil = 0;
  }

  desistir(p) {
    const d = this.de(p);
    if (!d || d.fase === 'fim') return { ok: false, reason: 'Você não está num duelo.' };
    this.derrota(p, 'desistiu');
    return { ok: true };
  }
  // `motivo`: 'morte', 'desistiu' ou 'conexao'. Sem perda de XP nem de item.
  derrota(perdedor, motivo = 'morte') {
    const g = this.game, d = this.de(perdedor);
    if (!d || d.fase === 'fim') return;
    const vencedor = this.adversario(perdedor);
    d.fase = 'fim'; d.motivo = motivo; d.vencedor = vencedor?.id ?? null; d.ate = g.time + DUELO.resultado;
    this.limparArena(d);
    for (const p of [perdedor, vencedor]) if (p) { p.charge = p.ryuken = p.moveTo = p.rota = null; p.autoHunt = false; p.input = { x: 0, y: 0 }; }
    if (perdedor.hp <= 0) { perdedor.transformed = false; perdedor.penalidadeMorte = null; perdedor.respawnAt = d.ate + 60; }   // quem devolve é o fim do duelo
    if (d.valendo && vencedor) { vencedor.placarDuelo.vitorias++; perdedor.placarDuelo.derrotas++; }
  }
  limparArena(d) {
    const g = this.game, area = idArenaDuelo(d.id), fora = e => e.area !== area;
    g.projectiles = g.projectiles.filter(fora); g.kamehamehas = g.kamehamehas.filter(fora); g.genkiCharges = g.genkiCharges.filter(fora);
    for (const mapa of [g.combateBoo.clones, g.combateBoo.efeitos]) for (const [id, e] of mapa) if (!fora(e)) mapa.delete(id);
  }
  // Devolve o jogador ao ponto onde estava ao aceitar.
  devolver(p, d) {
    const g = this.game, inicio = d.inicio.get(p.id), perdeu = d.vencedor !== p.id;
    p.dueloId = null;
    g.levar(p, { ...inicio, chegada: inicio }, { preservarForma: p.hp > 0 });
    p.hp = Math.min(p.stats.hp, inicio.hp); p.ki = Math.min(p.stats.ki, inicio.ki); p.respawnAt = 0;
    this.zerarRecargas(p, inicio.recargas);
    const outro = g.players.get(d.ids.find(id => id !== p.id))?.name ?? 'o adversário';
    g.notify(p, (perdeu ? 'Você perdeu o duelo contra ' : 'Você venceu o duelo contra ') + outro + '. ' + (d.valendo
      ? 'Placar: ' + p.placarDuelo.vitorias + ' vitória(s) e ' + p.placarDuelo.derrotas + ' derrota(s).' : 'Duelo de teste (God Mode): não conta no placar.'));
  }

  sincronizar() {
    const g = this.game;
    for (const [para, pedidos] of this.pedidos) for (const [de, pedido] of pedidos) {
      if (pedido.ate > g.time) continue;
      pedidos.delete(de); if (!pedidos.size) this.pedidos.delete(para);
      const quem = g.players.get(de), alvo = g.players.get(para);
      if (quem?.connected && alvo) g.notify(quem, alvo.name + ' não respondeu ao desafio.');
    }
    for (const d of this.ativos.values()) {
      // Vale o personagem que entrou: quem saiu do jogo e voltou é outro objeto, sem dueloId.
      const lutadores = d.ids.map(id => g.players.get(id)).filter(p => p?.dueloId === d.id);
      if (d.fase === 'contagem' && g.time >= d.ate) { d.fase = 'luta'; for (const p of lutadores) g.notify(p, 'Lutem!'); }
      if (d.fase !== 'fim') {
        for (const p of lutadores) p.targetId = this.adversario(p)?.id ?? null;   // na arena o alvo é sempre o adversário
        const caiu = lutadores.find(p => !p.connected || (p.caiuEm != null && g.time - p.caiuEm >= DUELO.semConexao));
        if (caiu) this.derrota(caiu, 'conexao');
        else if (lutadores.length < 2) {
          if (lutadores[0]) { d.fase = 'fim'; d.motivo = 'conexao'; d.vencedor = lutadores[0].id; d.ate = g.time + DUELO.resultado; if (d.valendo) lutadores[0].placarDuelo.vitorias++; this.limparArena(d); }
          else { this.limparArena(d); this.ativos.delete(d.id); }
        }
      }
      if (d.fase === 'fim' && (g.time >= d.ate || lutadores.every(p => !p.connected))) {
        for (const p of lutadores) this.devolver(p, d);
        this.limparArena(d); this.ativos.delete(d.id);
      }
    }
  }
  // Quem sai do jogo no meio do duelo é gravado como estava antes dele.
  paraSalvar(p) { const i = this.de(p)?.inicio.get(p.id); return i ? { ...p, hp: i.hp, ki: i.ki, ...i.recargas } : p; }

  estado(p) {
    const d = this.de(p), g = this.game; if (!d) return null;
    const outro = this.adversario(p);
    return { fase: d.fase, restante: d.fase === 'luta' ? null : Math.max(0, d.ate - g.time), valendo: d.valendo, placar: { ...p.placarDuelo },
      adversario: outro ? { id: outro.id, nome: outro.name, nivel: outro.level, vocacao: outro.vocacao, semConexao: outro.caiuEm != null } : null,
      ...(d.fase === 'fim' ? { venceu: d.vencedor === p.id, motivo: d.motivo } : {}) };
  }
  pedidosPara(p) {
    const g = this.game, pedidos = this.pedidos.get(p.id); if (!pedidos) return [];
    return [...pedidos].filter(([id, x]) => x.ate > g.time && g.players.has(id)).map(([de, x]) => {
      const q = g.players.get(de);
      return { de, nome: q.name, nivel: q.level, vocacao: q.vocacao, ...q.placarDuelo, distante: niveisDistantes(p.level, q.level), restante: Math.ceil(x.ate - g.time) };
    });
  }
}
