// Uma forma ativa por vez. A barra pode equipar qualquer forma desbloqueada;
// o atalho "melhor transformação" mantém o comportamento automático antigo.
// A duração de Gogeta é limitada por CONFIG.transformacao.
import { CONFIG } from '../nucleo/config.mjs';

// Cinco marcos iniciais compartilhados com a progressão do Vegeta.
// O último valor é o dano da forma no soco e na rajada (pedido de 28/12/2026, PROVISÓRIO; antes nenhuma forma do Boo os
// aumentava; Evil Boo 1 → 1,4 e Super Boo 1 → 1,6 em 29/12/2026). As técnicas próprias do Boo não usam este valor: elas já crescem por forma em majin-boo.mjs.
export const FORMAS_BOO = Object.freeze([
  ['evilBoo', 'Evil Boo', 'evil_boo', CONFIG.skills.transform, 1.4],
  ['superBoo', 'Super Boo', 'super_boo', CONFIG.skills.majin, 1.6],
  ['buutenks', 'Buutenks', 'super_boo_gotenks', CONFIG.skills.ssj4Vegeta, 1.8],
  ['buuhan', 'Buuhan', 'buuhan', CONFIG.skills.ssjGod, 2.1],
  ['kidBoo', 'Kid Boo', 'kid_boo', CONFIG.skills.ssjBlue, 2.4]
].map(([forma, nome, arquivo, nivel, dano]) => Object.freeze({
  forma, nome, nivel, dano, icone: '/assets/skills/transformacoes/majin-boo/majin_boo_' + arquivo + '.png'
})));

// Bônus ofensivos provisórios específicos do Piccolo; a cura mantém os valores da técnica. As três formas altas subiram em
// 28/12/2026 (Kami-Sama 1,2 → 2, Potencial 1,3 → 2,3 e Orange 1,3 → 2,6) e a Fusão com Nail em 29/12/2026 (1,1 → 1,4), para a classe chegar mais perto do Vegeta.
export const POTENCIAL_PICCOLO = 'potencialDespertado';
export const ORANGE_PICCOLO = 'orangePiccolo';
const ICONES_PICCOLO = '/assets/skills/transformacoes/piccolo/';
export const FORMAS_PICCOLO = Object.freeze([
  Object.freeze({ forma: 'fusaoNail', nome: 'Fusão com Nail', nivel: 100, dano: 1.4, icone: ICONES_PICCOLO + 'fusao-nail.png' }),
  Object.freeze({ forma: 'fusaoKami', nome: 'Fusão com Kami-Sama', nivel: 300, dano: 2, icone: ICONES_PICCOLO + 'fusao-kami.png' }),
  Object.freeze({ forma: POTENCIAL_PICCOLO, nome: 'Potencial Despertado', nivel: 500, dano: 2.3, icone: ICONES_PICCOLO + 'potencial-despertado.png' }),
  Object.freeze({ forma: ORANGE_PICCOLO, nome: 'Orange Piccolo', nivel: 900, dano: 2.6, icone: ICONES_PICCOLO + 'orange-piccolo.png' })
]);
export const formaValidaPiccolo = forma => forma === 'base' || FORMAS_PICCOLO.some(f => f.forma === forma);
export const danoDaFormaPiccolo = forma => FORMAS_PICCOLO.find(f => f.forma === forma)?.dano ?? 1;

