import { CONFIG } from '../public/shared/nucleo/config.mjs';
import { NOVOS_ITENS } from '../public/shared/sistemas/catalogo-itens.mjs';
import { vocacaoDoPersonagem, VOCACOES } from '../public/shared/sistemas/vocacoes.mjs';
import { xpForLevel } from '../public/shared/sistemas/progressao.mjs';
import { restaurarProficiencia, nivelProficiencia } from '../public/shared/sistemas/proficiencia.mjs';
import { abatesCacadorDoSave } from '../public/shared/sistemas/progresso-cacador.mjs';
import { abatesChefesRarosDoSave } from '../public/shared/sistemas/progresso-chefes-raros.mjs';
import { restaurarAbatesBestiario } from '../public/shared/sistemas/progresso-bestiario.mjs';
import { chefeDoCatalogo, estadoBosstiario, importarAbatesBoss, restaurarBosstiario } from '../public/shared/sistemas/bosstiario.mjs';
import { catalogoTreinamento, marcosDaEspecie, progressoPorEspecie, restaurarTreinamento } from '../public/shared/tecnicas/treinamento.mjs';
import { formasDaVocacao } from '../public/shared/tecnicas/formas.mjs';
import { FalhaAuth } from './auth.mjs';
import { medalhasPublicas } from './perfil-publico.mjs';
import { readdir } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';

const tamanho = 20;
const inteiro = n => Number.isSafeInteger(n) && n >= 0 ? n : 0;
const normalizar = texto => texto.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR');
const nomeExato = texto => texto.normalize('NFKC').toLocaleLowerCase('pt-BR');
const comparar = new Intl.Collator('pt-BR', { sensitivity: 'base' }).compare;
const xpAnterior = [0, 0];
for (let n = 2; n <= CONFIG.progression.nivelMaximo; n++) xpAnterior[n] = xpAnterior[n - 1] + xpForLevel(n - 1);

const categorias = [
  ['nivel', 'Nível', 'Nível real, com XP como desempate.'],
  ['xp', 'Experiência', 'XP acumulada pela curva oficial, incluindo a barra atual.'],
  ['skills', 'Skills', 'Soma dos ranks de Treinamento investidos em técnicas.'],
  ['proficiencia', 'Proficiência de Armas', 'Soma dos níveis de proficiência nas armas base.'],
  ['bestiario', 'Bestiário', 'Pontos dos marcos de espécies no Bestiário.'],
  ['bosstiario', 'Bosstiário', 'Pontos ganhos nos marcos de bosses.'],
  ['mobs', 'Abates de Monstros', 'Abates comuns no contador Caçador. Em saves antigos, vale o mínimo confirmado.'],
  ['bosses', 'Abates de Bosses', 'Abates válidos no contador de chefes raros de hunt.'],
  ['medalhas', 'Medalhas', 'Condecorações oficiais distintas obtidas, sem prévias.'],
  ['tempo', 'Tempo de Jogo', 'Tempo conectado medido a partir desta atualização.'],
  ['guildas', 'Guildas', 'Soma dos abates comuns dos membros elegíveis, no filtro selecionado.']
].map(([id, nome, criterio]) => ({ id, nome, criterio }));
categorias.push({ id: 'conquistas', nome: 'Conquistas', criterio: 'O jogo ainda registra marcos como medalhas. Não existe histórico independente de conquistas.', indisponivel: true });

function paginar(linhas, parametros) {
  const paginas = Math.max(1, Math.ceil(linhas.length / tamanho));
  const pedida = Number(parametros.get('pagina') || 1);
  const pagina = Number.isSafeInteger(pedida) ? Math.min(paginas, Math.max(1, pedida)) : 1;
  return { total: linhas.length, paginas, pagina, linhas: linhas.slice((pagina - 1) * tamanho, pagina * tamanho) };
}

function item(id) {
  const x = Object.hasOwn(NOVOS_ITENS, id) ? NOVOS_ITENS[id] : null;
  return x ? { nome: x.nome, icone: x.icone, raridade: x.raridade, tier: x.tier ?? 0 } : null;
}

const nomeMedalha = nome => typeof nome === 'string' ? nome : nome['pt-BR'];

function medalhas(perfil) {
  return perfil.colecao.flatMap(d => {
    const ultima = d.obtidas.filter(m => !m.previa).at(-1);
    if (!ultima) return [];
    const arte = d.niveis.find(n => n.meta === ultima.meta && n.id);
    const nome = arte?.nome ?? d.nome;
    return [{ nome: nomeMedalha(nome), icone: arte?.sprite ?? d.sprite, raridade: d.raridade }];
  });
}

