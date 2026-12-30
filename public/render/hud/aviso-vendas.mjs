// Aviso ao vendedor do Mercado de Jogadores (Pedro, 30/12/2026): Zeni de vendas esperando marca o botão da Loja e,
// ao entrar no jogo, aparece uma mensagem. A venda feita com ele jogando é avisada pelo servidor (game.avisarVenda).
import { MAX_ZENI_NORMAL } from '../../shared/sistemas/itens-negociaveis.mjs';

// Quanto dá para receber agora: com a carteira no limite, o selo não fica aceso à toa.
export const vendasAReceber = s => Math.max(0, Math.min(s?.mercado?.saldo || 0, MAX_ZENI_NORMAL - (s?.mercado?.carteiraReal ?? s?.zeni ?? 0)));

let conferida = null;   // personagem já avisado nesta entrada
export function avisarVendasAoEntrar(s) {
  const conta = s?.mercado?.conta;
  if (!conta || conta === conferida) return null;
  conferida = conta;
  const valor = vendasAReceber(s);
  return valor ? 'Você tem ' + valor.toLocaleString('pt-BR') + ' Zeni de vendas no Mercado de Jogadores. Abra a Loja para receber.' : null;
}
