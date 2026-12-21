// Sistema de Prey (pedido do Pedro, 16/12/2026): como o do Tibia, com estas diferenças decididas por ele:
// - 1 slot de prey por personagem; o 2º slot é permanente e se libera na Store por 200 moedas premium (Pedro,
//   16/12/2026), como o slot permanente do Tibia. Cada slot tem lista, giro grátis e preço próprios; os Prey Cards
//   são os mesmos. A mesma criatura não aparece nos dois slots (como no Tibia);
// - a lista sorteia 3 criaturas (o Tibia mostra 9), entre TODOS os mobs e chefes do jogo, e o jogador escolhe 1;
// - o Prey Card faz o papel do Prey Wildcard: 1 troca o bônus (e o tempo volta a 2 h), 5 escolhem a criatura direto;
//   ao acabar o tempo, 1 renova com bônus novo ou 5 renovam com o mesmo bônus (caixas de opção, uma de cada vez);
// - o tempo (2 h) só desce caçando, como no Tibia: matando qualquer monstro, em qualquer hunt; para na zona segura
//   e depois de um tempo sem matar (Pedro, 16/12/2026).
// Números de bônus, custo em Zeni e estrelas iniciais são PROVISÓRIOS (inspirados no Tibia), para medir em jogo.
export const PREY = Object.freeze({
  tamanhoLista: 3,
  slots: 2,                          // 1 livre + 1 liberado na Store
  precoSlot: 200,                    // moedas premium para liberar o 2º slot (decisão do Pedro)
  pacoteStore: Object.freeze({ cards: 10, preco: 100 }), // Store: 10 Prey Cards por 100 moedas (decisão do Pedro)
  duracao: 2 * 3600,                 // segundos de caça
  janelaCaca: 120,                   // PROVISÓRIO: segundos depois do último abate em que o tempo ainda desce
  intervaloGratis: 20 * 3600 * 1000, // nova lista grátis a cada 20 h (tempo real, em ms)
  zeniPorNivel: 10,                  // PROVISÓRIO: preço base da nova lista antes das 20 h = nível × 10 Z
  // Cada giro pago dobra o preço (Pedro, 16/12/2026: com poucos mobs, girar até achar um chefe ficaria barato demais).
  // O giro grátis das 20 h volta o preço ao base. Teto do expoente só para o número não explodir.
  maxDobras: 20,
  card: 'prey-card',
  cards: Object.freeze({ bonus: 1, escolher: 5, lock: 5, autoBonus: 1 }),
  estrelasIniciais: Object.freeze([1, 7]), // PROVISÓRIO: bônus de uma prey nova sai entre 1 e 7 estrelas
  estrelasMaximas: 10,
  // Percentual por estrela (PROVISÓRIO): base com 1 estrela + passo por estrela a mais.
  bonus: Object.freeze({
    dano: Object.freeze({ nome: 'Dano causado', base: 7, passo: 2 }),     // 7% a 25%
    reducao: Object.freeze({ nome: 'Dano recebido', base: 12, passo: 2 }), // −12% a −30%
    xp: Object.freeze({ nome: 'Experiência', base: 13, passo: 3 }),        // 13% a 40%
    loot: Object.freeze({ nome: 'Chance de loot', base: 13, passo: 3 })    // 13% a 40% (relativo)
  })
});

export const TIPOS_BONUS_PREY = Object.freeze(Object.keys(PREY.bonus));
export const percentualPrey = (tipo, estrelas) => PREY.bonus[tipo] ? PREY.bonus[tipo].base + PREY.bonus[tipo].passo * (estrelas - 1) : 0;