const privacidade = c => ({
  perfil: c?.privacidadePortal?.perfil !== false,
  online: c?.privacidadePortal?.online !== false,
  equipamentos: c?.privacidadePortal?.equipamentos === true,
  medalhas: c?.privacidadePortal?.medalhas === true
});
export { privacidade as privacidadeDaFicha };

export async function recuperarGodModeLegado(contas, pasta) {
  const posses = new Map();
  for (const a of contas.values()) for (const c of a.personagens) {
    if (c.save.godmode) c.rankingGodMode = true;
    if (!c.rankingGodMode) posses.set(c.id, { a, c });
  }
  if (!pasta || !posses.size) return;
  const arquivos = await readdir(pasta).catch(e => { if (e.code === 'ENOENT') return []; throw e; });
  for (const nome of arquivos.filter(n => /^eventos-\d{4}-\d{2}-\d{2}\.jsonl$/.test(n))) {
    const stream = createReadStream(join(pasta, nome), { encoding: 'utf8' });
    const linhas = createInterface({ input: stream, crlfDelay: Infinity });
    for await (const linha of linhas) {
      if (!linha.includes('"acao_criador"')) continue;
      let e;
      try { e = JSON.parse(linha); } catch { continue; }
      const dono = posses.get(e.personagem);
      if (dono?.a.id === e.conta && e.tipo === 'acao_criador' && ['godmode', 'godmodeGrantItem'].includes(e.acao)) {
        dono.c.rankingGodMode = true;
        posses.delete(e.personagem);
      }
    }
    if (!posses.size) break;
  }
}

export function dadosDaFicha(p, c, eventos) {
  const vocacao = vocacaoDoPersonagem(p);
  const nivel = Math.max(1, Math.min(CONFIG.progression.nivelMaximo, inteiro(p.levelReal ?? p.level)));
  const xp = xpAnterior[nivel] + inteiro(p.xpReal ?? p.xp);
  const ranks = restaurarTreinamento(p.treinamento).ranks;
  const skills = catalogoTreinamento({ level: nivel, vocacao: vocacao.id }).filter(t => t.liberada).map(t => ({
    nome: t.nome, icone: t.imagem ?? t.icone,
    valor: Object.entries(ranks).filter(([chave]) => chave.startsWith(t.id + ':')).reduce((soma, [, rank]) => soma + rank, 0)
  }));
  const armas = Object.entries(restaurarProficiencia(p.proficienciaReal ?? p.proficiencia).armas).filter(([, a]) => a.xp > 0);
  const proficiencias = armas.map(([id, a]) => ({ ...item(id), nivel: nivelProficiencia(id, a.xp), xp: a.xp }));
  const bestiarioAbates = restaurarAbatesBestiario(p.bestiarioAbates);
  const bosstiario = { ...p, bestiarioAbates, bosstiario: restaurarBosstiario(p.bosstiario) };
  importarAbatesBoss(bosstiario);
  const perfilMedalhas = eventos.perfil({ personagem: c.id, criadoEm: c.criadoEm }, 'listar');
  const obtidas = medalhas(perfilMedalhas);
  const destaques = medalhasPublicas(perfilMedalhas, false).map(m => ({
    nome: nomeMedalha(m.nome), icone: m.sprite, raridade: m.raridade
  }));
  const bestiario = [...progressoPorEspecie(bestiarioAbates)].reduce((n, [type, abates]) =>
    n + (chefeDoCatalogo({ type }) ? 0 : marcosDaEspecie(abates).pontos), 0);
  return {
    nome: p.name, vocacao: vocacao.id, vocacaoNome: vocacao.nome, nivel, xp, skills, proficiencias, medalhas: obtidas, destaques,
    valores: {
      nivel, xp, skills: skills.reduce((n, s) => n + s.valor, 0), proficiencia: proficiencias.reduce((n, a) => n + a.nivel, 0),
      bestiario, bosstiario: estadoBosstiario(bosstiario).ganhos, mobs: abatesCacadorDoSave(p),
      bosses: abatesChefesRarosDoSave(p), medalhas: obtidas.length,
      tempo: Number.isSafeInteger(c?.tempoPortalMs) ? Math.floor(c.tempoPortalMs / 1000) : null
    }
  };
}

