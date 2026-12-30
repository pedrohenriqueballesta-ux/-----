import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { confirmarNoJogo } from '../public/render/hud/confirmacao.mjs';

// DOM mínimo: só o que a janela usa.
function comDom(fn) {
  const elemento = tag => ({ tag, filhos: [], ouvintes: {}, open: false, focado: false, setAttribute() {},
    append(...f) { this.filhos.push(...f); }, focus() { this.focado = true; },
    addEventListener(tipo, f) { this.ouvintes[tipo] = f; }, showModal() { this.open = true; },
    close() { this.open = false; this.ouvintes.close?.(); }, remove() { body.filhos = body.filhos.filter(x => x !== this); },
    getBoundingClientRect: () => ({ left: 100, right: 300, top: 100, bottom: 200 }) });
  const body = elemento('body');
  globalThis.document = { createElement: elemento, body };
  return Promise.resolve(fn(body)).finally(() => { delete globalThis.document; });
}
const partes = janela => { const [titulo, corpo, botoes] = janela.filhos; return { titulo, corpo, nao: botoes.filhos[0], sim: botoes.filhos[1] }; };

test('confirmar responde sim; cancelar, Esc e clique fora respondem não, e a janela some da página', () => comDom(async body => {
  const casos = [[j => partes(j).sim.onclick(), true], [j => partes(j).nao.onclick(), false], [j => j.close(), false],
    [j => j.ouvintes.pointerdown({ target: j, clientX: 10, clientY: 10 }), false]];
  for (const [agir, esperado] of casos) {
    const resposta = confirmarNoJogo({ titulo: 'Trocar bônus?', texto: 'Gastar 1 Prey Card.' });
    assert.equal(body.filhos.length, 1);
    assert.equal(partes(body.filhos[0]).titulo.textContent, 'Trocar bônus?');
    agir(body.filhos[0]);
    assert.equal(await resposta, esperado);
    assert.equal(body.filhos.length, 0);
  }
}));

test('clicar dentro da caixa não cancela, e uma pergunta nova cancela a anterior', () => comDom(async body => {
  const primeira = confirmarNoJogo({ texto: 'a' });
  body.filhos[0].ouvintes.pointerdown({ target: body.filhos[0], clientX: 150, clientY: 150 });
  assert.equal(body.filhos.length, 1);
  const segunda = confirmarNoJogo({ texto: 'b' });
  assert.equal(await primeira, false);
  assert.equal(body.filhos.length, 1);
  partes(body.filhos[0]).sim.onclick();
  assert.equal(await segunda, true);
}));

test('ação perigosa começa com o foco em Cancelar', () => comDom(async body => {
  const comum = confirmarNoJogo({ texto: 'a' }); assert.equal(partes(body.filhos[0]).sim.focado, true); body.filhos[0].close(); await comum;
  const perigo = confirmarNoJogo({ texto: 'a', perigo: true }); assert.equal(partes(body.filhos[0]).nao.focado, true); body.filhos[0].close(); await perigo;
}));

test('nenhuma tela volta a usar as caixas do navegador (confirm, alert, prompt)', () => {
  const raiz = new URL('../public/', import.meta.url), achados = [];
  for (const pasta of ['client', 'render', 'art', 'shared']) for (const nome of readdirSync(new URL(pasta + '/', raiz), { recursive: true })) {
    if (!nome.endsWith('.mjs')) continue;
    const linhas = readFileSync(new URL(pasta + '/' + nome.replaceAll('\\', '/'), raiz), 'utf8').split('\n');
    linhas.forEach((l, i) => { if (!l.trim().startsWith('//') && /(^|[^.\w])(window\.|globalThis\.)?(confirm|alert|prompt)\(/.test(l)) achados.push(nome + ':' + (i + 1)); });
  }
  assert.deepEqual(achados, []);
});

test('a confirmação não fecha a janela que perguntou', () => {
  const fonte = readFileSync(new URL('../public/render/hud/janelas-hud.mjs', import.meta.url), 'utf8');
  assert.match(fonte, /contains\('confirmacao-jogo'\)\)return;/);
});
