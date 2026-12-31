import { TIPOS_CHEFE } from './recompensas-mobs.mjs';
import { FORJA, idComTier, tierMaximo, textoEfeitoTier } from './forja-config.mjs';
import { CONSUMIVEIS_LOOT, PRECOS_POCOES } from '../tecnicas/consumiveis-loot.mjs';
import { JARRA_SELADA } from './jarra-selada-config.mjs';
import { PASSAGEM_INFERNAL } from './passagem-infernal-config.mjs';
import { LUA_DE_SANGUE } from './lua-de-sangue.mjs';
import { ITENS_PREMIUM } from './itens-premium.mjs';

// Chances-base independentes por abate. O catálogo aplica os multiplicadores globais antes de expor as chances ao jogo.
const recursos = [
  // Materiais temáticos e recompensas de chefes usam os itens e ícones do catálogo.
  // Também no Zarbon (22%) e no Dodoria (25%), chances exatas (pedido do Pedro, 17/12/2026; DROPS_SEM_AJUSTE). PROVISÓRIO.
  ["minerio","Aglomerado de Minério",0.22,27,"comum",{"zarbon":0.22,"dodoria":0.25,"guerreiro":0.22,"veterano":0.26,"ranged":0.22,"subboss":0.4,"broly":0.35,"tsufuruGuerreiro":0.27,"tsufuruGeneral":0.32,"roboMai":0.3,"roboShu":0.34,"roboPilaf":0.42,"maquinaPilaf":1,"androide18":0.43,"androide17":0.5,"androide16":0.6,"cellJr":0.3,"cellImperfeito":0.38,"taoCyborg":1,"tenshinhanBoss":1,"mestreTsuru":1,"c20":1,"cellSemiperfeito":0.6,"cellPerfeito":0.8,"androide17Pos":0.38,"androide18Pos":0.32}],
  // Saga do Cell (25/11/2026): o C20 derruba o Bilhete de Ouro do Dr. Gero (50%), que libera a primeira task. Leve e sem valor de venda alto.
  ["bilhete-laboratorio","Bilhete de Ouro do Dr. Gero",0.01,5,"raro",{"c20":0.5}],
  // Prey Card (16/12/2026): vem da recompensa diária e fica guardado até o sistema de prey existir. Ícone provisório.
  // Épico para não ter venda ao NPC nem cair no Vender Tudo.
  // Núcleo da Forja (16/12/2026): o Exalted Core do Tibia. Cai de todos os chefes (3% exatos) e vem na Store.
  // Épico para não ter venda ao NPC nem cair no Vender Tudo; negociável no market. Ícone: arte do Pedro, fundo preto
  // tirado pela luminosidade e centralizado em 144×144. Peso e preço PROVISÓRIOS.
  [FORJA.nucleo,"Núcleo da Forja",0.01,500,"epico",Object.fromEntries([...TIPOS_CHEFE].map(tipo => [tipo, FORJA.chanceNucleoChefe]))],
  // Jarra Selada (19/12/2026): o Fragmento de Selo cai de todo mob comum de hunt (game.mjs, como o Cristal Azul); 20 viram
  // uma Jarra Selada no Dr. Brief. A jarra é épica (sem venda ao NPC nem Vender Tudo) e negociável. Peso e preço PROVISÓRIOS.
  [JARRA_SELADA.fragmento,"Fragmento de Selo",0.01,30,"incomum","!jarra-selada"],
  [JARRA_SELADA.jarra,"Jarra Selada",0.5,5000,"epico","!jarra-selada"],
  // Passagem Infernal (20/12/2026): o Fragmento do Inferno cai do C17 Infernal da task (50%, game.mjs); 5 viram uma
  // Passagem Infernal no Dr. Brief, que leva à Sala Infernal do Super C17. Os dois são épicos (sem venda ao NPC nem
  // Vender Tudo) e negociáveis, como os da Jarra Selada. Peso e preço PROVISÓRIOS.
  [PASSAGEM_INFERNAL.fragmento,"Fragmento do Inferno",0.01,600,"epico","!passagem-infernal"],
  [PASSAGEM_INFERNAL.passagem,"Passagem Infernal",0.05,5000,"epico","!passagem-infernal"],
  // Lua Cheia (Lua de Sangue, 22/12/2026): o Dr. Brief forja com 100 de cada cristal + zeni; usada na zona segura dos
  // Campos de Lava, liga a Lua de Sangue de quem usou (+2 h se já ativa). Épica e negociável. Peso e preço PROVISÓRIOS.
  [LUA_DE_SANGUE.item,"Lua Cheia",0.1,20000,"epico","!lua-de-sangue"],
  ["antenas-namek","Antenas Namekuseijins",0.05,13,"comum",{"guerreiro":0.33,"veterano":0.34,"nail":0.42,"piccoloDaimaoh":0.38}],
  ["asas-namek","Asas de Inseto de Namek",0.03,6,"comum",{"inseto":0.36}],
  ["carne-oozaru","Carne de Oozaru",0.44,30,"epico",{"oozaru":0.48,"oozaruGuerreiro":0.6,"oozaruDourado":0.9}],
  // Dinossauros do Vale da Cachoeira (primeira hunt, 25/11/2026): peso, preço e chances PROVISÓRIOS. Ícone: arte do
  // Pedro (01/12/2026), só recortada do fundo magenta e reduzida para 144×144, sem mudar as cores.
  ["carne-dinossauro","Carne de Dinossauro",0.4,6,"incomum",{"estegossauro":0.3,"triceratops":0.32,"espinossauro":0.36,"tiranossauro":0.42}],
  ["circuito-tsufu","Circuito Tsufu",0.08,56,"incomum",{"tsufuruGuerreiro":0.27,"tsufuruGeneral":0.33,"hatchiyack":0.45}],
  ["cristal-azul","Cristal Azul",0.09,21,"comum",{}],
  ["cristal-esmeralda","Cristal Esmeralda",0.1,112,"incomum",{"piccoloDaimaoh":0.23,"neva":1,"boss":1,"porunga":0.16,"nail":0.16,"androide18":0.18,"androide17":0.24,"androide16":0.3,"cellImperfeito":0.13}],
  ["cristal-vermelho","Cristal Vermelho",0.13,210,"raro",{"hatchiyack":0.035,"oozaruDourado":1,"freezaBoss":1,"freezaTerceira":1,"oozaru":0.035,"oozaruGuerreiro":0.1,"boss":0.42,"neva":0.52,"maquinaPilaf":0.12,"taoCyborg":0.6,"tenshinhanBoss":0.6,"mestreTsuru":0.6,"c20":0.25,"androide16":0.12,"c17Infernal":0.6,"superC17":1,"reiVegeta":0.17,"broly":0.24,"cellPerfeito":1}],
  ["ferrao-namek","Ferrão de Inseto de Namek",0.07,9,"comum",{"inseto":0.24}],
  // Também no Cell Imperfeito, 11% exatos; Dodoria 15% e Zarbon 19% exatos (pedidos do Pedro, 17/12/2026; chance final
  // em DROPS_SEM_AJUSTE). PROVISÓRIO.
  ["fragmento-saiyajin","Fragmento de Armadura Saiyajin",0.23,72,"comum",{"cellImperfeito":0.11,"nappa":0.32,"raditz":0.36,"bardock":0.42,"reiVegeta":0.62,"broly":0.57,"dodoria":0.15,"taoPaiPai":0.24,"chaos":0.24,"zarbon":0.19,"tenshinhan":0.3,"freezaBoss":0.74,"oozaru":0.2,"oozaruGuerreiro":0.34,"oozaruDourado":0.82}],
  ["fruta-namek","Fruta de Namek",0.08,7,"comum",{"passaro":0.36,"inseto":0.15,"guerreiro":0.22}],
  ["manto-rasgado","Manto Branco Rasgado",0.18,144,"raro",{"piccoloDaimaoh":0.07,"nail":0.03,"neva":0.72}],
  ["pele-oozaru","Pele de Oozaru",0.31,118,"incomum",{"oozaru":0.31,"oozaruGuerreiro":0.46,"oozaruDourado":1}],
  ["carne-porunga","Carne de Porunga",0.24,19,"raro",{"porunga":0.34,"boss":0.9}],
  ["garra-porunga","Garra de Porunga",0.12,102,"incomum",{"porunga":0.24,"boss":1}],
  // O chefe Yamcha também solta esta poção, em quantidade (DROPS_EM_QUANTIDADE, mais abaixo).
  ["pocao-energia","Poção de Energia",0.10,PRECOS_POCOES['pocao-energia']/2,"incomum",{"veterano":0.11,"tsufuruGeneral":0.16,"subboss":0.24,"dodoria":0.12,"taoPaiPai":0.12,"chaos":0.12,"zarbon":0.19,"tenshinhan":0.19}],
  ["presa-oozaru","Presa de Oozaru",0.2,255,"raro",{"oozaru":0.085,"oozaruGuerreiro":0.15,"oozaruDourado":1}],
  ["scouter-danificado","Scouter Saiyajin Danificado",0.08,96,"incomum",{"raditz":0.21,"bardock":0.25,"reiVegeta":0.3,"dodoria":0.13,"taoPaiPai":0.13,"chaos":0.13,"zarbon":0.18,"tenshinhan":0.18,"freezaBoss":0.48,"oozaruGuerreiro":0.13,"oozaruDourado":0.44}],
];

