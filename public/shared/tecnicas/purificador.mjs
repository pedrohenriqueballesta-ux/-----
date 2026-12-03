import { CONFIG } from '../nucleo/config.mjs';

// Purificador de Almas (Pedro, 02/12/2026): técnica exclusiva do Goku na forma Gogeta. A esfera prismática nasce na
// mão (folha 05 do Gogeta), voa até o mob selecionado (persegue e acerta) e explode na purificação. Só dano.
// Números PROVISÓRIOS para o balanceamento: ×35 do ataque, 60 Ki, recarga de 15 s, alcance de 10 tiles.
export const PURIFICADOR = Object.freeze({
  id: 'purificador', nome: 'Purificador de Almas', forma: 'gogeta',
  nivel: CONFIG.skills.gogeta,
  dano: 35, custo: 60, recarga: 15,
  alcance: 320,          // 10 tiles de 32
  carga: 0.75,           // colunas 0–2 da folha 05 (a esfera cresce na mão)
  poseDisparo: 0.3,      // coluna 3 (lançamento)
  velocidade: 620,
  impacto: 0.64,         // 8 quadros de 0,08 s (só a parte A: estouro, espiral e anel; Pedro, 02/12)
  mao: 22, alturaMao: 44,
  icone: '/assets/skills/purificador/icone.png'
});
export const usaPurificador = p => p?.vocacao === 'goku' && p?.forma === PURIFICADOR.forma;
