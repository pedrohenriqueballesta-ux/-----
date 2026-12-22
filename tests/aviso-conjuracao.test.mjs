import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  AVISO_CONJURACAO, quadroAvisoConjuracao, centroAvisoConjuracao, suportaAvisoConjuracao,
  carregarAvisoConjuracao, desenharAvisoConjuracao
} from '../public/render/vfx/aviso-conjuracao.mjs';

test('usa o progresso do servidor, salta quadros se chegar atrasado e termina sem repetir', () => {
  for (const duracao of [.6, 2]) {
    const aviso = { started:10, until:10+duracao };
    assert.equal(quadroAvisoConjuracao(aviso, 9.9), -1);
    assert.equal(quadroAvisoConjuracao(aviso, 10), 0);
    assert.equal(quadroAvisoConjuracao(aviso, 10+duracao*.5), 7);
    assert.equal(quadroAvisoConjuracao(aviso, aviso.until-.02), 15);
    assert.equal(quadroAvisoConjuracao(aviso, aviso.until), -1);
    assert.equal(quadroAvisoConjuracao(aviso, aviso.until+1), -1);
  }
  assert.equal(quadroAvisoConjuracao({ started:10, until:10 }, 10), -1);
  assert.equal(quadroAvisoConjuracao({ started:10, until:Infinity }, 12), -1);
});

test('aviso fixo preserva o local e a Bola Negra interpola somente o alvo atual', () => {
  const alvo = { x:80, y:90 }, posicao = { x:81, y:92 };
  assert.deepEqual(centroAvisoConjuracao({ kind:'area', x:30, y:40 }, alvo, posicao), { x:30, y:40 });
  const bola = { kind:'bolaNegra', tx:80, ty:90 };
  assert.equal(centroAvisoConjuracao(bola, alvo, posicao), posicao);
  assert.deepEqual(centroAvisoConjuracao(bola, { ...alvo, dead:true }, posicao), alvo);
  assert.deepEqual(centroAvisoConjuracao(bola, { ...alvo, x:90 }, posicao), alvo);
  for (const tipo of ['area','pancada','supernova','bolaNegra']) assert.ok(suportaAvisoConjuracao(tipo));
  for (const tipo of ['shot','selo','absorcao']) assert.equal(suportaAvisoConjuracao(tipo),false);
});

test('atlas RGBA, largura, âncora de chão, preenchimento da área e cache compartilhado', t => {
  const png = readFileSync(new URL('../public' + AVISO_CONJURACAO.caminho, import.meta.url));
  assert.equal(png.readUInt32BE(16), 1256);
  assert.equal(png.readUInt32BE(20), 1256);
  assert.equal(png[25], 6);
  let criadas = 0;
  const imagemOriginal = globalThis.Image;
  t.after(() => { if (imagemOriginal) globalThis.Image = imagemOriginal; else delete globalThis.Image; });
  globalThis.Image = class { complete = true; naturalWidth = 1256; constructor() { criadas++; } };
  carregarAvisoConjuracao();
  carregarAvisoConjuracao();
  assert.equal(criadas,1);
  const arcos = [], imagens = [];
  const ctx = { save(){}, restore(){}, beginPath(){}, fill(){}, ellipse(...args){arcos.push(args);}, drawImage(...args){imagens.push(args);} };
  const aviso = { kind:'area', radius:119.5, started:0, until:2 };
  assert.ok(desenharAvisoConjuracao(ctx,aviso,{x:400,y:220},0));
  assert.deepEqual(arcos[0].slice(0,4),[400,220,119.5,119.5]);
  assert.deepEqual(imagens[0].slice(1),[0,0,314,314,243,44,314,314]);
  assert.equal(desenharAvisoConjuracao(ctx,aviso,{x:400,y:220},2),false);
  assert.equal(imagens.length,1);
});
