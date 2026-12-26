import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { randomUUID } from 'node:crypto';
import { createGameServer } from '../server.mjs';
import { criarServidorSite } from '../site/server.mjs';
import { Armazenamento } from '../server/armazenamento.mjs';
import { MAX_PREMIUM } from '../public/shared/sistemas/premium-config.mjs';

test('Bazaar · transferência, reserva, concorrência, bloqueios, recuperação e privacidade no SQLite do jogo', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dbz-bazaar-integracao-'));
  const HORA = 3600000, senha = 'SenhaBazaarTeste!3100';
  let agora = Date.now(), jogo, site;
  const abrir = async () => {
    jogo = await createGameServer({ port: 0, ambiente: 'development', dataDir: dir, bazaarDemonstracao: true, bazaarAgora: () => agora });
    const base = 'http://127.0.0.1:' + jogo.port;
    site = criarServidorSite({ jogo: base });
    site.listen(0, '127.0.0.1');
    await once(site, 'listening');
  };
  const fechar = async () => {
    if (site) { await new Promise(resolve => site.close(resolve)); site = null; }
    if (jogo) { await jogo.close(); jogo = null; }
  };
  const req = async (path, token, dados, backend = false, origemProibida = false) => {
    const base = 'http://127.0.0.1:' + (backend ? jogo.port : site.address().port);
    const r = await fetch(base + path, {
      method: dados ? 'POST' : 'GET',
      headers: { ...(token && { Cookie: (backend ? 'dbi_session=' : 'dbi_portal_session=') + token }),
        ...(dados && { 'Content-Type': 'application/json', Origin: origemProibida ? 'https://exemplo.invalid' : base }) },
      body: dados ? JSON.stringify(dados) : undefined
    });
    return { status: r.status, d: await r.json() };
  };
  const agir = (rota, token, dados) => req('/api/bazaar/' + rota, token, { chave: randomUUID(), ...dados });
  const conta = id => jogo.autenticacao.contas.get(id);
  const carteira = id => jogo.economiaPremium.carteira(conta(id));
  async function preparar(v, c, dados = {}) {
    const f = (await req('/api/bazaar/privado?personagem=' + c.id, v.token)).d;
    return { personagem: c.id, modalidade: 'direta', valor: 250, horas: 1, senha,
      fotoVersao: f.fotoVersao, taxaEsperada: f.config.taxa, comissaoEsperada: f.config.comissaoBps, ...dados };
  }
  const anunciar = async (v, c, dados) => {
    const r = await agir('publicar', v.token, await preparar(v, c, dados));
    assert.equal(r.status, 200, JSON.stringify(r.d));
    return r.d.id;
  };
  try {
    await abrir();
    const criar = async (usuario, saldo) => {
      const r = await jogo.autenticacao.registrar({ usuario, senha }, 'qa');
      carteira(r.conta.id).saldo = saldo;
      return { id: r.conta.id, token: r.token };
    };
    const [v, a, b, sem, admin] = await Promise.all([
      criar('bazaar_vend_qa', 1000), criar('bazaar_comp_a', 1000), criar('bazaar_comp_b', 1000), criar('bazaar_sem', 2), criar('bazaar_admin', 0)
    ]);
    conta(admin.id).administrador = true;
    conta(v.id).premium.vipAte = agora + 10 * HORA;
    conta(v.id).email = 'privado@example.test';
    conta(v.id).dailyReward = { recorde: 9 };
    const cs = ['Direto QA', 'Leilao QA', 'Misto QA', 'Vazio QA'].map(nome => jogo.autenticacao.criarPersonagem(conta(v.id), { nome, vocacao: 'goku' }));
    for (const c of cs) Object.assign(c.save, { level: 90, zeni: 345, inventory: { seed15: 4, 'espada-yamcha': 1 }, equipamentos: {} });
    cs[0].save.battlePass = { temporadas: { 'inverno-2026': { xp: 4 } } };
    cs[0].save.skin = 'natalino';
    const config = { ...(await req('/api/bazaar/privado', admin.token)).d.config, taxa: 2, comissaoBps: 200 };
    assert.equal((await agir('configurar', v.token, { senha, config })).status, 403);
    assert.equal((await agir('configurar', admin.token, { senha, config })).status, 200);
    const alvo = cs[0];
    assert.equal((await req('/api/auth/selecionar', v.token, { id: alvo.id }, true)).status, 200);
    assert.equal((await req('/api/auth/entrar', v.token, {}, true)).status, 200);
    assert.equal((await agir('publicar', v.token, await preparar(v, alvo))).d.error, 'personagemEmJogo');
    assert.equal((await req('/api/auth/voltar', v.token, {}, true)).status, 200);
    const direto = await anunciar(v, alvo);
    assert.equal((await req('/api/auth/selecionar', v.token, { id: alvo.id }, true)).d.error, 'bloqueioBazaar');
    assert.equal((await req('/api/action', v.token, { type: 'equipar', item: 'espada-yamcha' }, true)).status, 403);
    assert.equal((await agir('privacidade', v.token, {})).status, 404);
    const detalhe = (await req('/api/bazaar?id=' + direto)).d;
    assert.equal(detalhe.ficha.inventario.find(i => i.nome.includes('Semente')).quantidade, 4);
    assert.doesNotMatch(JSON.stringify(detalhe), /privado@example|"(conta|vendedor|comprador|personagemId|x|y)"\s*:/);
    const compra = { id: direto, valor: 250, revisao: 1 };
    assert.equal((await agir('comprar', v.token, compra)).d.error, 'compraPropria');
    assert.equal((await agir('comprar', sem.token, compra)).d.error, 'saldoBazaar');
    assert.equal((await agir('comprar', a.token, { ...compra, valor: 100 })).d.error, 'anuncioMudou');
    assert.equal((await req('/api/bazaar/comprar', a.token, { ...compra, chave: randomUUID() }, false, true)).status, 403);
    const original = Armazenamento.prototype.salvar;
    let falhar = true;
    Armazenamento.prototype.salvar = function (estado) {
      if (falhar && estado.__bazaar?.anuncios[direto]?.estado === 'vendido') {
        falhar = false;
        throw new Error('falha simulada antes do commit SQLite');
      }
      return original.call(this, estado);
    };
    const comando = { ...compra, chave: randomUUID() };
    try { assert.equal((await req('/api/bazaar/comprar', a.token, comando)).status, 503); }
    finally { Armazenamento.prototype.salvar = original; }
    assert.ok(conta(v.id).personagens.includes(alvo));
    assert.equal(carteira(a.id).saldo, 1000);
    assert.equal((await req('/api/bazaar?id=' + direto)).d.situacao, 'ativo');
    const corrida = await Promise.all([req('/api/bazaar/comprar', a.token, comando), agir('comprar', b.token, compra)]);
    assert.deepEqual(corrida.map(r => r.status).sort(), [200, 409]);
    const vencedor = corrida[0].status === 200 ? a : b, rival = vencedor === a ? b : a;
    if (vencedor === a) assert.equal((await req('/api/bazaar/comprar', a.token, comando)).status, 200);
    assert.equal(conta(vencedor.id).personagens.find(c => c.id === alvo.id).save.inventory.seed15, 4);
    assert.equal(conta(vencedor.id).personagens.find(c => c.id === alvo.id).save.battlePass, undefined);
    assert.ok(conta(v.id).battlePass);
    assert.equal(conta(v.id).dailyReward.recorde, 9);
    assert.equal(carteira(v.id).vipAte, agora + 10 * HORA);
    assert.equal(carteira(v.id).saldo, 1243);
    assert.equal((await req('/api/auth/selecionar', v.token, { id: alvo.id }, true)).status, 403);
    assert.equal((await req('/api/auth/selecionar', vencedor.token, { id: alvo.id }, true)).status, 200);

    const leilao = await anunciar(v, cs[1], { modalidade: 'leilao', valor: 100 });
    const misto = await anunciar(v, cs[2], { modalidade: 'misto', valor: 100, compraImediata: 300 });
    const saldoRival = carteira(rival.id).saldo;
    assert.equal((await agir('lance', rival.token, { id: leilao, revisao: 1, valor: 100 })).status, 200);
    assert.equal(carteira(rival.id).saldo, saldoRival - 100);
    assert.equal(carteira(rival.id).limiteBazaar, MAX_PREMIUM - 100);
    assert.equal((await agir('cancelar', v.token, { id: leilao, revisao: 2 })).status, 403);
    assert.equal((await agir('lance', vencedor.token, { id: leilao, revisao: 2, valor: 125 })).status, 200);
    assert.equal(carteira(rival.id).saldo, saldoRival);
    assert.ok((await req('/api/bazaar/privado', rival.token)).d.notificacoes.some(n => n.tipo === 'reservaDevolvida'));
    assert.equal((await agir('lance', rival.token, { id: misto, revisao: 1, valor: 101 })).status, 200);
    assert.equal((await agir('comprar', rival.token, { id: misto, revisao: 2, valor: 300 })).status, 200);
    assert.equal(carteira(rival.id).saldo, saldoRival - 300);
    const cancelado = await anunciar(v, cs[3], { modalidade: 'leilao', valor: 80, inicio: agora + 2 * HORA });
    assert.equal((await req('/api/bazaar?vista=proximos')).d.linhas[0].id, cancelado);
    assert.equal((await agir('cancelar', v.token, { id: cancelado, revisao: 1 })).status, 200);
    const vazio = await anunciar(v, cs[3], { modalidade: 'leilao', valor: 80 });

    await fechar();
    await abrir();
    assert.equal((await req('/api/bazaar?id=' + leilao)).d.atual, 125);
    agora += HORA + 10;
    await new Promise(resolve => setTimeout(resolve, 1150));
    assert.equal((await req('/api/bazaar?id=' + leilao)).d.situacao, 'vendido');
    assert.equal((await req('/api/bazaar?id=' + vazio)).d.situacao, 'expirado');
    assert.equal((await req('/api/auth/selecionar', vencedor.token, { id: cs[1].id }, true)).status, 200);
    assert.equal((await req('/api/auth/selecionar', v.token, { id: cs[3].id }, true)).status, 200);
  } finally {
    await fechar();
    await rm(dir, { recursive: true, force: true });
  }
});