// ID, nome, kg, preço base, raridade, slot, nível, defesa, Ki/s, ataque, fonte.
const equipamentos = [
  // Restaurada na Bulma (pedido do Pedro, 17/12/2026): defesa 15, 1,5 Ki/s e 2 de vida/s (em EXTRAS_EQUIPAMENTO). PROVISÓRIO.
  // Drop de sorte no Dodoria e no Zarbon, 0,02% exatos (~1 a cada 5.000 abates; restaurar leva ~800): PROVISÓRIO.
  ["armadura-saiyajin","Armadura Saiyajin",5.8,430,"raro","peito",65,15,1.5,0,{"nappa":0.0135,"raditz":0.011,"bardock":0.0085,"reiVegeta":0.021,"dodoria":0.0002,"zarbon":0.0002}],
  // Defesa 1 → 3 (pedido de 16/12/2026, PROVISÓRIO).
  // Também 22% na Máquina do Pilaf (16/12/2026, chance final: DROPS_SEM_AJUSTE). PROVISÓRIO.
  ["faixa-treino","Faixa de Treino",0.18,35,"comum","cinto",8,3,0.2,0,{"guerreiro":0.015,"veterano":0.021,"maquinaPilaf":0.22}],
  // 21/12/2026 (pedido do Pedro): nível 96 → 280, defesa 20 → 23, Ki/s 1,4 → 3,6 (peças da hunt da Floresta Seca, 300–380). PROVISÓRIO.
  ["armadura-bardock","Armadura de Bardock",6.2,1000,"raro","peito",280,23,3.6,0,{"bardock":0.0085,"reiVegeta":0.0014}],
  // Era "Bandana de Bardock" (nível 86, defesa 4). Pedido do Pedro, 16/12/2026: nome, nível 70, defesa 7 e 10% exatos
  // no Comandante Sentinela BOSS (chance final em DROPS_SEM_AJUSTE). O id fica, para não perder as já obtidas. PROVISÓRIO.
  ["bandana-bardock","Bandana de Guerreiro",0.22,480,"raro","cabeca",70,7,1.1,0,{"bardock":0.0135,"raditz":0.003,"subboss":0.1}],
  // 21/12/2026 (pedido do Pedro): nível 90 → 280, defesa 8 → 12, Ki/s 0,75 → 2,1. PROVISÓRIO.
  ["botas-bardock","Botas de Bardock",2.02,690,"raro","botas",280,12,2.1,0,{"bardock":0.0105,"raditz":0.0026,"nappa":0.0014}],
  // 21/12/2026 (pedido do Pedro): nível 90 → 280, defesa 9 → 13, Ki/s 1,25 → 2,2. PROVISÓRIO.
  ["calca-bardock","Calça de Bardock",1.9,560,"raro","calca",280,13,2.2,0,{"bardock":0.012,"raditz":0.0032}],
  // Set do Broly (pedido de 28/12/2026): o set da Grande Cratera (830–1000), exclusivo do Broly. Identidade: força bruta, com
  // ataque fixo na armadura, que vale para soco, técnicas, chefes e PvP. Entre o set do Goku e o da Força Freeza. Chances
  // exatas: botas 0,004% (~190 h), calça 0,006% (~130 h) e traje 0,003% (~255 h). Antes: níveis 132–145. PROVISÓRIO.
  ["botas-broly","Botas de Broly",2.35,13000,"epico","botas",830,32,5.8,25,{"broly":0.00004}],
  ["calca-broly","Calça de Broly",2.7,10000,"epico","calca",830,29,5.6,35,{"broly":0.00006}],
  ["traje-broly-super","Traje de Broly Super",5.35,16000,"epico","peito",830,47,6.2,60,{"broly":0.00003}],
  ["bastao-magico","Bastão Mágico",1.35,135,"incomum","arma",22,1,0.38,7,{"nail":0.013,"neva":0.07,"boss":0.24}],
  // Espada do Yamcha (pedido de 15/12/2026): drop de 15% do chefe Yamcha, sem nível mínimo. Atk 14 = ataque físico
  // ×1,28. Preço base 8000 para a venda ao NPC dar 1000 Z (equipamento de drop vende a 12,5% do preço base). PROVISÓRIO.
  ["espada-yamcha","Espada do Yamcha",3.2,8000,"raro","arma",1,0,0.52,14,{"yamchaBoss":0.15}],
  // Set do Janemba (Pedro, 01/12/2026): botas e chifres saíram de Dodoria, Zarbon e Freeza BOSS e esperam o mob
  // Janemba, como a espada. Os ids antigos ficam para não mexer em quem já tem as peças no save.
  ["botas-blindadas-roxas","Botas do Janemba",2.82,620,"raro","botas",72,9,0.56,0,"@Janemba"],
  ["botas-brancas","Botas Brancas de Treino",1.03,72,"comum","botas",12,2,0.27,0,{"veterano":0.017,"subboss":0.045}],
  // Equipamentos da Cratera de Nail, hunt 570–690 (pedido de 28/12/2026): melhores que os de Bardock e piores que os do Goku;
  // identidade: vida por segundo (EXTRAS_EQUIPAMENTO). Chances exatas (DROPS_SEM_AJUSTE). PROVISÓRIO.
  // Botas de Faixas Azuis e Calça Roxa: só do Nail e do Piccolo Daimaoh (~56 h e ~75 h de caça). Botas: nível 34 → 570, defesa
  // 5 → 14, Ki/s 0,58 → 2,6; saíram da Neva. Calça: nível 18 → 570, defesa 3 → 15, Ki/s 0,51 → 2,7. Incomum → Épico.
  ["botas-faixas-azuis","Botas de Faixas Azuis",1.34,3500,"epico","botas",570,14,2.6,0,{"nail":0.00004,"piccoloDaimaoh":0.00008}],
  // Set do Vegeta (pedido de 28/12/2026): o set de entrada da Grande Cratera, abaixo do set do Trunks, com identidade de ritmo
  // (menos recarga). Nível 470 porque também cai do Oozaru Dourado nos Campos de Lava. Chances exatas: no Rei Vegeta, botas
  // 0,015% (~38 h), calça 0,02% (~29 h) e armadura 0,012% (~48 h); no Oozaru Dourado, as de antes. PROVISÓRIO.
  ["botas-vegeta","Botas de Vegeta",2.36,6000,"epico","botas",470,20,3.8,0,{"reiVegeta":0.00015,"oozaruDourado":0.1395}],
  ["botas-treino","Botas de Prática",0.88,45,"comum","botas",7,1,0.22,0,{"guerreiro":0.018,"veterano":0.024,"yamchaBoss":0.4}],
  ["brincos-potara","Brincos Potara",0.12,20000,"lendario","colar",240,5,5.7,0,"@Shin e fusões"],
  ["armadura-c17","Armadura do Androide 17",4.15,2600,"epico","peito",155,19,3.2,0,{"androide17":0.009,"androide17Pos":0.004,"c17Infernal":0.06,"superC17":0.12}],
  // 21/12/2026 (pedido do Pedro): Ki/s 3,9 → 4; +600 de vida e de Ki máximos (EXTRAS_EQUIPAMENTO); Botas 2,65 → 3 Ki/s e velocidade +20; Calça
  // 2,75 → 3,1 Ki/s; Capacete 2,6 → 3,2 Ki/s e +400 de vida e de Ki. Ficam acima das peças da Floresta Seca. PROVISÓRIO.
  ["armadura-cell","Armadura de Cell",6.85,7500,"lendario","peito",210,29,4,0,{"cellPerfeito":0.19}],   // 20/12/2026: −10 pontos (saga repetível)
  ["botas-cell","Botas de Cell",2.53,4100,"epico","botas",195,16,3,0,{"cellSemiperfeito":0.07,"cellPerfeito":0.16}],   // 20/12/2026: −10 pontos
  ["calca-cell","Calça de Cell",2.26,4600,"epico","calca",199,17,3.1,0,{"cellSemiperfeito":0.12,"cellPerfeito":0.22}],   // 20/12/2026: −10 pontos
  ["capacete-cell","Capacete de Cell",1.64,4950,"epico","cabeca",205,13,3.2,0,{"cellPerfeito":0.2}],   // 20/12/2026: −10 pontos
  ["calca-artes-marciais","Calça de Artes Marciais",0.95,115,"incomum","calca",18,4,0.34,0,{"guerreiro":0.0115,"veterano":0.0165,"subboss":0.04}],
  // Calça Roxa de Gohan (pedido de 28/12/2026): era item futuro; agora é a recompensa da task do Dodoria (Cânions), no lugar da
  // Calça de Vegeta e com os atributos que ela tinha. Nível 62 → 112, defesa 7 → 11, Ki/s 1,35 → 1,2. PROVISÓRIO.
  ["calca-gohan","Calça Roxa de Gohan",1.14,640,"raro","calca",112,11,1.2,0,"#task-vegeta-canions"],
  ["calca-roxa","Calça Roxa de Treino",0.93,3800,"epico","calca",570,15,2.7,0,{"nail":0.00003,"piccoloDaimaoh":0.00006}],
  ["calca-saiyajin","Calça Saiyajin Azul",1.53,250,"incomum","calca",48,5,0.52,0,{"nappa":0.023,"raditz":0.031,"bardock":0.037}],
  ["capacete-chifres","Chifres do Janemba",1.56,850,"raro","cabeca",96,11,0.8,0,"@Janemba"],
  ["armadura-shin-elite","Armadura Celestial de Elite",4.75,24000,"lendario","peito",245,35,6.4,0,"@Shin de Elite"],
  ["calca-shin-elite","Calça Celestial de Elite",1.45,11000,"epico","calca",230,13,3.9,0,"@Shin de Elite"],
  ["espada-janemba","Espada de Janemba",5.7,29000,"lendario","arma",265,5,4.5,49,"@Janemba"],
  // Set da Força Freeza (Pedro, 10/12/2026): a chance da peça acompanha a força da forma. O Freeza 3ª Forma, mais forte,
  // fica como estava; o Freeza BOSS, mais fraco, derruba 10% menos (×0,9).
  // Rebalanceamento (pedido de 15/12/2026): cada peça custa ~3.000–3.700 h de caça (chefes Lendários do sorteio), então
  // os atributos seguem a dificuldade de obter, não o nível (o nível de uso será ajustado depois), com atributos extras
  // em EXTRAS_EQUIPAMENTO. Identidade (decisão de 15/12/2026): o set Freeza é o "casca grossa" (mais
  // defesa, de propósito acima da Armadura do C17 Infernal); a do C17 é utilidade (velocidade para PvP futuro e para
  // chegar antes nos mobs, o que sobe o XP/h). Antes: armadura 26 / 2,55 · botas 14 / 1,8 · capacete 13 / 1,72 · cintura 10 / 1,32. PROVISÓRIO.
  // Força Freeza (pedido de 28/12/2026): o set mais resistente e o mais difícil (os dois Freezas são chefes Lendários). Nível 570 nas
  // quatro peças (eram 116–140), mais Ki/s, vida/s e % de defesa; defesa fixa e chances não mudam. +120 de ataque (60 / 35 / 25), igual ao set do Broly:
  // na simulação da hunt o set só de resistência perdia em XP para ele. A Proteção de Cintura passa de Rara a Épica, para não ser vendida ao NPC por engano. PROVISÓRIO.
  ["armadura-freeza","Armadura da Força Freeza",6.71,4600,"epico","peito",570,52,9,60,{"freezaBoss":0.18,"freezaTerceira":0.2}],
  ["botas-freeza","Botas da Força Freeza",2.31,2250,"epico","botas",570,41,8.6,25,{"freezaBoss":0.216,"freezaTerceira":0.24}],
  ["capacete-freeza","Capacete da Força Freeza",1.78,2150,"epico","cabeca",570,24,7.5,0,{"freezaBoss":0.225,"freezaTerceira":0.25}],
  // Peça da Força Freeza: só do Freeza BOSS (Pedro, 01/12/2026: saiu de Dodoria e Zarbon).
  // Rebalanceada com o set (15/12/2026): defesa 10 → 36, Ki/s 1,32 → 6,6, mais velocidade a pé e recarga. PROVISÓRIO.
  ["saia-freeza","Proteção de Cintura da Força Freeza",1.37,1560,"epico","calca",570,36,8.4,35,{"freezaBoss":0.198,"freezaTerceira":0.22}],
  ["colete-fusao","Colete Metamoru",2.85,14000,"epico","peito",220,21,5.4,0,"@Gogeta ou Gotenks"],
  ["calca-fusao","Calça Metamoru",1.48,14500,"epico","calca",222,19,4.8,0,"@Gogeta ou Gotenks"],
  // Botas do Futuro (pedido de 28/12/2026): eram item futuro do Trunks; agora são o drop raro do Androide 16 nas Montanhas
  // Nevadas (690–830), 0,01% exato (~180 h de caça). Entram no lugar das Botas do Montanhista, que usam a arte das Botas
  // Brancas. Nível 123 → 690, defesa 11 → 26, Ki/s 2,05 → 4,8, Raro → Épico: acima das do Goku. PROVISÓRIO.
  ["botas-futuro","Botas do Futuro",1.76,8500,"epico","botas",690,26,4.8,0,{"androide16":0.0001}],
  ["botas-gogeta","Botas de Gogeta",1.55,15500,"lendario","botas",245,20,5.0,0,"@Gogeta"],
  ["traje-gohan","Traje de Gohan",2.45,1200,"raro","peito",72,11,1.7,0,"@Gohan"],
  // Armadura do Goku (Pedro, 01/12/2026): antigo "Gi de Goku" (mesmo id e arte), com os atributos da Couraça Vulcânica,
  // que deixou de existir. Fontes exclusivas: task dos Oozarus (Campos de Lava) e Oozaru Dourado BOSS, 2% por abate
  // (PROVISÓRIO; a escala de chefe .45 é aplicada em calibrarDrops: .044445 × .45 = 2%).
  ["gi-goku","Armadura do Goku",6.8,9600,"epico","peito",470,42,5.2,0,{"oozaruDourado":0.044445}],
  ["gi-goku-costas","Gi de Goku com Kanji",2.73,3200,"epico","peito",155,18,3.4,0,"@Goku"],
  // Rebalanceamento do set do Goku (pedido de 28/12/2026): mais forte que o do Cell, por ser mais difícil de conseguir. O Cell
  // fica com a vida; o Goku, com o ataque das técnicas de Ki e a Cura de Vida (EXTRAS_EQUIPAMENTO). Armadura e calça mantêm
  // os atributos. Botas: nível 70 → 470, defesa 6 → 22, Ki/s 1,38 → 4,2, Raro → Épico (fora do Vender Tudo). PROVISÓRIO.
  ["botas-goku","Botas de Goku",1.48,6800,"epico","botas",470,22,4.2,0,"@Goku"],
  ["calca-goku","Calça de Goku",1.42,19000,"lendario","calca",235,23,4.55,0,"@Goku"],
  ["traje-saiyaman","Traje do Grande Saiyaman",2.98,3800,"epico","peito",175,23,2.9,0,"@Grande Saiyaman"],
  ["capacete-saiyaman","Capacete do Grande Saiyaman",1.12,1800,"raro","cabeca",125,10,1.9,0,"@Grande Saiyaman"],
  ["armadura-hatchiyack","Armadura de Hatchiyack",6.82,460,"raro","peito",52,14,0.72,0,{"hatchiyack":0.0095}],
  ["luvas-hatchiyack","Luvas de Hatchiyack",0.89,445,"raro","braco",52,3,0.83,4,{"hatchiyack":0.0135,"tsufuruGeneral":0.0027}],
  ["capacete-hatchiyack","Capacete de Hatchiyack",1.49,395,"raro","cabeca",51,7,0.65,0,{"hatchiyack":0.012,"tsufuruGeneral":0.0032}],
  // Era item futuro (sem fonte); virou drop exclusivo da Máquina do Pilaf, 25% (16/12/2026). PROVISÓRIO.
  ["gi-goku-crianca","Gi de Goku Criança",1.56,164,"incomum","peito",20,4,0.58,0,{"maquinaPilaf":0.25}],
  // Dropa do Yamcha BOSS com 15% (pedido do Pedro, 16/12/2026; chefe único, sem ajuste de raridade). PROVISÓRIO.
  ["calca-goku-crianca","Calça de Goku Criança",0.73,110,"incomum","calca",16,3,0.4,0,{"yamchaBoss":0.15}],
  // Também nos Guerreiros de Namek, 1% exato (pedido do Pedro, 17/12/2026; chance final em DROPS_SEM_AJUSTE). PROVISÓRIO.
  ["kimono-piccolo","Kimono de Piccolo",2.32,460,"raro","peito",38,7,1.1,0,{"nail":0.0045,"piccoloDaimaoh":0.0083,"neva":0.05,"guerreiro":0.01}],
  ["botas-buu","Botas de Majin Buu",1.92,5700,"epico","botas",208,12,3.25,0,"@Majin Buu"],
  ["capacete-buu","Capuz de Majin Buu",0.85,5150,"epico","cabeca",205,9,3.1,0,"@Majin Buu"],
  ["jaqueta-buu","Jaqueta de Majin Buu",2.95,8200,"lendario","peito",219,23,4.6,0,"@Majin Buu"],
  ["calca-buu","Calça de Majin Buu",1.48,5950,"epico","calca",212,15,3.7,0,"@Majin Buu"],
  // Drop único da Neva BOSS, 10% exatos (pedido de 28/12/2026, com a task dela repetível: ~18 h por Neva). Nível 32 → 570,
  // defesa 4 → 18, Ki/s 0,68 → 3,4, Incomum → Épico; vida por segundo e recarga em EXTRAS_EQUIPAMENTO. PROVISÓRIO.
  ["botas-piccolo","Botas de Piccolo",1.5,5200,"epico","botas",570,18,3.4,0,{"neva":0.1}],
  // Também nos Veteranos de Namek, 0,5% exato (pedido do Pedro, 17/12/2026; chance final em DROPS_SEM_AJUSTE). PROVISÓRIO.
  ["capa-piccolo","Manto de Piccolo",2.95,700,"raro","peito",40,9,1.3,0,{"nail":0.0033,"piccoloDaimaoh":0.0058,"neva":0.04,"boss":0.14,"veterano":0.005}],
  // Manto de Piccolo Daimaoh (pedido de 19/12/2026): só dos chefes. Saiu do Piccolo Daimaoh comum; Neva BOSS 0,99% (2,2% × 0,45)
  // e Rei Piccolo BOSS da Jarra Selada 1,5% exatos, um pouco acima da Neva (PROVISÓRIO). Atributos ainda serão revistos.
  // Atributos (pedido de 19/12/2026, PROVISÓRIO): bons em qualquer nível sem quebrar o começo. Nível 25, defesa fixa baixa (8),
  // 3 Ki/s e bônus em porcentagem que crescem com o personagem (EXTRAS_EQUIPAMENTO): defesa +3%, recarga −2% e vida +3%.
  ["capa-daimaoh","Manto de Piccolo Daimaoh",3.35,960,"raro","peito",25,8,3,0,{"neva":0.022,"reiPiccolo":0.015}],
  // Também nos Veteranos de Namek, 1% exato (pedido do Pedro, 17/12/2026; chance final em DROPS_SEM_AJUSTE). PROVISÓRIO.
  ["turbante-piccolo","Turbante de Piccolo",0.54,290,"incomum","cabeca",32,3,0.8,0,{"nail":0.0135,"piccoloDaimaoh":0.021,"neva":0.06,"boss":0.27,"veterano":0.01}],
  // Também no Comandante Sentinela BOSS, 6% exatos (pedido do Pedro, 16/12/2026; chance final em DROPS_SEM_AJUSTE). PROVISÓRIO.
  ["calca-piccolo","Calça de Piccolo",1.31,350,"raro","calca",36,5,0.91,0,{"nail":0.011,"piccoloDaimaoh":0.0165,"neva":0.055,"subboss":0.06}],
  // 21/12/2026 (pedido do Pedro): nível 84 → 280, defesa 17 → 18, Ki/s 1,03 → 2,9. PROVISÓRIO.
  ["armadura-raditz","Armadura de Raditz",6.4,820,"raro","peito",280,18,2.9,0,{"raditz":0.0125,"nappa":0.0024,"bardock":0.0045}],
  // Também no Cell Imperfeito, 1% exato (pedido do Pedro, 17/12/2026; chance final em DROPS_SEM_AJUSTE). PROVISÓRIO.
  // 21/12/2026 (pedido do Pedro): saiu do Nappa, do Raditz e do Bardock (Floresta Seca).
  ["botas-saiyajin","Botas Saiyajins",1.83,320,"incomum","botas",60,7,0.58,0,{"reiVegeta":0.046,"cellImperfeito":0.01}],
  // 21/12/2026 (pedido do Pedro): nível 102 → 280, Ki/s 1,53 → 2,6. PROVISÓRIO.
  ["scouter-bardock","Scouter Azul de Bardock",0.38,720,"raro","cabeca",280,7,2.6,0,{"bardock":0.007,"reiVegeta":0.0026}],
  ["scouter-raditz","Scouter Verde de Raditz",0.24,610,"raro","cabeca",82,5,1.22,0,{"raditz":0.0125,"nappa":0.0035,"bardock":0.003}],
  // Faixa Saiyajin (pedido de 22/12/2026): versão melhorada da Faixa de Treino (mesmo encaixe). 0,125% exato no Raditz e no Bardock (DROPS_SEM_AJUSTE), média de 800 abates.
  // Defesa 6, 1,5 Ki/s e 1,5 vida/s (EXTRAS_EQUIPAMENTO) do pedido; nível 280 (o das outras peças da Floresta Seca),
  // raridade, peso e preço PROVISÓRIOS. Ícone: arte do Pedro, fundo magenta recortado, 144×144.
  ["faixa-saiyajin","Faixa Saiyajin",0.3,700,"raro","cinto",280,6,1.5,0,{"raditz":0.00125,"bardock":0.00125}],
  ["armadura-shin","Armadura Celestial de Shin",3.3,12000,"epico","peito",210,20,5.15,0,"@Shin"],
  ["botas-shin","Botas Celestiais de Shin",1.28,7850,"epico","botas",201,11,3.8,0,"@Shin"],
  ["calca-shin","Calça Celestial de Shin",1.12,7200,"epico","calca",198,10,3.45,0,"@Shin"],
  // Jaqueta de Trunks (pedido de 28/12/2026): era item futuro; fecha o set do Trunks no Androide 17 das Montanhas Nevadas, 0,005%
  // exato (~150 h). Nível 145 → 690, defesa 17 → 32, Ki/s 3,03 → 4,6: entre a Armadura de Cell e a do Goku. PROVISÓRIO.
  ["jaqueta-trunks","Jaqueta de Trunks",2.41,8500,"epico","peito",690,32,4.6,0,{"androide17":0.00005}],
  // Calça de Trunks (pedido de 28/12/2026): era item futuro; agora é a peça mais acessível das Montanhas Nevadas, 0,01% exato
  // na Androide 18 (~70 h). Nível 120 → 690, defesa 11 → 19, Ki/s 1,9 → 3,5, Raro → Épico: entre a Calça Roxa e a de Goku. PROVISÓRIO.
  ["calca-trunks","Calça de Trunks",1.6,5500,"epico","calca",690,19,3.5,0,{"androide18":0.0001}],
  ["armadura-vegeta","Armadura de Vegeta",6.91,7000,"epico","peito",470,31,4.3,0,{"reiVegeta":0.00012,"oozaruDourado":0.099}],
  // 21/12/2026 (pedido do Pedro): saiu do Bardock e do Nappa (Floresta Seca).
  ["calca-vegeta","Calça de Vegeta",1.67,4500,"epico","calca",470,18,3.3,0,{"reiVegeta":0.0002,"oozaruDourado":0.153}],
  ["traje-vegetto","Traje de Vegetto",3.05,19900,"lendario","peito",235,25,6.1,0,"@Vegetto"],
  ["calca-vegetto","Calça de Vegetto",1.58,14000,"epico","calca",223,18,4.6,0,"@Vegetto"],
  // Drops do Planalto do Porunga (pedido de 22/12/2026), chances exatas (DROPS_SEM_AJUSTE). PROVISÓRIO.
  // Espada Z: era item futuro (Treino no Mundo dos Kaioshins); agora 2% no Porunga BOSS. Ataque 53 → 40, Ki/s 3,15 → 4,5,
  // defesa 8 e nível 268 mantidos.
  ["espada-z","Espada Z",8.15,32000,"lendario","arma",268,8,4.5,40,{"boss":0.02}],
  // Punho do Dragão: 4% no Porunga BOSS e 0,02% (1 em 5.000, média de 5.000 Porungas antes de bônus de loot) no Porunga
  // comum. Atributos do pedido; raridade e preço base (o das Manoplas da Fronteira, peça de braço parecida) PROVISÓRIOS.
  // Ícone: arte do Pedro com o anel e o espinho repintados de preto, fundo magenta recortado, 144×144.
  ["punho-dragao","Punho do Dragão",2.2,5500,"epico","braco",260,21,2.5,15,{"boss":0.04,"porunga":0.0002}],
  ["bracadeiras-iniciais","Braçadeiras de Iniciante",0.22,2,"comum","braco",1,0,0.09,0,"#inicial"],
  ["calca-inicial","Calça de Iniciante",0.61,4,"comum","calca",1,1,0.1,0,"#inicial"],
  ["botas-iniciais","Botas de Iniciante",0.7,4,"comum","botas",1,0,0.1,0,"#inicial"],
  ["camisa-inicial","Camisa de Iniciante",0.48,5,"comum","peito",1,1,0.14,0,"#inicial"],
  ["manoplas-fronteira","Manoplas da Fronteira",1.05,5500,"epico","braco",295,21,3.4,15,"#task-vegeta-floresta","luvas-hatchiyack"],
  ["botas-batedor","Botas do Batedor",2.2,6800,"epico","botas",380,28,4.3,0,"#task-terra-floresta","botas-vegeta"],
  ["calca-guardiao-cratera","Calça do Guardião da Cratera",1.94,13000,"epico","calca",570,32,5.9,0,"#task-norte","calca-shin-elite"],
  // Sem fonte: a task não a entrega mais e as Botas do Futuro ficaram com o lugar dela na hunt (28/12/2026).
  ["botas-montanhista","Botas do Montanhista",2.6,16500,"lendario","botas",690,37,6.6,0,"#task-terra-neve","botas-brancas"],
  ["lamina-grande-cratera","Lâmina da Grande Cratera",7.8,26000,"lendario","arma",830,24,6.4,80,"#task-vegeta-cratera","espada-z"],
  // Luvas do Super C17 (pedido de 15/12/2026): luvas que ocupam o encaixe da ARMA. 10% exatos no Super C17 BOSS
  // (eram 5% até 29/12/2026: ~655 a 867 h de caça, conforme a classe, somando a Passagem Infernal e o sorteio da hunt)
  // (sem o ajuste de chefe, ver DROPS_SEM_AJUSTE). Lendárias: não vendem ao NPC. Vida/s e recarga em EXTRAS_EQUIPAMENTO.
  // Preço base igual ao da Lâmina da Grande Cratera (referência do Market). Valores PROVISÓRIOS.
  ["luvas-super-c17","Luvas do Super C17",1.5,26000,"lendario","arma",690,20,7,80,{"superC17":0.1}],
  // Armadura do C17 Infernal (pedido de 15/12/2026): 5% exatos no C17 Infernal, chefe de task de luta ÚNICA por
  // personagem; ou seja, ~1 em cada 20 personagens a ganha, os outros só pelo Market. Lendária (sem venda ao NPC).
  // Vida/s +4 e velocidade a pé +30 em EXTRAS_EQUIPAMENTO. Preço base da Lâmina da Grande Cratera. PROVISÓRIO.
  ["armadura-c17-infernal","Armadura do C17 Infernal",5,26000,"lendario","peito",690,50,7,0,{"c17Infernal":0.05}],
  // Chefes da Floresta do Sudeste (pedido de 18/12/2026), chances exatas (DROPS_SEM_AJUSTE). Defesa, Ki/s, ataque e
  // chances do Pedro; nível, raridade, peso e preço PROVISÓRIOS. Vida/s da espada e vida/Ki máximos do chapéu em
  // EXTRAS_EQUIPAMENTO. Ícones: arte do Pedro, fundo magenta recortado e centralizada em 144×144.
  ["capacete-tao-pai-pai","Capacete de Tao Pai Pai",1.4,900,"raro","cabeca",60,8,1.8,0,{"taoCyborg":0.07}],
  ["espada-tao-pai-pai","Espada de Tao Pai Pai",2.6,1400,"raro","arma",60,0,1.5,22,{"taoCyborg":0.05}],
  ["chapeu-tsuru","Chapéu do Mestre Tsuru",0.6,2400,"epico","cabeca",70,9,1.5,0,{"mestreTsuru":0.03}],
  ["botas-missao","Botas de Patrulha",0.85,38,"comum","botas",5,1,0.24,0,"#patrulha-inicial"],
  ["armadura-missao","Armadura de Patrulha Saiyajin",2.4,85,"incomum","peito",5,4,0.32,0,"#patrulha-inicial"],
];

