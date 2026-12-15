export const RECUPERACAO_POCAO = Object.freeze({ ki: 50, 'pocao-energia': 100 });
export const PRECOS_POCOES = Object.freeze({ ki: 250, 'pocao-energia': 300 });

// Consumíveis obtidos por loot. Comidas compartilham um efeito e poções compartilham a recarga.
export const CONSUMIVEIS_LOOT = Object.freeze({
  'fruta-namek': Object.freeze({ tipo: 'comida', duracao: 60, hpPorSegundo: 0, kiPorSegundo: 1 }),
  'carne-porunga': Object.freeze({ tipo: 'comida', duracao: 60, hpPorSegundo: 6, kiPorSegundo: 2 }),
  'carne-dinossauro': Object.freeze({ tipo: 'comida', duracao: 75, hpPorSegundo: 4, kiPorSegundo: 0 }),
  'carne-oozaru': Object.freeze({ tipo: 'comida', duracao: 90, hpPorSegundo: 5, kiPorSegundo: 3 }),
  'pocao-energia': Object.freeze({ tipo: 'pocao', hp: RECUPERACAO_POCAO['pocao-energia'] })
});