export const FORMAS = Object.freeze([
  { forma: 'kaioken', nome: 'Kaioken', nivel: CONFIG.skills.kaioken, vocacoes: ['goku'] },
  { forma: 'ssj', nome: 'Super Saiyajin', nivel: CONFIG.skills.transform, vocacoes: ['goku', 'vegeta'], icone: '/assets/skills/transformacoes/ssj1.png', icones: { vegeta: '/assets/skills/transformacoes/vegeta/ssj1.png' } },
  { forma: 'ssj2', nome: 'Super Saiyajin 2', nivel: CONFIG.skills.ssj2, vocacoes: ['goku'], icone: '/assets/skills/transformacoes/ssj2.png', icones: { vegeta: '/assets/skills/transformacoes/vegeta/ssj2.png' } },
  { forma: 'ssj3', nome: 'Super Saiyajin 3', nivel: CONFIG.skills.ssj3, vocacoes: ['goku'], icone: '/assets/skills/transformacoes/ssj3.png' },
  { forma: 'majin', nome: 'Majin Vegeta', nivel: CONFIG.skills.majin, vocacoes: ['vegeta'], icone: '/assets/skills/transformacoes/vegeta/majin.png' },
  { forma: 'ssj4', nome: 'Super Saiyajin 4', nivel: CONFIG.skills.ssj4, niveis: { vegeta: CONFIG.skills.ssj4Vegeta }, vocacoes: ['goku', 'vegeta'], icone: '/assets/skills/transformacoes/ssj4.png', icones: { vegeta: '/assets/skills/transformacoes/vegeta/ssj4.png' } },
  { forma: 'ssjGod', nome: 'Super Saiyajin God', nivel: CONFIG.skills.ssjGod, vocacoes: ['vegeta'], icone: '/assets/skills/transformacoes/vegeta/vegeta_ssj_god.png' },
  { forma: 'ssjBlue', nome: 'Super Saiyajin Blue', nivel: CONFIG.skills.ssjBlue, vocacoes: ['vegeta'], icone: '/assets/skills/transformacoes/vegeta/vegeta_ssj_blue.png' },
  { forma: 'ultraEgo', nome: 'Ultra Ego', nivel: CONFIG.skills.ultraEgo, vocacoes: ['vegeta'], icone: '/assets/skills/transformacoes/vegeta/vegeta_ultra_ego.png' },
  { forma: 'gogeta', nome: 'Gogeta', nivel: CONFIG.skills.gogeta, vocacoes: ['goku'], duracao: CONFIG.transformacao.gogetaDuracao, icone: '/assets/skills/transformacoes/gogeta.png' },
  { forma: 'vegito', nome: 'Vegetto', nivel: CONFIG.skills.vegito, vocacoes: ['goku'], icone: '/assets/skills/transformacoes/vegeto.png' }
]);
export const formasDaVocacao = (vocacao = 'goku') => vocacao === 'boo' ? FORMAS_BOO : vocacao === 'piccolo' ? FORMAS_PICCOLO : FORMAS
  .filter(f => !f.vocacoes || f.vocacoes.includes(vocacao))
  .map(f => f.niveis?.[vocacao] === undefined ? f : { ...f, nivel: f.niveis[vocacao] });

// A forma que o botão de transformação ativa neste nível (null antes da primeira).
export const formaDisponivel = (level, vocacao = 'goku') =>
  formasDaVocacao(vocacao).findLast(f => level >= f.nivel) || null;
const formaPorId = forma => FORMAS.find(f => f.forma === forma) || FORMAS_BOO.find(f => f.forma === forma) || FORMAS_PICCOLO.find(f => f.forma === forma);
export const nomeDaForma = forma => formaPorId(forma)?.nome || 'Forma base';
export const iconeDaForma = (forma, vocacao = 'goku') => { const f = formaPorId(forma); return f?.icones?.[vocacao] || f?.icone || null; };

// Multiplicador do ataque por golpe e forma. Base, Kaioken (base × 1,4) e SSJ são os valores que já existiam;
// SSJ2 = SSJ × 1,5 e SSJ3 = SSJ2 × 1,5 (decisões do Pedro, 11–12/11/2026). Bônus não acumulam: uma forma por vez.
// O Kamehameha vale em todas as formas; Ryuken (SSJ3 em diante) e Super Kamehameha (SSJ4) são técnicas à parte.
const BASE = { soco: 1, rajada: 1.4, kame: 4.2, genki: 10 };
const SSJ = { soco: 1.5, rajada: 2.1, kame: 6, genki: 14 };
const vezes = (t, k) => Object.fromEntries(Object.entries(t).map(([g, v]) => [g, Math.round(v * k * 1000) / 1000]));
const SSJ2 = vezes(SSJ, 1.5);
const SSJ3 = vezes(SSJ2, 1.5), MAJIN = SSJ3, SSJ4 = vezes(SSJ3, 1.5), GOGETA = vezes(SSJ4, 1.5), VEGITO = vezes(GOGETA, 1.5);
// Formas do Vegeta depois do SSJ4 (pedido de 31/12/2026: cada transformação aumenta um pouco a força; antes as três repetiam o
// SSJ4). PROVISÓRIO: +5%, +10% e +15% sobre o SSJ4; com +30% no Blue o Kid Boo caía em 30 s.
const SSJ_GOD = vezes(SSJ4, 1.05), SSJ_BLUE = vezes(SSJ4, 1.1), ULTRA_EGO = vezes(SSJ4, 1.15);
export const DANO_DA_FORMA = Object.freeze({ base: BASE, kaioken: vezes(BASE, 1.4), ssj: SSJ, ssj2: SSJ2, ssj3: SSJ3, majin: MAJIN, ssj4: SSJ4, ssjGod: SSJ_GOD, ssjBlue: SSJ_BLUE, ultraEgo: ULTRA_EGO, gogeta: GOGETA, vegito: VEGITO,
  ...Object.fromEntries([...FORMAS_PICCOLO, ...FORMAS_BOO].map(f => [f.forma, vezes(BASE, f.dano)]))
});
export const multiplicadorDaForma = (forma, golpe) => (DANO_DA_FORMA[forma] || BASE)[golpe];
