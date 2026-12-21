// Contato dos mapas: a FONTE é a imagem em mapas/contato/; o código em public/shared/mundo/*-passagem.mjs é GERADO dela.
//
//   node ferramentas/contato/gerar.mjs            gera o código de todos os planetas a partir das imagens
//   node ferramentas/contato/gerar.mjs conferir   só confere se o código bate com as imagens (o teste usa isto)
//   node ferramentas/contato/gerar.mjs extrair    (uma vez) recria as imagens a partir do código atual
//
// <planeta>.png        1 pixel = 1 célula de contato (6 px da arte do solo). Claro = anda, escuro = bloqueia.
// <planeta>-areas.png  (só planetas com várias áreas) cor de cada célula = a área dela; legenda em <planeta>-areas.json.
// Editar: pelo editor de contato do jogo (modo dev) ou em qualquer editor de imagem, sem mudar o tamanho.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { lerPng, escreverPng } from './png.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const PASTA = join(RAIZ, 'mapas', 'contato');
export const PLANETAS = [
  { id: 'namek', modulo: 'public/shared/mundo/namek-passagem.mjs', nome: 'NAMEK_PASSAGEM' },
  { id: 'vegeta', modulo: 'public/shared/mundo/vegeta-passagem.mjs', nome: 'VEGETA_PASSAGEM' },
  { id: 'terra-hunts', modulo: 'public/shared/mundo/terra-hunts-passagem.mjs', nome: 'TERRA_HUNTS_PASSAGEM' },
];
// Cores das áreas na imagem (só para enxergar; o que vale é a legenda .json). Índice 0 = nenhuma área (preto).
const CORES = ['#000000', '#e6194b', '#3cb44b', '#ffe119', '#4363d8', '#f58231', '#911eb4', '#46f0f0', '#f032e6', '#bcf60c', '#fabebe', '#008080'];
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));

// ---- formato do código (corridas em base 36) ----
export function decodificarLinhas(cols, rows, linhas) {
  const g = new Uint8Array(cols * rows);
  linhas.forEach((l, y) => { let x = 0, anda = true; for (const c of l.split('.')) { const n = parseInt(c, 36); if (anda) g.fill(1, y * cols + x, y * cols + x + n); x += n; anda = !anda; } });
  return g;
}
export function decodificarAreas(cols, rows, areas) {
  const g = new Uint8Array(cols * rows);
  areas.forEach((l, y) => { let x = 0; for (const c of l.split('.')) { const [i, n] = c.split('*'); const k = parseInt(n, 36); g.fill(Number(i), y * cols + x, y * cols + x + k); x += k; } });
  return g;
}
function codificarLinhas(cols, rows, g) {
  const linhas = [];
  for (let y = 0; y < rows; y++) { const runs = []; let e = 1, x = 0; while (x < cols) { let n = 0; while (x < cols && g[y * cols + x] === e) { n++; x++; } runs.push(n.toString(36)); e ^= 1; } linhas.push(runs.join('.')); }
  return linhas;
}
function codificarAreas(cols, rows, g) {
  const linhas = [];
  for (let y = 0; y < rows; y++) { const runs = []; let x = 0; while (x < cols) { const v = g[y * cols + x]; let n = 0; while (x < cols && g[y * cols + x] === v) { n++; x++; } runs.push(v + '*' + n.toString(36)); } linhas.push(runs.join('.')); }
  return linhas;
}

