import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/shared/nucleo/game.mjs';
import { lugar } from '../public/shared/nucleo/config.mjs';

function mundo() {
  const game = new Game({ now:1000, populate:false });
  const colocar = (id, nome, area) => {
    const p = game.addPlayer(id, nome);
    game.levar(p, lugar(area));
    return p;
  };
  const a = colocar('a', 'Ana', 'vila');
  const b = colocar('b', 'Beto Jr', 'vila');
  const c = colocar('c', 'Caio', 'vila');
  const d = colocar('d', 'Dani', 'terra');
  game.entrarNaCidade(c, a.instanciaCidade.replace(/#\d+$/, '#2'));
  assert.notEqual(game.instanciaDe(a), game.instanciaDe(c));
  assert.equal(game.instanciaDe(a), game.instanciaDe(b));
  const enviar = (p, dados) => game.action(p.id, { type:'chat', ...dados });
  const publico = p => game.snapshot(p.id).events.filter(e => e.type === 'chat');
  const privado = p => game.snapshot(p.id).events.filter(e => e.type === 'chatPrivado');
  return { game, a, b, c, d, enviar, publico, privado };
}

test('fala local tem autor para o balão e nunca cruza área ou instância', () => {
  const { game, a, b, c, d, enviar, publico } = mundo();
  assert.ok(enviar(a, { canal:'local', texto:'   Oi,  Beto!  ' }).ok);
  assert.ok(enviar(a, { canal:'global', texto:'Oi, mundo!' }).ok);
  assert.ok(enviar(a, { canal:'trade', texto:'Vendendo poções' }).ok);
  const [fala, global, comercio] = publico(b);
  assert.equal(fala.texto, 'Oi, Beto!');
  assert.equal(fala.playerId, a.id);
  assert.equal(fala.instancia, game.snapshot(b.id).instancia);
  assert.equal(global.playerId, undefined);
  assert.equal(comercio.playerId, undefined);
  assert.equal(publico(a)[0].id, fala.id);
  for (const fora of [c, d]) assert.deepEqual(publico(fora).map(e => e.canal), ['global', 'trade']);

  game.levar(a, lugar('inicial'));
  game.levar(b, lugar('inicial'));
  assert.ok(enviar(a, { canal:'local', texto:'Na minha hunt' }).ok);
  assert.ok(publico(a).some(e => e.texto === 'Na minha hunt'));
  assert.ok(!publico(b).some(e => e.canal === 'local'));
});

test('privada chega aos dois envolvidos em lugares diferentes e fica fora dos snapshots de terceiros', () => {
  const { game, a, b, c, d, enviar, publico, privado } = mundo();
  game.iniciarObservacaoCriador(c, d);
  assert.ok(enviar(a, { canal:'privado', destinatario:'  DANI  ', texto:'Mensagem reservada' }).ok);
  const [mensagem] = privado(d);
  assert.ok(mensagem);
  assert.deepEqual(privado(a), [mensagem]);
  assert.deepEqual(privado(b), []);
  assert.deepEqual(privado(c), []);
  assert.ok(!publico(a).length && !publico(d).length);
  assert.equal(mensagem.nome, 'Ana');
  assert.equal(mensagem.destinatario, 'Dani');
  assert.equal(mensagem.remetenteId, a.id);
  assert.equal(mensagem.destinatarioId, d.id);
  assert.equal(mensagem.texto, 'Mensagem reservada');
  assert.equal(mensagem.planet, undefined);
  assert.equal(mensagem.instancia, undefined);
});

test('destinatário inválido ou desconectado nunca transforma uma privada em fala local', () => {
  const { a, b, c, enviar, publico, privado } = mundo();
  b.connected = false;
  for (const destinatario of ['', 'Beto Jr', 'Ana', 'Desconhecido', c.id]) {
    assert.equal(enviar(a, { canal:'privado', destinatario, texto:'não enviar' }).ok, false);
  }
  assert.equal(enviar(a, { canal:'canal-invalido', texto:'não publicar' }).ok, false);
  for (const p of [a, b, c]) assert.deepEqual([...publico(p), ...privado(p)], []);
});
