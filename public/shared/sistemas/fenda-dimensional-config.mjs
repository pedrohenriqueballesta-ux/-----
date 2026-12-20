// Fenda Dimensional (pedido do Pedro, 19/12/2026; ideia das Echo Raids do Tibia, com arte e nomes nossos). Valores PROVISÓRIOS.
// Caçando numa hunt, de tempos em tempos um mob comum da cópia do jogador vira uma Fenda Dimensional parada no chão.
// Só o jogador pisa nela (o Auto Hunt não ativa): a fenda se rompe na Invasão da Fenda, um bando do mesmo mob que some
// depois de alguns minutos. Cada invasor dá drop dobrado e conta 3 abates no Bestiário.
// Etapas (todas feitas): 1) fenda + invasão de mobs normais; 2) invasão menor de mobs influenciados; 3) Guardião da Fenda.
export const FENDA = Object.freeze({
  intervalo: Object.freeze([20 * 60, 40 * 60]),   // segundos caçando na hunt até a próxima fenda (sorteado)
  intervaloGodMode: 15,                             // com God Mode, para testar
  janela: 10 * 60,       // o relógio só anda até 10 min depois do último abate (parado na hunt não conta)
  raioPisar: 26,         // distância do centro da fenda que a ativa
  duracao: 10 * 60,      // segundos até os invasores que sobraram sumirem
  invasores: 8,          // bando normal
  // Etapa 2 (Pedro, 19/12/2026): ao romper, sorteia o tipo da invasão. Guardião é a etapa 3: até lá, os 10% dele chamam o bando normal.
  chances: Object.freeze({ normal: .6, influenciado: .3, guardiao: .1 }),
  influenciados: Object.freeze({ quantidade: 4, vida: 3, ataque: 2 }),   // bando menor e mais forte, com o mesmo drop dobrado
  // Etapa 3 (Pedro, 19/12/2026): Guardião da Fenda chega com o bando normal; perto dele os invasores batem 30% mais forte.
  // Recompensa (Pedro): drop triplo e 10 abates no Bestiário. Vida, ataque, tamanho e alcance da aura: PROVISÓRIOS.
  guardiao: Object.freeze({ vida: 8, ataque: 2.5, escala: 1.35, raio: 200, fortalece: 1.3, fatorDrop: 3, abatesBestiario: 10 }),
  raioInvasao: 110,      // os invasores nascem em roda em volta da fenda
  fatorDrop: 2,          // chance de drop dos invasores (todos os itens do mob)
  abatesBestiario: 3     // cada invasor conta 3 abates no Bestiário
});