// ---- imagens ----
const arquivo = (p, sufixo = '') => join(PASTA, p.id + sufixo);
export function lerFonte(p) {
  const img = lerPng(readFileSync(arquivo(p, '.png')));
  const cols = img.largura, rows = img.altura, grade = new Uint8Array(cols * rows);
  for (let i = 0; i < grade.length; i++) { const d = i * 4; grade[i] = (img.rgba[d] * 299 + img.rgba[d + 1] * 587 + img.rgba[d + 2] * 114) / 1000 >= 128 ? 1 : 0; }
  let areas = null, ids = null;
  if (existsSync(arquivo(p, '-areas.json'))) {
    const leg = JSON.parse(readFileSync(arquivo(p, '-areas.json'), 'utf8')); ids = leg.ids;
    const ai = lerPng(readFileSync(arquivo(p, '-areas.png')));
    if (ai.largura !== cols || ai.altura !== rows) throw new Error(`${p.id}-areas.png tem ${ai.largura}×${ai.altura}, mas o contato tem ${cols}×${rows}`);
    const paleta = [CORES[0], ...ids.map(id => leg.cores[id])].map(hex);
    areas = new Uint8Array(cols * rows);
    for (let i = 0; i < areas.length; i++) {
      const d = i * 4; let melhor = 0, dist = Infinity;   // cor mais próxima da legenda (tolera antisserrilhado do editor)
      paleta.forEach(([r, g, b], k) => { const e = (ai.rgba[d] - r) ** 2 + (ai.rgba[d + 1] - g) ** 2 + (ai.rgba[d + 2] - b) ** 2; if (e < dist) { dist = e; melhor = k; } });
      areas[i] = melhor;
    }
  }
  return { cols, rows, grade, areas, ids, cellW: 6, cellH: 6 };
}
function escreverFonte(p, { cols, rows, grade, areas, ids }) {
  mkdirSync(PASTA, { recursive: true });
  writeFileSync(arquivo(p, '.png'), escreverPng(cols, rows, 1, grade.map(v => v ? 255 : 0)));
  if (!areas) return;
  const cores = Object.fromEntries(ids.map((id, i) => [id, CORES[i + 1]]));
  writeFileSync(arquivo(p, '-areas.json'), JSON.stringify({ ids, cores }, null, 2) + '\n');
  const rgb = new Uint8Array(cols * rows * 3);
  for (let i = 0; i < areas.length; i++) rgb.set(hex(CORES[areas[i]]), i * 3);
  writeFileSync(arquivo(p, '-areas.png'), escreverPng(cols, rows, 3, rgb));
}

// ---- código ----
function textoDoModulo(p, f) {
  const cab = `// GERADO por ferramentas/contato/gerar.mjs a partir de mapas/contato/${p.id}.png${f.areas ? ` e ${p.id}-areas.png` : ''}.\n` +
    `// NÃO edite à mão: corrija a imagem (editor de contato do jogo, modo dev, ou editor de imagem) e rode\n` +
    `// \`node ferramentas/contato/gerar.mjs\`. linhas: corridas em base 36, alternando anda/bloqueia, começando por anda.\n` +
    (f.areas ? `// areas: por célula, a área (índice em \`ids\`, 1 em diante; 0 = nenhuma), em corridas "índice*comprimento".\n` : '');
  return cab + `export const ${p.nome} = { cols: ${f.cols}, rows: ${f.rows}, cellW: ${f.cellW}, cellH: ${f.cellH}` +
    (f.areas ? `, ids: ${JSON.stringify(f.ids)}` : '') + `, linhas: ${JSON.stringify(codificarLinhas(f.cols, f.rows, f.grade))}` +
    (f.areas ? `, areas: ${JSON.stringify(codificarAreas(f.cols, f.rows, f.areas))}` : '') + ' };\n';
}
async function lerModulo(p) {
  const m = (await import(pathToFileURL(join(RAIZ, p.modulo)).href + '?t=' + Date.now()))[p.nome];
  return { cols: m.cols, rows: m.rows, cellW: m.cellW, cellH: m.cellH, ids: m.ids || null,
    grade: decodificarLinhas(m.cols, m.rows, m.linhas), areas: m.areas ? decodificarAreas(m.cols, m.rows, m.areas) : null };
}
const iguais = (a, b) => (!a && !b) || (a && b && a.length === b.length && a.every((v, i) => v === b[i]));
// Diferenças entre o código e a imagem (lista vazia = batem).
export async function conferir(p) {
  const f = lerFonte(p), m = await lerModulo(p), dif = [];
  if (f.cols !== m.cols || f.rows !== m.rows) return [`${p.id}: imagem ${f.cols}×${f.rows}, código ${m.cols}×${m.rows}`];
  if (!iguais(f.grade, m.grade)) dif.push(`${p.id}: o contato do código não bate com mapas/contato/${p.id}.png`);
  if (!iguais(f.areas, m.areas) || JSON.stringify(f.ids) !== JSON.stringify(m.ids)) dif.push(`${p.id}: as áreas do código não batem com ${p.id}-areas.png`);
  return dif;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const modo = process.argv[2] || 'gerar';
  for (const p of PLANETAS) {
    if (modo === 'extrair') { escreverFonte(p, await lerModulo(p)); console.log(`${p.id}: imagens recriadas em mapas/contato/`); continue; }
    if (modo === 'conferir') { const d = await conferir(p); console.log(d.length ? d.join('\n') : `${p.id}: ok`); if (d.length) process.exitCode = 1; continue; }
    const f = lerFonte(p);
    writeFileSync(join(RAIZ, p.modulo), textoDoModulo(p, f));
    console.log(`${p.id}: ${p.modulo} gerado (${f.cols}×${f.rows} células)`);
  }
}
