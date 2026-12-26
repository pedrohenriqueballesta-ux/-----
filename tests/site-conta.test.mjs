import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import { criarServidorSite } from '../site/server.mjs';

const senha = 'SenhaPortal!234';
const nova = 'SenhaNovaPortal!234';

async function integrar(dataDir, enviarEmailPortal) {
  const jogo = await createGameServer({ port: 0, ambiente: 'development', dataDir, enviarEmailPortal });
  const jogoUrl = 'http://127.0.0.1:' + jogo.port;
  const site = criarServidorSite({ jogo: jogoUrl });
  await new Promise(resolve => site.listen(0, '127.0.0.1', resolve));
  const origem = 'http://127.0.0.1:' + site.address().port;
  const req = async (rota, { dados, cookie, headers, url = origem } = {}) => {
    const r = await fetch(url + rota, {
      redirect: 'manual', method: dados === undefined ? 'GET' : 'POST',
      headers: { Origin: url, ...(cookie && { Cookie: cookie }), ...(dados !== undefined && { 'Content-Type': 'application/json' }), ...headers },
      body: dados === undefined ? undefined : JSON.stringify(dados)
    });
    return { status: r.status, cookie: r.headers.get('set-cookie')?.split(';')[0], corpo: await r.json(), headers: r.headers };
  };
  return {
    jogo, jogoUrl, req, origem,
    close: async () => { await new Promise(resolve => site.close(resolve)); await jogo.close(); }
  };
}