// Chefes preservam a vantagem como fonte de equipamento. As vitórias pessoais da saga
// são únicas por personagem e mantêm suas recompensas originais.
const chefesUnicos = new Set(['cellSemiperfeito', 'cellPerfeito', 'c17Infernal', 'yamchaBoss']);
const escalaDropEquipamento = { comum: .35, incomum: .22, raro: .10, epico: .08, lendario: .06 };
const escalaVendaMaterial = { comum: .68, incomum: .56, raro: .50 };

// Itens cuja chance de drop já é a final (não passa pela escala de chefe/raridade). "item:mob" vale só para aquele mob
// (a Faixa de Treino segue escalada nos Namekianos e tem 22% exatos na Máquina do Pilaf).
const DROPS_SEM_AJUSTE = new Set(['luvas-super-c17', 'armadura-c17-infernal', 'gi-goku-crianca', 'faixa-treino:maquinaPilaf', 'calca-piccolo:subboss', 'bandana-bardock:subboss',
  'capa-piccolo:veterano', 'kimono-piccolo:guerreiro', 'turbante-piccolo:veterano',
  'botas-saiyajin:cellImperfeito', 'fragmento-saiyajin:cellImperfeito',
  'fragmento-saiyajin:dodoria', 'fragmento-saiyajin:zarbon',
  'minerio:zarbon', 'minerio:dodoria', 'armadura-saiyajin:dodoria', 'armadura-saiyajin:zarbon', FORJA.nucleo,
  'capacete-tao-pai-pai', 'espada-tao-pai-pai', 'chapeu-tsuru', 'capa-daimaoh:reiPiccolo', 'espada-z', 'punho-dragao', 'faixa-saiyajin',
  'botas-faixas-azuis', 'calca-roxa', 'botas-piccolo', 'botas-futuro', 'calca-trunks', 'jaqueta-trunks',
  'botas-broly', 'calca-broly', 'traje-broly-super', 'botas-vegeta', 'calca-vegeta', 'armadura-vegeta']);
