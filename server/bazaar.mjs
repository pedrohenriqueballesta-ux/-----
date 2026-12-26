import { randomUUID } from 'node:crypto';
import { FalhaAuth, digest } from './auth.mjs';
import { MAX_PREMIUM } from '../public/shared/sistemas/premium-config.mjs';

const HORA = 3_600_000, DIA = 24 * HORA;
const padrao = Object.freeze({ habilitado: false, suspenso: false, taxa: 0, comissaoBps: 0, incremento: 1,
  horasMin: 1, horasMax: 168, nivelMin: 30, limite: 2, carenciaHoras: 24 });
const limites = { taxa: [0, MAX_PREMIUM], comissaoBps: [0, 10_000], incremento: [1, MAX_PREMIUM],
  horasMin: [1, 168], horasMax: [1, 720], nivelMin: [1, 1000], limite: [1, 10], carenciaHoras: [0, 720] };
const inteiro = (n, min, max) => Number.isSafeInteger(n) && n >= min && n <= max;
const erro = (code, status = 409) => { throw new FalhaAuth(code, status); };
const validoId = v => typeof v === 'string' && /^[a-f0-9-]{36}$/i.test(v);
const normalizar = x => String(x ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR');
const comissao = (a, valor) => Math.floor(valor * a.comissaoBps / 10_000);
const vivo = a => a.estado === 'aberto';

export function criarBazaar({ salvo, contas, maxPersonagens, carteira, gravar, bloqueios, fotografia,
  transferirRecursos, revogarSelecao, invalidar, admin, reautenticar, validarSessao, demonstracao = false, agora = Date.now }) {
  const estado = salvo ?? { versao: 1, anuncios: {}, recibos: {}, auditoria: [], taxas: 0, config: { ...padrao, habilitado: demonstracao } };
  if (estado.versao !== 1 || !estado.anuncios || !estado.recibos || !Array.isArray(estado.auditoria)) throw new Error('Estado do Bazaar inválido.');
  estado.config = { ...padrao, ...estado.config };
  const abertos = () => Object.values(estado.anuncios).filter(vivo);
  const bloqueados = new Set();
  for (const a of abertos()) {
    if (!validoId(a.id) || !a.foto || bloqueados.has(a.personagem) ||
        !contas.get(a.vendedor)?.personagens.some(c => c.id === a.personagem) ||
        (a.lider && (!contas.has(a.lider) || !inteiro(a.valor, 1, MAX_PREMIUM)))) throw new Error('Bloqueio persistido do Bazaar inválido.');
    bloqueados.add(a.personagem);
  }
  const personagemBloqueado = id => abertos().some(a => a.personagem === id);
  const reservas = id => abertos().filter(a => a.lider === id);
  const vagasReservadas = id => reservas(id).length;
  const limiteSaldo = id => MAX_PREMIUM - abertos().reduce((n, a) =>
    n + (a.lider === id ? a.valor : 0) + (a.vendedor === id && a.lider ? a.valor - comissao(a, a.valor) : 0), 0);

  function executar(fn) {
    const desfazer = [], depois = [];
    const alterar = (o, k, v) => {
      const tinha = Object.hasOwn(o, k), anterior = o[k];
      desfazer.push(() => { if (tinha) o[k] = anterior; else delete o[k]; });
      if (v === undefined) delete o[k]; else o[k] = v;
    };
    let resposta;
    try {
      resposta = fn(alterar, efeito => depois.push(efeito));
      gravar();
    } catch (e) {
      for (const desfaz of desfazer.reverse()) desfaz();
      throw e;
    }
    for (const efeito of depois) efeito();
    return resposta;
  }

  function log(alterar, a, tipo, conta, dados = {}) {
    const entrada = { tipo, conta, quando: agora(), ...dados };
    alterar(a, 'eventos', [...a.eventos, entrada]);
  }

  function contaApta(a) {
    if (!a || a.suspenso === true || a.bazaarSuspenso === true || a.bot || admin(a)
      || (!demonstracao && (a.teste || a.usuario === 'dev' || !a.email || !a.emailVerificadoEm))) erro('contaBazaarInapta', 403);
  }

  function publicarPermitido(a, c) {
    if (!estado.config.habilitado || estado.config.suspenso) erro('bazaarPausado', 503);
    contaApta(a);
    if (!c || c.bazaarSuspenso || c.bot || c.rankingGodMode || c.save.godmode || (!demonstracao && (c.teste || c.demonstracaoPortal))) erro('personagemBazaarInapto');
    if (c.save.level < estado.config.nivelMin) erro('nivelBazaar');
    if (c.bazaarTransferidoEm != null && c.bazaarTransferidoEm + estado.config.carenciaHoras * HORA > agora()) erro('carenciaBazaar');
    if (personagemBloqueado(c.id) || abertos().filter(n => n.vendedor === a.id).length >= estado.config.limite) erro('limiteBazaar');
    const motivo = bloqueios(a, c);
    if (motivo) erro(motivo);
  }

  function achar(id) {
    const a = validoId(id) && estado.anuncios[id];
    if (!a) erro('anuncioNaoEncontrado', 404);
    return a;
  }

  function saldo(alterar, conta, delta, nome, id) {
    const w = carteira(conta);
    if (!inteiro(w.saldo + delta, 0, MAX_PREMIUM)) erro('limiteCarteiraBazaar');
    alterar(w, 'saldo', w.saldo + delta);
    if (delta) alterar(w, 'transacoes', [...w.transacoes, { id: randomUUID(), anuncio: id, produto: 'bazaar',
      nome, quando: agora(), moedasDelta: delta }]);
  }

  function verificarProprietario(a) {
    const vendedor = contas.get(a.vendedor);
    const c = vendedor?.personagens.find(p => p.id === a.personagem);
    if (!c || !personagemBloqueado(c.id)) erro('bloqueioBazaar');
    return { vendedor, c };
  }

  function conferirComprador(comprador, a, valor) {
    contaApta(comprador);
    const { vendedor, c } = verificarProprietario(a);
    contaApta(vendedor);
    if (comprador.id === vendedor.id) erro('compraPropria');
    if (comprador.personagens.length + vagasReservadas(comprador.id) - Number(a.lider === comprador.id) >= maxPersonagens) erro('vagaBazaar');
    const reservado = a.lider === comprador.id ? a.valor : 0;
    if (carteira(comprador).saldo + reservado < valor) erro('saldoBazaar');
    const margemVendedor = limiteSaldo(vendedor.id) + (a.lider ? a.valor - comissao(a, a.valor) : 0);
    if (carteira(vendedor).saldo + valor - comissao(a, valor) > margemVendedor) erro('limiteCarteiraBazaar');
    return { vendedor, c, reservado };
  }

  function devolver(alterar, a, superado = false) {
    if (!a.lider) return;
    const anterior = contas.get(a.lider);
    if (!anterior) erro('bloqueioBazaar');
    saldo(alterar, anterior, a.valor, 'Bazaar · reserva devolvida', a.id);
    if (superado) log(alterar, a, 'lanceSuperado', anterior.id, { valor: a.valor });
    log(alterar, a, 'reservaDevolvida', anterior.id, { valor: a.valor });
  }

  function fechar(alterar, a, status) {
    const anterior = a.lider;
    devolver(alterar, a);
    alterar(a, 'estado', status);
    alterar(a, 'encerradoEm', agora());
    alterar(a, 'lider', null);
    alterar(a, 'revisao', a.revisao + 1);
    log(alterar, a, status, a.vendedor);
    if (anterior) log(alterar, a, status, anterior);
  }

  function vender(alterar, depois, a, comprador, valor) {
    const { vendedor, c, reservado } = conferirComprador(comprador, a, valor);
    if (bloqueios(vendedor, c)) erro('bloqueioBazaar');
    if (a.lider && a.lider !== comprador.id) devolver(alterar, a, true);
    saldo(alterar, comprador, reservado - valor, 'Bazaar · compra', a.id);
    const taxa = comissao(a, valor), liquido = valor - taxa;
    saldo(alterar, vendedor, liquido, 'Bazaar · venda', a.id);
    transferirRecursos(alterar, vendedor, c);
    alterar(vendedor, 'personagens', vendedor.personagens.filter(p => p !== c));
    alterar(comprador, 'personagens', [...comprador.personagens, c]);
    alterar(c, 'bazaarTransferidoEm', agora());
    alterar(a, 'estado', 'vendido');
    alterar(a, 'comprador', comprador.id);
    alterar(a, 'valorFinal', valor);
    alterar(a, 'taxaFinal', taxa);
    alterar(a, 'encerradoEm', agora());
    alterar(a, 'lider', null);
    alterar(a, 'revisao', a.revisao + 1);
    alterar(estado, 'taxas', estado.taxas + taxa);
    log(alterar, a, 'vendido', vendedor.id, { valor, taxa, liquido });
    log(alterar, a, 'comprado', comprador.id, { valor });
    depois(() => revogarSelecao(vendedor, c));
    depois(invalidar);
  }

  function tick() {
    const instante = agora();
    for (const a of abertos()) {
      if (instante >= a.fim) {
        const comprador = contas.get(a.lider);
        if (a.lider && comprador) {
          try { executar((alt, depois) => vender(alt, depois, a, comprador, a.valor)); }
          catch (e) {
            if (!(e instanceof FalhaAuth) || e.status >= 500) throw e;
            executar(alt => fechar(alt, a, 'impedido'));
          }
        } else executar(alt => fechar(alt, a, 'expirado'));
      } else if (!a.aviso && instante >= a.fim - HORA) {
        executar(alt => {
          alt(a, 'aviso', true);
          log(alt, a, 'encerrando', a.vendedor);
          if (a.lider) log(alt, a, 'encerrando', a.lider);
        });
      }
    }
  }

  function projecao(a, detalhe = false) {
    const f = a.foto;
    const situacao = vivo(a) ? (agora() < a.inicio ? 'agendado' : 'ativo') : a.estado;
    const ficha = detalhe ? f : { nome: f.nome, nivel: f.nivel, vocacao: f.vocacao, vocacaoNome: f.vocacaoNome, aparencia: f.aparencia };
    return { id: a.id, ficha, situacao, revisao: a.revisao, modalidade: a.modalidade,
      publicadoEm: a.publicadoEm, inicio: a.inicio, fim: a.fim, inicial: a.inicial, incremento: a.incremento,
      atual: a.valor ?? null, compraImediata: a.compraImediata, proximo: a.valor == null ? a.inicial : a.valor + a.incremento,
      valorFinal: a.valorFinal ?? null, comissaoBps: a.comissaoBps,
      ...(detalhe && { lances: a.lances.map(({ valor, quando }) => ({ valor, quando })) }) };
  }

  function consulta(params) {
    const id = params.get('id');
    if (id) return projecao(achar(id), true);
    const vista = params.get('vista') || 'ativos';
    const numero = (k, padrao) => params.has(k) && params.get(k) !== '' ? Math.max(0, Number(params.get(k)) || 0) : padrao;
    const nome = normalizar(params.get('q')).slice(0, 40), vocacao = params.get('vocacao'), modo = params.get('modalidade');
    const busca = k => normalizar(params.get(k)).slice(0, 60);
    const instante = agora();
    const preco = a => a.valorFinal ?? a.valor ?? a.inicial;
    const ordenacoes = { nivel: (a, b) => b.foto.nivel - a.foto.nivel, menor: (a, b) => preco(a) - preco(b),
      maior: (a, b) => preco(b) - preco(a), recente: (a, b) => b.publicadoEm - a.publicadoEm, fim: (a, b) => a.fim - b.fim };
    const linhas = Object.values(estado.anuncios).filter(a => {
      const f = a.foto;
      const corresponde = vista === 'historico' ? !vivo(a) : vivo(a) && (vista === 'proximos' ? a.inicio > instante : a.inicio <= instante && a.fim > instante);
      return corresponde && (!params.get('servidor') || params.get('servidor') === 'principal')
        && normalizar(f.nome).includes(nome) && (!vocacao || f.vocacao === vocacao) && (!modo || a.modalidade === modo)
        && f.nivel >= numero('nivelMin', 0) && f.nivel <= numero('nivelMax', 1000)
        && preco(a) >= numero('precoMin', 0) && preco(a) <= numero('precoMax', MAX_PREMIUM)
        && a.fim - instante <= numero('horas', Infinity) * HORA
        && (!busca('skill') || f.skills.some(s => s.valor > 0 && normalizar(s.nome).includes(busca('skill'))))
        && (!busca('arma') || f.proficiencias.some(s => s.nivel > 0 && normalizar(s.nome).includes(busca('arma'))))
        && (!busca('forma') || f.formas.some(s => normalizar(s).includes(busca('forma'))))
        && (!busca('medalha') || f.medalhas.some(s => normalizar(s.nome).includes(busca('medalha'))));
    }).sort((a, b) => (Object.hasOwn(ordenacoes, params.get('ordem')) ? ordenacoes[params.get('ordem')] : ordenacoes.recente)(a, b) || a.id.localeCompare(b.id));
    const paginas = Math.max(1, Math.ceil(linhas.length / 20)), pagina = Math.min(paginas, Math.max(1, Math.floor(numero('pagina', 1))));
    return { linhas: linhas.slice((pagina - 1) * 20, pagina * 20).map(a => projecao(a)), pagina, paginas, total: linhas.length,
      habilitado: estado.config.habilitado && !estado.config.suspenso, demonstracao };
  }

  function privado(acesso, params) {
    const a = acesso.conta, id = a.id;
    const base = Object.values(estado.anuncios);
    const idPersonagem = params.get('personagem');
    const opcoes = a.personagens.map(c => {
      let impedimento = null;
      try { publicarPermitido(a, c); } catch (e) { if (!(e instanceof FalhaAuth)) throw e; impedimento = e.code; }
      return { id: c.id, nome: c.save.name, nivel: c.save.level, impedimento };
    });
    const escolhido = idPersonagem && a.personagens.find(c => c.id === idPersonagem);
    if (idPersonagem && !escolhido) erro('personagemBazaarInapto', 404);
    const temAcessoAdmin = admin(a);
    const registro = (items, tipo) => items.map(x => ({ ...projecao(x), papel: tipo }));
    const previa = escolhido ? fotografia(escolhido) : null;
    return {
      config: estado.config, saldo: carteira(a).saldo, reservado: reservas(id).reduce((n, a) => n + a.valor, 0),
      opcoes, previa, fotoVersao: previa ? digest(JSON.stringify(previa)) : null, podeAdministrar: temAcessoAdmin,
      anuncios: registro(base.filter(x => x.vendedor === id), 'vendedor').reverse(),
      lances: registro(base.filter(x => x.lances.some(l => l.conta === id)), 'lance').reverse(),
      compras: registro(base.filter(x => x.comprador === id), 'comprador').reverse(),
      notificacoes: base.flatMap(x => x.eventos.filter(e => e.conta === id).map(({ conta, ...e }) => ({
        ...e, anuncio: x.id, personagem: x.foto.nome
      }))).sort((x, y) => y.quando - x.quando).slice(0, 50),
      ...(temAcessoAdmin && { administrativo: {
        ativos: abertos().length, total: base.length, taxas: estado.taxas,
        auditoria: estado.auditoria.slice(-100).reverse(),
        negociacoes: base.slice(-100).reverse().map(x => ({ ...projecao(x), vendedor: x.vendedor,
          comprador: x.comprador ?? x.lider ?? null, eventos: x.eventos }))
      } })
    };
  }

  async function operar(acesso, operacao, d, ip) {
    const conta = acesso.conta;
    if (!validoId(d.chave)) erro('chaveBazaar', 400);
    const chave = conta.id + ':' + d.chave;
    const assinatura = JSON.stringify([operacao, d.id, d.personagem, d.modalidade, d.valor, d.inicio, d.horas,
      d.compraImediata, d.revisao, d.config, d.motivo, d.fotoVersao, d.taxaEsperada, d.comissaoEsperada]);
    const repetir = () => {
      const r = estado.recibos[chave];
      if (r && r.assinatura !== assinatura) erro('chaveBazaar');
      return r?.resposta;
    };
    const previa = repetir();
    if (previa) return previa;
    if (['publicar', 'configurar', 'moderar'].includes(operacao)) await reautenticar(acesso, d.senha, ip);
    validarSessao(acesso);
    const anterior = repetir();
    if (anterior) return anterior;
    tick();
    return executar((alterar, depois) => {
      if (!['configurar', 'moderar', 'cancelar'].includes(operacao) && (!estado.config.habilitado || estado.config.suspenso)) erro('bazaarPausado', 503);
      let id = d.id;
      if (operacao === 'configurar') {
        if (!admin(conta)) erro('permissaoNegada', 403);
        const c = d.config;
        if (!c || typeof c.habilitado !== 'boolean' || typeof c.suspenso !== 'boolean' ||
          !Object.entries(limites).every(([k, [min, max]]) => inteiro(c[k], min, max)) || c.horasMax < c.horasMin) erro('dadosBazaar', 400);
        const nova = Object.fromEntries(Object.keys(padrao).map(k => [k, c[k]]));
        alterar(estado, 'config', nova);
        alterar(estado, 'auditoria', [...estado.auditoria, { tipo: operacao, por: conta.id, quando: agora(), config: nova }]);
      } else if (operacao === 'publicar') {
        const c = conta.personagens.find(c => c.id === d.personagem);
        publicarPermitido(conta, c);
        const cfg = estado.config, instante = agora();
        const foto = fotografia(c);
        if (d.fotoVersao !== digest(JSON.stringify(foto)) || d.taxaEsperada !== cfg.taxa || d.comissaoEsperada !== cfg.comissaoBps) erro('previaBazaarMudou');
        const inicio = d.inicio ?? instante;
        const modalidade = d.modalidade;
        const compraImediata = modalidade === 'direta' ? d.valor : d.compraImediata ?? null;
        if (!['direta', 'leilao', 'misto'].includes(modalidade) || !inteiro(d.valor, 1, MAX_PREMIUM) ||
            !inteiro(inicio, instante - 60_000, instante + 30 * DIA) || !inteiro(d.horas, cfg.horasMin, cfg.horasMax) ||
            (modalidade === 'misto' && !inteiro(compraImediata, d.valor + 1, MAX_PREMIUM)) ||
            (modalidade === 'leilao' && compraImediata !== null)) erro('dadosBazaar', 400);
        if (carteira(conta).saldo < cfg.taxa) erro('saldoBazaar');
        id = randomUUID();
        const a = { id, personagem: c.id, vendedor: conta.id, estado: 'aberto', revisao: 1, modalidade,
          inicial: d.valor, compraImediata, inicio: Math.max(instante, inicio), fim: Math.max(instante, inicio) + d.horas * HORA,
          publicadoEm: instante, incremento: cfg.incremento, comissaoBps: cfg.comissaoBps, taxaPublicacao: cfg.taxa,
          foto, lider: null, valor: null, lances: [], eventos: [] };
        alterar(estado.anuncios, id, a);
        saldo(alterar, conta, -cfg.taxa, 'Bazaar · taxa de anúncio', id);
        alterar(estado, 'taxas', estado.taxas + cfg.taxa);
        log(alterar, a, 'publicado', conta.id, { taxa: cfg.taxa });
        depois(() => revogarSelecao(conta, c));
      } else {
        const a = achar(id);
        if (!vivo(a) || a.revisao !== d.revisao) erro('anuncioMudou');
        if (operacao === 'moderar') {
          if (!admin(conta)) erro('permissaoNegada', 403);
          if (typeof d.motivo !== 'string' || !d.motivo.trim() || d.motivo.length > 200) erro('dadosBazaar', 400);
          fechar(alterar, a, 'cancelado');
          alterar(estado, 'auditoria', [...estado.auditoria, { por: conta.id, tipo: operacao, id, motivo: d.motivo.trim(), quando: agora() }]);
        } else if (operacao === 'cancelar') {
          if (a.vendedor !== conta.id || a.lider) erro('cancelamentoBazaar', 403);
          fechar(alterar, a, 'cancelado');
        } else {
          if (agora() < a.inicio || agora() >= a.fim) erro('anuncioMudou');
          if (operacao === 'comprar') {
            if (a.compraImediata == null || d.valor !== a.compraImediata) erro('anuncioMudou');
            vender(alterar, depois, a, conta, a.compraImediata);
          } else if (operacao === 'lance') {
            if (a.modalidade === 'direta' || a.lider === conta.id || !inteiro(d.valor, a.valor == null ? a.inicial : a.valor + a.incremento, (a.compraImediata ?? MAX_PREMIUM + 1) - 1)) erro('lanceBazaar');
            conferirComprador(conta, a, d.valor);
            devolver(alterar, a, true);
            saldo(alterar, conta, -d.valor, 'Bazaar · reserva de lance', id);
            alterar(a, 'lider', conta.id);
            alterar(a, 'valor', d.valor);
            alterar(a, 'revisao', a.revisao + 1);
            alterar(a, 'lances', [...a.lances, { conta: conta.id, valor: d.valor, quando: agora() }]);
            log(alterar, a, 'lanceRecebido', a.vendedor, { valor: d.valor });
            log(alterar, a, 'lanceFeito', conta.id, { valor: d.valor });
          } else erro('rotaInvalida', 404);
        }
      }
      const resposta = { ok: true, id };
      alterar(estado.recibos, chave, { assinatura, resposta });
      return resposta;
    });
  }
  return { estado, consulta, privado, operar, tick, personagemBloqueado, vagasReservadas, limiteSaldo };
}
