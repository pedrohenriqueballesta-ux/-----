// Paletas amostradas no cabelo e na energia das artes do Vegeta.
// As paletas de Blue e Ultra Ego foram escolhidas a partir dos ícones.
const PERFIL_GOD = {
  intensidade: .74, opacidade: 1, variacaoOpacidade: .08, ganhoAlpha: 3.5,
  escala: 1.14, ancoraY: .87, intervaloMs: [101, 155], pausa: .19
};

export const RAIOS_POR_FORMA = {
  piccolo: {
    fusaoKami: {
      ...PERFIL_GOD, ganhoAlpha: 1,
      paleta: [[32,184,75],[57,255,20],[140,255,50],[217,255,179],[255,255,255]]
    }
  },
  boo: { kidBoo: { ...PERFIL_GOD, cor: [252, 129, 164], brilho: [214, 61, 118] } },
  vegeta: {
    ssj: {
      cor: [241, 162, 17], brilho: [210, 126, 2], intensidade: .64,
      opacidade: .96, variacaoOpacidade: .15, ganhoAlpha: 3,
      escala: 1.17, ancoraY: .88, intervaloMs: [110, 160], pausa: .24
    },
    ssjGod: {
      ...PERFIL_GOD, cor: [252, 50, 121], brilho: [242, 24, 77]
    },
    ssjBlue: {
      cor: [79, 229, 254], brilho: [2, 253, 254], intensidade: .96,
      opacidade: 1, variacaoOpacidade: .08, ganhoAlpha: 3.5,
      escala: 1.17, ancoraY: .88, intervaloMs: [81, 131], pausa: .11
    },
    ultraEgo: {
      cor: [193, 132, 231], brilho: [139, 104, 164], intensidade: 1,
      opacidade: 1, variacaoOpacidade: .08, ganhoAlpha: 3.5,
      escala: 1.17, ancoraY: .88, intervaloMs: [70, 128], pausa: .08
    }
  }
};