// Atributos de equipamento além dos da tabela: regeneração de vida (por segundo) e redução da recarga das técnicas
// (fração: .01 = 1%). Por enquanto só as Luvas do Super C17 têm (pedido de 15/12/2026, PROVISÓRIO).
// `velocidade` soma na velocidade de movimento a pé (montarias têm velocidade fixa).
// `vidaMaxima` e `kiMaximo` somam no máximo de vida e de Ki enquanto a peça está equipada (Chapéu do Mestre Tsuru,
// 18/12/2026): ao tirar, o máximo e a vida/Ki atuais perdem o mesmo tanto (characters.mjs).
// `defesaPercentual` (fração: .02 = 2%) multiplica só a defesa do personagem (a da vocação), como um rank de Defesa do
// treino (ponto de bestiário); NÃO vale sobre a defesa das peças, que é somada depois.
const EXTRAS_EQUIPAMENTO = {
  'luvas-super-c17': { hpPorSegundo: 5, reducaoRecarga: .01 },
  'armadura-c17-infernal': { hpPorSegundo: 4, velocidade: 30 },   // pedido de 15/12/2026, PROVISÓRIO
  // Set da Força Freeza (15/12/2026; vida/s e % de defesa maiores em 28/12/2026), PROVISÓRIO.
  'armadura-freeza': { hpPorSegundo: 7, defesaPercentual: .04 },
  'saia-freeza': { velocidade: 10, reducaoRecarga: .005, defesaPercentual: .02 },
  'botas-freeza': { velocidade: 15, hpPorSegundo: 5.2, defesaPercentual: .02 },
  'capacete-freeza': { reducaoRecarga: .005, defesaPercentual: .02 },
  // Peças da Restauração da Bulma (pedido de 17/12/2026), PROVISÓRIO.
  'armadura-saiyajin': { hpPorSegundo: 2 },
  'scouter-raditz': { hpPorSegundo: 2 },
  'faixa-saiyajin': { hpPorSegundo: 1.5 },   // pedido de 22/12/2026
  // Chefes da Floresta do Sudeste (pedido de 18/12/2026), PROVISÓRIO.
  'espada-tao-pai-pai': { hpPorSegundo: 2 },
  'chapeu-tsuru': { vidaMaxima: 300, kiMaximo: 300 },
  // `vidaPercentual` (fração: .03 = 3%) multiplica só a vida da vocação, como um rank de Vida do treino (19/12/2026).
  'capa-daimaoh': { defesaPercentual: .03, reducaoRecarga: .005, vidaPercentual: .03 },
  // Peças do Cell (pedido de 21/12/2026), PROVISÓRIO.
  'armadura-cell': { vidaMaxima: 600, kiMaximo: 600 },
  'botas-cell': { velocidade: 20 },
  'capacete-cell': { vidaMaxima: 400, kiMaximo: 400 },
  // Set do Goku (pedido de 28/12/2026), PROVISÓRIO. Frações (.05 = 5%). `danoKi` (técnicas, menos o soco) e `danoChefes` valem
  // contra monstros e no duelo (chefes: só em chefe) e somam com os da Proficiência de Armas. `curaVida` fortalece a técnica Cura de Vida e soma com o
  // treino dela; não vale para poções, comida, sementes nem para a Regeneração Namekuseijin.
  'gi-goku': { danoKi: .05 },
  'calca-goku': { danoChefes: .06 },
  'botas-goku': { curaVida: .1 },
  // Cratera de Nail (pedido de 28/12/2026), PROVISÓRIO.
  'botas-faixas-azuis': { hpPorSegundo: 4 },
  'calca-roxa': { hpPorSegundo: 5 },
  'botas-piccolo': { hpPorSegundo: 6, reducaoRecarga: .01 },
  // Peças do Trunks nas Montanhas Nevadas (pedido de 28/12/2026), PROVISÓRIO: dano contra chefes, que soma entre as peças.
  'botas-futuro': { danoChefes: .03 },
  'calca-trunks': { danoChefes: .02 },
  'jaqueta-trunks': { danoChefes: .03 },
  // Set do Vegeta (pedido de 28/12/2026), PROVISÓRIO: menos recarga das técnicas, que soma entre as peças (−2% no set).
  'armadura-vegeta': { reducaoRecarga: .01 },
  'calca-vegeta': { reducaoRecarga: .005 },
  'botas-vegeta': { reducaoRecarga: .005 }
};