export function criarComunidadePortal({
  contas, jogo, conectados, eventos, metadados, excluir, demonstracao = false,
  servidor = { id: 'principal', nome: 'DBZ Evolution' }, manutencoes = () => [], agora = Date.now
}) {
  let cache;
  const invalidar = () => { cache = null; };
  const estado = metadados;
  let anterior = new Map(), ultimo = agora();
  function medir() {
    const instante = agora(), atuais = new Map(conectados().map(p => [p.personagemId, p]));
    const intervalo = Math.max(0, Math.min(5000, instante - ultimo));
    for (const [id, p] of atuais) {
      const c = contas.get(p.contaId)?.personagens.find(c => c.id === id);
      if (!c || p.godmode) continue;
      if (anterior.has(id) && intervalo) c.tempoPortalMs = Math.min(Number.MAX_SAFE_INTEGER, inteiro(c.tempoPortalMs) + intervalo);
    }
    anterior = atuais; ultimo = instante;
    if (atuais.size > inteiro(estado.recorde)) {
      estado.recorde = atuais.size;
      estado.recordeEm = instante;
    }
    return atuais;
  }

  function dados() {
    if (cache?.ate > agora()) return cache;
    const personagens = [];
    const porMercado = new Map();
    const guildas = [...jogo.guildas.lista.values()];
    const porMembro = new Map(guildas.flatMap(g => g.membros.map(m => [m.id, g])));
    for (const a of contas.values()) for (const c of a.personagens) {
      if (!privacidade(c).perfil || typeof c.save.name !== 'string') continue;
      const p = jogo.players.get('p' + c.id);
      const ativo = p?.connected && p.contaId === a.id && !p.godmode ? p : null;
      const dados = dadosDaFicha(ativo ?? c.save, c, eventos);
      const exemplo = c.demonstracaoPortal === true;
      const teste = a.usuario === 'dev' || a.teste === true || a.bot === true || c.teste === true || c.bot === true || exemplo;
      const entrada = { c, dados, guilda: porMembro.get(c.save.mercadoId), exemplo, publicavel: !teste,
        elegivel: !teste && !excluir(a) && !c.rankingGodMode && !c.save.godmode && !p?.godmode };
      personagens.push(entrada);
      porMercado.set(c.save.mercadoId, entrada);
    }
    cache = { ate: agora() + 15_000, personagens, guildas, porMercado, classificacoes: new Map() };
    return cache;
  }

  function classificacao(categoria, vocacao, demo) {
    const base = dados(), chave = [categoria, vocacao, demo].join('/');
    if (base.classificacoes.has(chave)) return base.classificacoes.get(chave);
    const apto = e => e && (demo ? e.exemplo : e.elegivel) && (!vocacao || e.dados.vocacao === vocacao);
    const linhas = categoria === 'guildas'
      ? base.guildas.flatMap(g => {
        const membros = g.membros.map(m => base.porMercado.get(m.id)).filter(apto);
        return membros.length ? [{ nome: g.nome, sigla: g.sigla, membros: membros.length, valor: membros.reduce((n, m) => n + m.dados.valores.mobs, 0) }] : [];
      })
      : base.personagens.filter(apto).flatMap(({ dados: d }) => {
        const valor = d.valores[categoria];
        return valor == null ? [] : [{ nome: d.nome, vocacao: d.vocacao, vocacaoNome: d.vocacaoNome, nivel: d.nivel, valor, desempate: categoria === 'nivel' ? d.xp : 0 }];
      });
    linhas.sort((a, b) => b.valor - a.valor || (b.desempate ?? 0) - (a.desempate ?? 0) || comparar(a.nome, b.nome));
    let posicao = 0;
    const ordenadas = linhas.map(({ desempate, ...linha }, i) => {
      if (i === 0 || linha.valor !== linhas[i - 1].valor || desempate !== linhas[i - 1].desempate) posicao = i + 1;
      return { ...linha, posicao };
    });
    base.classificacoes.set(chave, ordenadas);
    return ordenadas;
  }

  function consulta(rota, params) {
    const demo = demonstracao && params.get('demo') === '1';
    const vocacao = params.get('vocacao') || '';
    if (vocacao && !Object.hasOwn(VOCACOES, vocacao) || params.get('servidor') && params.get('servidor') !== servidor.id) {
      throw new FalhaAuth('filtroInvalido');
    }
    const termo = normalizar((params.get('q') ?? '').trim().slice(0, 40));
    const metadata = { servidor, demo, demonstraDisponivel: demonstracao };
    if (rota === 'ranking') {
      const id = params.get('categoria') || 'nivel';
      const categoria = categorias.find(c => c.id === id);
      if (!categoria) throw new FalhaAuth('filtroInvalido');
      const linhas = categoria.indisponivel ? [] : classificacao(id, vocacao, demo);
      return { ...metadata, categoria, categorias, vocacoes: Object.values(VOCACOES).map(({ id, nome }) => ({ id, nome })),
        ...paginar(linhas.filter(l => normalizar(l.nome).includes(termo)), params) };
    }
    if (rota === 'online') {
      const ativos = medir();
      const linhas = [...ativos.values()].flatMap(p => {
        const a = contas.get(p.contaId), c = a?.personagens.find(c => c.id === p.personagemId);
        if (!c || !privacidade(c).perfil || !privacidade(c).online ||
            (demo ? c.demonstracaoPortal !== true : a.usuario === 'dev' || a.teste || a.bot || c.teste || c.bot || c.demonstracaoPortal)) return [];
        return [{ nome: p.name, nivel: p.levelReal ?? p.level, vocacaoNome: vocacaoDoPersonagem(p).nome }];
      }).sort((a, b) => comparar(a.nome, b.nome));
      return { ...metadata, online: true, totalConectados: ativos.size, recorde: estado.recorde ?? null,
        recordeEm: estado.recordeEm ?? null, manutencoes: manutencoes(), ...paginar(linhas, params) };
    }
    if (rota === 'personagens') {
      const linhas = dados().personagens.filter(e => privacidade(e.c).perfil && (demo ? e.exemplo : e.publicavel) && normalizar(e.dados.nome).includes(termo))
        .map(({ dados: d }) => ({ nome: d.nome, nivel: d.nivel, vocacaoNome: d.vocacaoNome })).sort((a, b) => comparar(a.nome, b.nome));
      return { ...metadata, ...paginar(linhas, params) };
    }
    if (rota === 'personagem') {
      const nome = nomeExato((params.get('nome') ?? '').trim().slice(0, 40));
      const encontrado = dados().personagens.find(e => (demo ? e.exemplo : e.publicavel) && nomeExato(e.dados.nome) === nome && privacidade(e.c).perfil);
      if (!encontrado) throw new FalhaAuth('personagemNaoEncontrado', 404);
      const { c, dados: d, guilda, elegivel } = encontrado;
      const p = conectados().find(p => p.personagemId === c.id);
      const preferencias = privacidade(c);
      const forma = !p?.godmode && preferencias.online ? formasDaVocacao(d.vocacao).find(f => f.forma === p?.forma && d.nivel >= f.nivel) : null;
      const posicoes = !elegivel && !demo ? [] : categorias.filter(x => !x.indisponivel && x.id !== 'guildas').flatMap(x => {
        const linha = classificacao(x.id, '', demo).find(l => l.nome === d.nome);
        return linha ? [{ categoria: x.id, nome: x.nome, posicao: linha.posicao }] : [];
      });
      const salvo = c.save;
      const aparenciaAtual = p && !p.godmode && preferencias.online ? p : salvo;
      const equipamentos = preferencias.equipamentos ? Object.entries(!p?.godmode && p?.equipamentos || salvo.equipamentos || {}).flatMap(([slot, id]) => {
        const x = item(id);
        return x ? [{ slot, ...x }] : [];
      }) : null;
      return {
        ...metadata, nome: d.nome, vocacao: d.vocacao, vocacaoNome: d.vocacaoNome, nivel: d.nivel, xp: d.xp,
        aparencia: { forma: forma?.forma ?? 'base', skin: d.vocacao === 'goku' && aparenciaAtual.skin === 'natalino' ? 'natalino' : 'base' },
        transformacao: forma?.nome ?? null, online: preferencias.online ? Boolean(p) : null,
        guilda: guilda ? { nome: guilda.nome, sigla: guilda.sigla, emblema: guilda.emblema } : null,
        skills: d.skills, equipamentos, proficiencias: d.proficiencias,
        medalhas: preferencias.medalhas ? d.medalhas : d.destaques,
        montarias: ['Nimbus'],
        montaria: ({ nimbus: 'Nimbus', 'nimbus-vip': 'Nimbus VIP' })[aparenciaAtual.montaria] ?? null,
        mortes: (c.mortesPortal ?? []).slice(0, 10).map(({ quando, nivel }) => ({ quando, nivel })),
        posicoes, competitivo: elegivel
      };
    }
    throw new FalhaAuth('rotaInvalida', 404);
  }
  return { consulta, invalidar, medir, estatisticasGuildas: () => new Map(classificacao('guildas', '', false).map(g => [g.sigla, g])) };
}
