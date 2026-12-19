// Jarra Selada (pedido de 19/12/2026; docs/sistemas/PROPOSTA_NOVOS_CHEFES.md): Fragmentos de Selo caem dos mobs comuns
// das hunts, o Dr. Brief sela os fragmentos numa Jarra Selada e quem abre a jarra numa zona segura vai para a Sala do Selo,
// onde o Rei Piccolo BOSS tem a força da hunt indicada para o seu nível; no fim da luta volta ao ponto onde estava.
// Sem imports: o catálogo de itens e os inimigos usam este módulo.
export const JARRA_SELADA = Object.freeze({
  fragmento: 'fragmento-selo',
  jarra: 'jarra-selada',
  chefe: 'reiPiccolo',
  chanceFragmento: 0.01,      // PROVISÓRIO: 1% por abate de mob comum de hunt (com os bônus de loot)
  fragmentosPorJarra: 20,     // PROVISÓRIO: ~2.000 abates por jarra
  zeniPorJarra: 10000,        // PROVISÓRIO
  duracao: 10 * 60,           // segundos para vencer o chefe; depois a jarra se perde
  voltaAposVitoria: 4,        // segundos na Sala do Selo depois de vencer, antes de voltar
  chanceNucleo: 0.25,         // PROVISÓRIO: Núcleo da Forja (os outros chefes têm 3%)
  chancePreyCard: 0.2,        // PROVISÓRIO
  // Selo de volta na jarra (Mafuba): aviso em volta do chefe; quem ficar dentro é paralisado.
  selo: Object.freeze({
    alcance: 260,   // só usa com o alvo até esta distância
    raio: 150,
    aviso: 1.4,     // segundos de aviso no chão antes de fechar
    duracao: 2,     // segundos paralisado
    dano: 0.6,      // fração do ataque do chefe
    primeira: 6,    // segundos até o primeiro selo
    recarga: 12
  })
});