function calibrarDrops(id, tipo, raridade, fonte) {
  return Object.fromEntries(Object.entries(fonte).map(([mob, chance]) => {
    let multiplicador = 1;
    if (DROPS_SEM_AJUSTE.has(id) || DROPS_SEM_AJUSTE.has(id + ':' + mob)) multiplicador = 1;
    else if (tipo === 'equipamento') {
      multiplicador = chefesUnicos.has(mob) ? 1 : TIPOS_CHEFE.has(mob) ? .45 : escalaDropEquipamento[raridade];
    } else if (chance < 1 && id !== 'bilhete-laboratorio' && !CONSUMIVEIS_LOOT[id] && !TIPOS_CHEFE.has(mob)) {
      multiplicador = .8;
    }
    return [mob, Number((chance * multiplicador).toFixed(6))];
  }));
}

const chanceFutura = { comum: 0.045, incomum: 0.026, raro: 0.012, epico: 0.006, lendario: 0.0025 };
function registrar([id, nome, peso, precoBase, raridade, ...resto], tipo) {
  const [slot, nivel, defesa, kiPorSegundo, ataque, fonte, arte = id] = tipo === 'equipamento'
    ? resto : [null, 1, 0, 0, 0, resto[0]];
  const origem = typeof fonte !== 'string' ? { drops: Object.freeze(calibrarDrops(id, tipo, raridade, fonte)) }
    : fonte.startsWith('@') ? { futura: fonte.slice(1), chanceProposta: chanceFutura[raridade] }
      : { recompensa: fonte.slice(1) };
  const consumo = CONSUMIVEIS_LOOT[id];
  // Equipamento é uma recompensa de progressão. O NPC paga a liquidação, e o market parte da referência.
  const valorLiquidacao = slot ? (origem.recompensa ? precoBase : precoBase * .125)
    : consumo || id === 'bilhete-laboratorio' ? precoBase : precoBase * escalaVendaMaterial[raridade];
  return Object.freeze({
    id, nome, peso,
    precoNpc: !consumo && ['epico', 'lendario'].includes(raridade) ? null : Math.max(1, Math.round(valorLiquidacao)),
    precoReferencia: precoBase * (slot ? 3 : 2),
    raridade, tipo: consumo ? 'consumivel' : tipo, consumo, slot, nivel, defesa, kiPorSegundo, ataque,
    hpPorSegundo: EXTRAS_EQUIPAMENTO[id]?.hpPorSegundo ?? 0, reducaoRecarga: EXTRAS_EQUIPAMENTO[id]?.reducaoRecarga ?? 0,
    velocidade: EXTRAS_EQUIPAMENTO[id]?.velocidade ?? 0, defesaPercentual: EXTRAS_EQUIPAMENTO[id]?.defesaPercentual ?? 0,
    vidaMaxima: EXTRAS_EQUIPAMENTO[id]?.vidaMaxima ?? 0, kiMaximo: EXTRAS_EQUIPAMENTO[id]?.kiMaximo ?? 0,
    vidaPercentual: EXTRAS_EQUIPAMENTO[id]?.vidaPercentual ?? 0, danoKi: EXTRAS_EQUIPAMENTO[id]?.danoKi ?? 0,
    danoChefes: EXTRAS_EQUIPAMENTO[id]?.danoChefes ?? 0, curaVida: EXTRAS_EQUIPAMENTO[id]?.curaVida ?? 0,
    origem: Object.freeze(origem),
    icone: '/assets/inventario/novos/' + arte + '.png', negociavel: true
  });
}

