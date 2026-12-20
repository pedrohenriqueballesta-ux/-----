// Passagem Infernal (pedido de 20/12/2026): a saga do Super C17 no estilo da Jarra Selada do Rei Piccolo. O C17 Infernal
// da task da Saga dos Androides deixa cair o Fragmento do Inferno; o Dr. Brief forja 5 fragmentos numa Passagem Infernal
// e quem usa a passagem numa zona segura vai para a Sala Infernal (cópia da Sala de Treino), onde enfrenta o Super C17
// sozinho, com a força dele (a mesma da hunt da Terra da Neve). No fim da luta volta ao ponto onde estava.
// Sem imports: o catálogo de itens e os inimigos usam este módulo.
export const PASSAGEM_INFERNAL = Object.freeze({
  fragmento: 'fragmento-inferno',
  passagem: 'passagem-infernal',
  chefe: 'superC17',
  areaDaForca: 'terra-neve',   // decisão de 20/12/2026: o Super C17 da passagem tem a força dele, a da Terra da Neve
  chanceFragmento: 0.5,        // decisão de 20/12/2026: 50% por abate do C17 Infernal (sem bônus de loot)
  fragmentosPorPassagem: 5,    // decisão de 20/12/2026
  zeniPorPassagem: 10000,      // PROVISÓRIO: o mesmo custo da Jarra Selada
  duracao: 10 * 60,            // segundos para vencer o chefe; depois a passagem se perde
  voltaAposVitoria: 4,         // segundos na Sala Infernal depois de vencer, antes de voltar
  // Drops do Super C17 (decisão de 20/12/2026; valem para todo Super C17, o da passagem e o lendário da hunt):
  chanceNucleo: 0.25,          // Núcleo da Forja, como o Rei Piccolo BOSS (os outros chefes têm 3%)
  pocaoXp: Object.freeze({ item: 'pocao-xp-10', chance: 0.02 })   // Poção de XP +10% (item da Store), 1 unidade
});