test('portal usa as contas do jogo com sessão isolada, valida mutações e mantém dados e sessões após reiniciar', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dbz-site-conta-'));
  const mensagens = [];
  let entregaDisponivel = false;
  const enviar = async mensagem => {
    if (!entregaDisponivel) throw new Error('Falha simulada de entrega');
    mensagens.push(mensagem);
  };
  let app = await integrar(dir, enviar);
  try {
    const { req, jogoUrl } = app;
    const portal = '/api/conta/';
    assert.equal((await req(portal + 'conta')).status, 401);
    assert.equal((await req(portal + 'sessao')).status, 401);
    assert.equal((await req(portal + 'login', {
      dados: { usuario: 'portal_qa', senha }, headers: { Origin: 'https://exemplo.invalid' }
    })).status, 403);
    assert.equal((await req(portal + 'cadastro', { dados: { usuario: 'portal_qa', senha: 'a'.repeat(9000) } })).status, 413);
    const cadastro = await req(portal + 'cadastro', { dados: { usuario: 'portal_qa', senha } });
    assert.equal(cadastro.status, 200);
    assert.match(cadastro.headers.get('set-cookie'), /^dbi_portal_session=.*HttpOnly; SameSite=Strict/);
    assert.equal(cadastro.headers.get('cache-control'), 'no-store');
    const primeira = cadastro.cookie;
    const sessao = await req(portal + 'sessao', { cookie: primeira });
    assert.equal(sessao.status, 200);
    assert.deepEqual(sessao.corpo, { autenticado: true });
    assert.equal(sessao.headers.get('cache-control'), 'no-store');
    const jogo = await req('/api/auth/login', { url: jogoUrl, dados: { usuario: 'portal_qa', senha } });
    assert.equal(jogo.status, 200);
    assert.match(jogo.cookie, /^dbi_session=/);
    assert.equal((await req(portal + 'conta', { cookie: jogo.cookie })).status, 401);

    const dados = { nome: 'Piccolo QA', vocacao: 'piccolo' };
    const tentativas = await Promise.all([req(portal + 'criar-personagem', { cookie: primeira, dados }), req(portal + 'criar-personagem', { cookie: primeira, dados })]);
    assert.deepEqual(tentativas.map(r => r.status).sort(), [200, 409]);
    const conta = app.jogo.autenticacao.buscarUsuario('portal_qa');
    conta.personagens[0].save.level = 500;
    const carteira = app.jogo.economiaPremium.carteira(conta);
    carteira.saldo = 123;
    carteira.vipAte = Date.now() + 60000;
    carteira.transacoes.push({ id: 'qa', nome: 'Compra de teste', produto: 'vip', quando: Date.now(), moedasDelta: -50, personagem: 'Piccolo QA' });
    const resumo = await req(portal + 'conta', { cookie: primeira });
    assert.deepEqual(resumo.corpo.personagens[0].formas, ['Fusão com Nail', 'Fusão com Kami-Sama', 'Potencial Despertado']);
    assert.equal(resumo.corpo.carteira.saldo, 123);
    assert.equal(resumo.corpo.carteira.vipAtivo, true);
    assert.equal(resumo.corpo.transacoes[0].compra, true);
    assert.ok(resumo.corpo.acessos.some(a => a.origem === 'jogo'));
    assert.doesNotMatch(JSON.stringify(resumo.corpo), /senhaHash|recuperacaoHash|contaId|personagemId|referencia-de-pagamento/);

    assert.equal((await req('/api/auth/selecionar', { url: jogoUrl, cookie: jogo.cookie, dados: { id: conta.personagens[0].id } })).status, 200);
    assert.equal((await req('/api/auth/entrar', { url: jogoUrl, cookie: jogo.cookie, dados: {} })).status, 200);
    const segunda = (await req(portal + 'login', { dados: { usuario: 'portal_qa', senha } })).cookie;
    assert.equal((await req('/api/bestiario', { url: jogoUrl, cookie: jogo.cookie })).status, 200);
    const contaB = (await req(portal + 'cadastro', { dados: { usuario: 'outra_portal', senha } })).cookie;
    const alvo = resumo.corpo.sessoes.find(s => !s.atual).referencia;
    assert.equal((await req(portal + 'encerrar-sessao', { cookie: contaB, dados: { referencia: alvo } })).status, 404);
    assert.equal((await req(portal + 'encerrar-sessao', { cookie: primeira, dados: { referencia: alvo } })).status, 200);
    assert.equal((await req('/api/auth/sessao', { url: jogoUrl, cookie: jogo.cookie })).status, 401);

    const email = { email: 'qa@example.test', atual: senha };
    assert.equal((await req(portal + 'solicitar-email', { cookie: primeira, dados: email })).status, 503);
    assert.equal((await req(portal + 'conta', { cookie: primeira })).corpo.emailPendente, null);
    entregaDisponivel = true;
    const pedido = await req(portal + 'solicitar-email', { cookie: primeira, dados: email });
    assert.equal(pedido.status, 200);
    assert.equal(pedido.corpo.codigo, undefined);
    assert.equal(mensagens.length, 1);
    const codigo = mensagens[0].codigo;
    assert.equal((await req(portal + 'verificar-email', { cookie: contaB, dados: { codigo } })).status, 400);
    assert.equal((await req(portal + 'verificar-email', { cookie: primeira, dados: { codigo } })).status, 200);
    assert.equal((await req(portal + 'verificar-email', { cookie: primeira, dados: { codigo } })).status, 400);

    assert.equal((await req(portal + 'trocar-senha', { cookie: primeira, dados: { atual: 'senha errada', senha: nova } })).status, 403);
    const mudanca = await req(portal + 'trocar-senha', { cookie: primeira, dados: { atual: senha, senha: nova } });
    assert.equal(mudanca.status, 200);
    assert.equal((await req(portal + 'conta', { cookie: primeira })).status, 401);
    assert.equal((await req(portal + 'conta', { cookie: segunda })).status, 401);

    await app.close();
    app = await integrar(dir, enviar);
    const restaurada = await app.req(portal + 'conta', { cookie: mudanca.cookie });
    assert.equal(restaurada.corpo.email, 'qa@example.test');
    assert.equal(restaurada.corpo.personagens[0].nivel, 500);
    assert.equal(restaurada.corpo.carteira.saldo, 123);
    const recuperar = await app.req(portal + 'recuperar', { dados: { usuario: 'portal_qa', senha, chave: cadastro.corpo.chaveRecuperacao } });
    assert.equal(recuperar.status, 200);
    assert.notEqual(recuperar.corpo.chaveRecuperacao, cadastro.corpo.chaveRecuperacao);
    assert.equal((await app.req(portal + 'conta', { cookie: mudanca.cookie })).status, 401);
    const novaSessao = await app.req(portal + 'login', { dados: { usuario: 'portal_qa', senha } });
    assert.equal(novaSessao.status, 200);
    assert.equal((await app.req(portal + 'sair', { cookie: novaSessao.cookie, dados: {} })).status, 200);
    assert.equal((await app.req(portal + 'conta', { cookie: novaSessao.cookie })).status, 401);
  } finally {
    await app.close();
    await rm(dir, { recursive: true, force: true });
  }
});