// Forja (16/12/2026): cada tier de uma peça é uma variante do item, com o tier no id ("botas-bardock+2").
// Atributos, peso, nível, ícone e venda ao NPC vêm do item base; o tier só acrescenta o efeito da Forja.
// A referência do market dobra a cada tier (PROVISÓRIO), como o custo da fusão. O NPC não compra peça forjada:
// ela só sai pelo market, para a venda em lote não liquidar um tier pelo preço da peça comum.
function variantesComTier(base) {
  return Array.from({ length: tierMaximo(base) }, (_, i) => i + 1).map(tier => Object.freeze({
    ...base, id: idComTier(base.id, tier), nome: base.nome + ' (Tier ' + tier + ')', tier, base: base.id, precoNpc: null,
    precoReferencia: base.precoReferencia * FORJA.fatorZeni ** tier, origem: Object.freeze({ forja: base.id })
  }));
}
const itensBase = [
  ...recursos.map(item => registrar(item, 'material')),
  ...equipamentos.map(item => registrar(item, 'equipamento'))
];
export const NOVOS_ITENS = Object.freeze(Object.fromEntries([...itensBase, ...itensBase.flatMap(variantesComTier)].map(item => [item.id, item])));

export const SET_INICIAL = Object.freeze(Object.fromEntries(Object.values(NOVOS_ITENS)
  .filter(item => item.origem.recompensa === 'inicial').map(item => [item.slot, item.id])));
