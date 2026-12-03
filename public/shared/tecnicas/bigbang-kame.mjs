import { CONFIG } from '../nucleo/config.mjs';

// Big Bang Kamehameha (Pedro, 03/12/2026): técnica exclusiva do Goku na forma Vegetto. Na folha do Vegetto ele abre os
// braços, forma uma esfera em cada mão, junta as duas no peito e dispara; a esfera vermelha com o anel escuro voa até
// o mob selecionado (persegue e acerta) e estoura num eclipse com explosão carmesim. Só dano.
// Números PROVISÓRIOS escolhidos pelo Pedro: ×45 do ataque, 75 Ki, recarga de 18 s; alcance de 10 tiles.
// (Não confundir com o Big Bang Attack do Vegeta, `bigBangAttack`.)
export const BIG_BANG_KAME = Object.freeze({
  id: 'bigBangKame', nome: 'Big Bang Kamehameha', forma: 'vegito',
  nivel: CONFIG.skills.vegito,
  dano: 45, custo: 75, recarga: 18,
  alcance: 320,          // 10 tiles de 32
  carga: 0.9,            // colunas 0–2 da folha (abre os braços, uma esfera em cada mão, junta no peito)
  poseDisparo: 0.3,      // coluna 3 (disparo)
  velocidade: 600,
  impacto: 0.64,         // 8 quadros de 0,08 s
  mao: 24, alturaMao: 42,
  icone: '/assets/skills/bigbang-kame/icone.png'
});
export const usaBigBangKame = p => p?.vocacao === 'goku' && p?.forma === BIG_BANG_KAME.forma;
