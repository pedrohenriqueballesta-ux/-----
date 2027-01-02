const ganhoMobilidade = n => Math.round(200 * n / (n + 100));
// Catálogo de vocações jogáveis. Cada entrada possui ao menos a forma Base e os movimentos comuns.
// Goku é o tanque (pedido de 01/01/2027): 26 de vida por nível; eram 22, menos que o Piccolo. PROVISÓRIO.
const VIDA_GOKU = Object.freeze({ base: 120, porNivel: 26, porNivelAntes: 22 });
const vidaGoku = (level, porNivel) => VIDA_GOKU.base + Math.max(0, level - 1) * porNivel;
// As fusões do Goku ficam de fora do reforço (decidido): tomam a mais o que a barra cresceu, e duram o mesmo que antes.
export const compensacaoVidaFusao = level => vidaGoku(level, VIDA_GOKU.porNivel) / vidaGoku(level, VIDA_GOKU.porNivelAntes);
const atributosGoku = level => {
  const n = Math.max(0, level - 1);
  return { hp: vidaGoku(level, VIDA_GOKU.porNivel), ki: 80 + n * 10, attack: 12 + n * 2.8,
    defense: 2 + n * 0.65, healing: 1 + n * 0.08, capacity: 20 + n * 1.3,
    lootChance: Math.min(0.8, 0.35 + n * 0.008), mobility: 175 + ganhoMobilidade(n) };
};
// Régua da força dos monstros (enemies.mjs): os atributos do Goku de antes de 01/01/2027. Fica congelada para que mexer na
// vida de uma classe não mude nenhum monstro.
export const atributosDeReferencia = level => ({ ...atributosGoku(level), hp: vidaGoku(level, VIDA_GOKU.porNivelAntes) });
const atributosVegeta = level => {
  const n = Math.max(0, level - 1);
  return { hp: 112 + n * 21, ki: 88 + n * 11, attack: 14 + n * 3, defense: 2 + n * 0.6, healing: 1 + n * 0.08,
    capacity: 20 + n * 1.3, lootChance: Math.min(0.8, 0.33 + n * 0.008), mobility: 175 + ganhoMobilidade(n) };
};

// Controlador (pedido de 01/01/2027): a força dele é atrapalhar o inimigo, não aguentar como o tanque nem bater como o atirador.
// Vida 125 + 23 por nível (era 135 + 25) e defesa 2 + 0,62 (era 3 + 0,70). PROVISÓRIO.
const atributosBoo = level => {
  const n = Math.max(0, level - 1);
  return { hp: 125 + n * 23, ki: 85 + n * 10, attack: 11 + n * 2.65,
    defense: 2 + n * 0.62, healing: 1.1 + n * 0.085, capacity: 20 + n * 1.3,
    lootChance: Math.min(0.8, 0.34 + n * 0.008), mobility: 170 + ganhoMobilidade(n) };
};

// Curandeiro (pedido de 01/01/2027): não pode ter a vida de um tanque. Vida 115 + 20 por nível (era 128 + 23, acima do Goku) e
// defesa 2 + 0,60 por nível, igual à do Vegeta (era 3 + 0,72, a maior do jogo). A cura em dobro continua. PROVISÓRIO.
const atributosPiccolo = level => {
  const n = Math.max(0, level - 1);
  return { hp: 115 + n * 20, ki: 94 + n * 11, attack: 10 + n * 2.5,
    defense: 2 + n * 0.6, healing: 1.08 + n * 0.083, capacity: 20 + n * 1.3,
    lootChance: Math.min(0.8, 0.35 + n * 0.008), mobility: 172 + ganhoMobilidade(n) };
};

export const VOCACOES = Object.freeze({
  goku: Object.freeze({ id: 'goku', nome: 'Goku', personagem: 'Goku', sprite: 'goku', atributos: atributosGoku }),
  vegeta: Object.freeze({ id: 'vegeta', nome: 'Vegeta', personagem: 'Vegeta', sprite: 'vegeta', atributos: atributosVegeta }),
  boo: Object.freeze({ id: 'boo', nome: 'Majin Boo', personagem: 'Majin Boo', sprite: 'boo', atributos: atributosBoo }),
  piccolo: Object.freeze({ id: 'piccolo', nome: 'Piccolo', personagem: 'Piccolo', sprite: 'piccolo', atributos: atributosPiccolo })
});

export function vocacaoDoPersonagem(valor) {
  const chave = String(typeof valor === 'object' && valor ? valor.vocacao || valor.character || 'goku' : valor || 'goku')
    .toLocaleLowerCase('pt-BR');
  return Object.hasOwn(VOCACOES, chave) ? VOCACOES[chave] : VOCACOES.goku;
}