export const RECOMPENSA_PATRULHA = Object.freeze(Object.fromEntries(Object.values(NOVOS_ITENS)
  .filter(item => item.origem.recompensa === 'patrulha-inicial').map(item => [item.id, 1])));

const porMob = new Map();
for (const item of Object.values(NOVOS_ITENS)) {
  for (const [mob, chance] of Object.entries(item.origem.drops ?? {})) {
    if (!porMob.has(mob)) porMob.set(mob, []);
    porMob.get(mob).push(Object.freeze({ item: item.id, nome: item.nome, chance }));
  }
}
// Drops que caem em quantidade: cada linha é um sorteio independente e, se sair, entrega de min a max unidades.
// Quinto valor opcional (`queda`): cada unidade a mais tem essa fração da chance da anterior, então o máximo é o mais
// raro (sem ele, todas as quantidades têm a mesma chance).
// Chefe Yamcha (pedido de 15/12/2026): 20% para cada poção, de 2 a 10 de cada uma (PROVISÓRIO).
// Máquina do Pilaf (16/12/2026): um pouco mais generosa, porque a luta gasta poções: 25%, de 3 a 12 (PROVISÓRIO).
const DROPS_EM_QUANTIDADE = {
  yamchaBoss: [['pocao-energia', .2, 2, 10], ['ki', .2, 2, 10]],
  maquinaPilaf: [['pocao-energia', .25, 3, 12], ['ki', .25, 3, 12]],
  // O Prey Card saiu do Rei Piccolo BOSS em 20/12/2026: só vem da recompensa diária e da Store.
  // Super C17 (20/12/2026): Poção de XP +10% (item da Store), 1 unidade.
  [PASSAGEM_INFERNAL.chefe]: [[PASSAGEM_INFERNAL.pocaoXp.item, PASSAGEM_INFERNAL.pocaoXp.chance, 1, 1]],
  // Rei Piccolo BOSS da Jarra Selada (pedido de 21/12/2026): Semente dos Deuses 15% em 35% dos abates, de 2 a 12, e
  // Semente dos Deuses 30% em 20%, de 2 a 6; quanto mais sementes, mais raro (queda 0,6). Ele não tem a semente de 15%
  // comum dos mobs (0,8%, 1 unidade): esta a substitui. PROVISÓRIO.
  [JARRA_SELADA.chefe]: [['seed15', .35, 2, 12, .6], ['seed30', .2, 2, 6, .6]]
};
const NOMES_FORA_DO_CATALOGO = { ki: 'Poção de Ki', seed15: 'Semente dos Deuses 15%', seed30: 'Semente dos Deuses 30%' };
for (const [mob, linhas] of Object.entries(DROPS_EM_QUANTIDADE)) {
  if (!porMob.has(mob)) porMob.set(mob, []);
  for (const [item, chance, minimo, maximo, queda] of linhas)
    porMob.get(mob).push(Object.freeze({ item, nome: NOVOS_ITENS[item]?.nome ?? ITENS_PREMIUM[item]?.nome ?? NOMES_FORA_DO_CATALOGO[item], chance,
      quantidade: Object.freeze([minimo, maximo]), ...(queda ? { queda } : {}) }));
}
for (const drops of porMob.values()) Object.freeze(drops);
const semDrops = Object.freeze([]);
export const dropsEspecificos = mob => porMob.get(mob) ?? semDrops;
// Chance de cada quantidade de um drop em quantidade (lista de [unidades, chance], somando 1).
export function chancesQuantidade({ quantidade: [minimo, maximo], queda = 1 }) {
  const pesos = Array.from({ length: maximo - minimo + 1 }, (_, i) => [minimo + i, queda ** i]);
  const total = pesos.reduce((soma, [, peso]) => soma + peso, 0);
  return pesos.map(([unidades, peso]) => [unidades, peso / total]);
}
export function sortearQuantidade(drop, random) {
  if (!drop.quantidade) return 1;
  let sorteio = random();
  for (const [unidades, chance] of chancesQuantidade(drop)) if ((sorteio -= chance) < 0) return unidades;
  return drop.quantidade[1];
}

