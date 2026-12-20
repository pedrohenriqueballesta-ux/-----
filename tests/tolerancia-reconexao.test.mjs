// Tolerância de reconexão (pedido de 20/12/2026): quando a conexão cai, o personagem fica no
// mundo com a hunt rodando por TOLERANCIA_RECONEXAO_MS antes de congelar. Aqui a tolerância é
// encurtada pela opção do servidor para o teste não esperar 3 minutos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as esperar } from 'node:timers/promises';
import { createGameServer, TOLERANCIA_RECONEXAO_MS } from '../server.mjs';
import { criarSessaoTeste, postTeste } from './auth-helper.mjs';

const TOLERANCIA = 400;

// Abre o canal de eventos (SSE) e espera o primeiro estado; devolve quem derruba a conexão.
async function conectar(base, token) {
  const controle = new AbortController();
  const res = await fetch(base + '/api/events', { headers: { Authorization: 'Bearer ' + token }, signal: controle.signal });
  assert.equal(res.status, 200);
  const leitor = res.body.getReader(); let texto = '';
  while (!texto.includes('data: ')) texto += new TextDecoder().decode((await leitor.read()).value);
  return () => controle.abort();
}
// As sessões são indexadas por um id derivado do token; basta saber se o personagem ainda está nelas.
const naSessao = (app, p) => [...app.sessions.values()].includes(p);
// Espera o servidor perceber o fechamento do lado do cliente.
const ateQue = async (condicao, limite = 2000) => {
  const fim = Date.now() + limite;
  while (!condicao()) { if (Date.now() > fim) throw new Error('condição não atingida'); await esperar(10); }
};

test('valor provisório da tolerância é 3 minutos', () => {
  assert.equal(TOLERANCIA_RECONEXAO_MS, 180_000);
});

test('queda curta não congela: a hunt segue e a reconexão é aceita', async () => {
  const app = await createGameServer({ port: 0, dataDir: null, toleranciaReconexaoMs: TOLERANCIA });
  const base = 'http://127.0.0.1:' + app.port;
  try {
    const s = await criarSessaoTeste(base, 'Queda Curta');
    const derrubar = await conectar(base, s.token);
    const p = app.game.players.get(s.playerId);
    p.autoHunt = true; p.input = { x: 1, y: 0 };
    derrubar();
    await ateQue(() => p.input.x === 0);   // o servidor viu a queda
    assert.equal(p.connected, true, 'continua no mundo durante a tolerância');
    assert.equal(p.autoHunt, true, 'a hunt automática não é desligada');
    assert.ok(naSessao(app, p), 'a sessão continua viva');
    await esperar(TOLERANCIA / 2);
    const derrubarDeNovo = await conectar(base, s.token);   // reconecta dentro do prazo
    await esperar(TOLERANCIA * 1.5);
    assert.ok(naSessao(app, p), 'a reconexão cancelou o congelamento');
    assert.equal(p.autoHunt, true);
    derrubarDeNovo();
  } finally { await app.close(); }
});

test('sem reconexão, congela quando a tolerância acaba', async () => {
  const app = await createGameServer({ port: 0, dataDir: null, toleranciaReconexaoMs: TOLERANCIA });
  const base = 'http://127.0.0.1:' + app.port;
  try {
    const s = await criarSessaoTeste(base, 'Sem Volta');
    const derrubar = await conectar(base, s.token);
    const p = app.game.players.get(s.playerId);
    p.autoHunt = true;
    derrubar();
    await ateQue(() => !naSessao(app, p), TOLERANCIA * 5);
    assert.equal(p.connected, false);
    assert.equal(p.autoHunt, false);
  } finally { await app.close(); }
});

test('voltar à seleção durante a tolerância congela na hora', async () => {
  const app = await createGameServer({ port: 0, dataDir: null, toleranciaReconexaoMs: 60_000 });
  const base = 'http://127.0.0.1:' + app.port;
  try {
    const s = await criarSessaoTeste(base, 'Saiu Mesmo');
    const derrubar = await conectar(base, s.token);
    const p = app.game.players.get(s.playerId);
    p.autoHunt = true; p.input = { x: 1, y: 0 };
    derrubar();
    await ateQue(() => p.input.x === 0);
    const r = await postTeste(base, 'auth/voltar', {}, s.token);
    assert.equal(r.res.ok, true);
    assert.equal(naSessao(app, p), false);
    assert.equal(p.connected, false);
    assert.equal(p.autoHunt, false);
  } finally { await app.close(); }
});