const numero = n => n.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
export const RARIDADES_ITENS = Object.freeze({ store: 'Store', comum: 'Comum', incomum: 'Incomum', raro: 'Raro', epico: 'Épico', lendario: 'Lendário' });
export function descricaoItem(item) {
  const dados = [RARIDADES_ITENS[item.raridade] ?? 'Item', 'Peso ' + numero(item.peso) + ' kg'];
  if (item.slot) {
    dados.push('Nível ' + item.nivel, 'Defesa +' + item.defesa, 'Ki/s +' + numero(item.kiPorSegundo));
    // Arma: Atk estilo Tibia, multiplica o ataque físico (1 + Atk ÷ 50; ver fatorArma em characters.mjs).
    if (item.ataque) dados.push(item.slot === 'arma' ? 'Atk ' + item.ataque + ' (ataque físico ×' + numero(1 + item.ataque / 50) + ')' : 'Ataque +' + item.ataque);
    if (item.hpPorSegundo) dados.push('Vida/s +' + numero(item.hpPorSegundo));
    if (item.reducaoRecarga) dados.push('Recarga das técnicas −' + numero(item.reducaoRecarga * 100) + '%');
    if (item.velocidade) dados.push('Velocidade a pé +' + numero(item.velocidade));
    if (item.defesaPercentual) dados.push('Defesa do personagem +' + numero(item.defesaPercentual * 100) + '%');
    if (item.vidaPercentual) dados.push('Vida do personagem +' + numero(item.vidaPercentual * 100) + '%');
    if (item.danoKi) dados.push('Dano das técnicas de Ki +' + numero(item.danoKi * 100) + '%');
    if (item.danoChefes) dados.push('Dano contra chefes +' + numero(item.danoChefes * 100) + '%');
    if (item.curaVida) dados.push('Cura de Vida +' + numero(item.curaVida * 100) + '%');
  }
  if (item.tier) dados.push('Tier ' + item.tier + ' de ' + tierMaximo(item), textoEfeitoTier(item.slot, item.tier));
  else if (tierMaximo(item)) dados.push('Forja até o tier ' + tierMaximo(item));
  if (Number.isFinite(item.precoNpc)) dados.push('Venda ao NPC ' + numero(item.precoNpc) + ' Z');
  return dados.join(' · ');
}
