// Janela da Proficiência de Armas (18/12/2026; docs/sistemas/PROFICIENCIA.md), como a Weapon Proficiency do Tibia.
// Abre pelo botão direito numa arma da mochila. O cliente só mostra e pede; o servidor (shared/sistemas/proficiencia.mjs)
// confere as escolhas.
import { NOVOS_ITENS } from '../../shared/sistemas/catalogo-itens.mjs';
import {
  ARMAS_PROFICIENCIA, BONUS_PROFICIENCIA, NIVEIS_PROFICIENCIA, armaBase, arvoreArma, descricaoBonus, grauArma, progressoArma,
  somarBonusArma
} from '../../shared/sistemas/proficiencia.mjs';

const criar = (tag, texto, classe) => { const e = document.createElement(tag); if (texto != null) e.textContent = texto; if (classe) e.className = classe; return e; };
const numero = n => Math.floor(Number(n || 0)).toLocaleString('pt-BR');
const GRAUS = ['', 'I', 'II', 'III'];

function iconeArma(id) {
  const item = NOVOS_ITENS[id], caixa = criar('span', null, 'prof-icone-arma'), img = criar('img');
  caixa.dataset.raridadeItem = item.raridade; img.src = item.icone; img.alt = ''; caixa.append(img);
  return caixa;
}
function iconeBonus(bonus) {
  const img = criar('img', null, 'prof-bonus-icone');
  img.src = BONUS_PROFICIENCIA[bonus].icone;
  img.alt = '';
  return img;
}

export function instalarProficiencia({ janela, obterEstado, acao }) {
  const conteudo = janela.querySelector('#proficienciaConteudo');
  const lado = criar('aside', null, 'prof-lado'), centro = criar('section', null, 'prof-centro');
  const status = criar('p', null, 'prof-status'); status.setAttribute('role', 'status');
  conteudo.append(criar('div', null, 'prof-corpo'), status);
  conteudo.querySelector('.prof-corpo').append(lado, centro);
  let arma = null, rascunho = null, salvas = '', assinatura = '', aplicando = false, foco = null;

  const salvasDe = s => JSON.stringify(progressoArma({ proficiencia: s?.proficiencia }, arma)?.escolhas ?? []);

  function desenharLado(s) {
    lado.replaceChildren();
    const pr = progressoArma({ proficiencia: s?.proficiencia }, arma), item = NOVOS_ITENS[arma];
    const topo = criar('div', null, 'prof-topo');
    const nome = criar('div', null, 'prof-nome');
    nome.append(criar('strong', item.nome), criar('small', 'Nível ' + pr.nivel + ' de ' + NIVEIS_PROFICIENCIA + ' · grau ' + GRAUS[grauArma(arma)]));
    topo.append(iconeArma(arma), nome);
    const anterior = pr.nivel ? pr.metas[pr.nivel - 1] : 0, alvo = pr.proxima ?? pr.metas.at(-1);
    const fracao = pr.proxima == null ? 1 : (pr.xp - anterior) / Math.max(1, alvo - anterior);
    const barra = criar('div', null, 'prof-barra'), cheio = criar('span');
    cheio.style.width = (Math.max(0, Math.min(1, fracao)) * 100).toFixed(1) + '%';
    barra.append(cheio, criar('em', numero(pr.xp) + ' / ' + numero(alvo)));
    const falta = criar('small', pr.proxima == null ? 'Proficiência completa.' : 'Faltam ' + numero(pr.proxima - pr.xp) + ' de XP para o nível ' + (pr.nivel + 1) + '.', 'prof-falta');
    const equipada = armaBase(s?.equipamentos?.arma) === arma;
    const aviso = criar('small', equipada ? 'Equipada: ganha XP a cada abate.' : 'Só a arma equipada ganha XP e dá os bônus.', 'prof-nota');
    const lista = criar('div', null, 'prof-lista');
    for (const id of ARMAS_PROFICIENCIA) {
      const p = progressoArma({ proficiencia: s?.proficiencia }, id);
      const b = criar('button', null, 'prof-arma' + (id === arma ? ' ativa' : '') + (p.xp ? '' : ' nunca'));
      b.type = 'button'; b.setAttribute('aria-pressed', String(id === arma)); b.title = NOVOS_ITENS[id].nome;
      b.append(iconeArma(id), criar('span', NOVOS_ITENS[id].nome), criar('em', p.nivel + '/' + NIVEIS_PROFICIENCIA));
      b.onclick = () => selecionar(id);
      lista.append(b);
    }
    lado.append(topo, barra, falta, aviso, ...(s?.godmode ? [testeGodmode(pr.nivel)] : []), criar('h3', 'Armas'), lista);
  }

  // God Mode: define o nível da arma para testar; a proficiência real volta ao desligar o God Mode.
  function testeGodmode(nivelAtual) {
    const caixa = criar('div', null, 'prof-teste'), escolha = criar('select'), definir = criar('button', 'Definir');
    for (let n = 0; n <= NIVEIS_PROFICIENCIA; n++) { const o = criar('option', 'Nível ' + n); o.value = String(n); o.selected = n === nivelAtual; escolha.append(o); }
    definir.type = 'button'; definir.disabled = escolha.disabled = aplicando;
    escolha.setAttribute('aria-label', 'Nível de proficiência no God Mode');
    definir.onclick = () => enviar({ type: 'godmodeProficiencia', nivel: Number(escolha.value) }, 'Nível de teste salvo.');
    caixa.append(criar('strong', 'Teste (God Mode)'), escolha, definir,
      criar('small', 'O nível e os bônus de teste ficam salvos e só valem no God Mode.', 'prof-nota'));
    return caixa;
  }

  function desenharCentro(s) {
    centro.replaceChildren();
    const pr = progressoArma({ proficiencia: s?.proficiencia }, arma), arvore = arvoreArma(arma);
    const colunas = criar('div', null, 'prof-colunas'), escolhidas = criar('div', null, 'prof-escolhidas');
    arvore.forEach((opcoes, i) => {
      const liberada = i < pr.nivel, col = criar('div', null, 'prof-coluna' + (liberada ? '' : ' bloqueada'));
      col.append(criar('b', String(i + 1) + (i === NIVEIS_PROFICIENCIA - 1 ? ' ×2' : ''), 'prof-coluna-nivel'));
      opcoes.forEach((bonus, j) => {
        const escolhida = rascunho[i] === j;
        const b = criar('button', null, 'prof-bonus' + (escolhida ? ' escolhida' : ''));
        b.type = 'button'; b.disabled = !liberada || aplicando;
        const texto = BONUS_PROFICIENCIA[bonus].nome + ': ' + descricaoBonus(arma, i, bonus);
        b.title = texto + (liberada ? '' : ' (libera no nível ' + (i + 1) + ')');
        b.setAttribute('aria-label', 'Nível ' + (i + 1) + ', ' + b.title); b.setAttribute('aria-pressed', String(escolhida));
        b.append(iconeBonus(bonus));
        if (!liberada) b.append(criar('span', '🔒', 'prof-cadeado'));
        b.onmouseenter = b.onfocus = () => { foco = { i, bonus }; desenharInfo(); };
        b.onclick = () => { rascunho[i] = escolhida ? null : j; status.textContent = ''; desenhar(obterEstado(), true); };
        col.append(b);
      });
      colunas.append(col);
      const fim = criar('div', null, 'prof-escolhida' + (liberada ? '' : ' bloqueada'));
      const e = rascunho[i];
      if (!liberada) fim.append(criar('span', '🔒', 'prof-cadeado'));
      else if (e == null) fim.append(criar('span', '—', 'prof-vazio'));
      else fim.append(iconeBonus(opcoes[e]));
      fim.title = !liberada ? 'Libera no nível ' + (i + 1) : e == null ? 'Nenhum bônus escolhido' : BONUS_PROFICIENCIA[opcoes[e]].nome + ': ' + descricaoBonus(arma, i, opcoes[e]);
      escolhidas.append(fim);
    });
    const info = criar('p', null, 'prof-info');
    const mudou = JSON.stringify(rascunho) !== salvas;
    const botoes = criar('div', null, 'prof-botoes');
    const aplicar = criar('button', aplicando ? 'Aplicando…' : 'Aplicar', 'primary'), resetar = criar('button', 'Resetar'), fechar = criar('button', 'Fechar');
    aplicar.type = resetar.type = fechar.type = 'button';
    const testeSalvo = s?.armasProficienciaTeste?.includes(arma);
    const temConfiguracao = testeSalvo || pr.escolhas.some(e => e !== null);
    aplicar.disabled = aplicando || !mudou;
    resetar.disabled = aplicando || (!mudou && !temConfiguracao);
    aplicar.onclick = () => enviar({ type: 'proficiencia', escolhas: rascunho }, 'Bônus aplicados.');
    resetar.title = testeSalvo ? 'Remover a configuração de teste desta arma' : 'Limpar escolhas de bônus e manter o XP da arma';
    resetar.onclick = () => {
      if (temConfiguracao) return enviar({ type: 'proficiencia', operacao: 'resetar' }, 'Configuração resetada.');
      rascunho = JSON.parse(salvas);
      status.textContent = '';
      desenhar(obterEstado(), true);
    };
    fechar.onclick = () => janela.close();
    botoes.append(aplicar, resetar, fechar);
    centro.append(colunas, criar('small', 'Bônus escolhidos', 'prof-legenda'), escolhidas, info,
      ativos(s), criar('p', 'Trocar de bônus é livre e de graça. O crítico e os bônus de dano valem só contra monstros.', 'prof-nota'), botoes);
    desenharInfo();
  }

  // Total dos bônus já aplicados (o que vale em combate com a arma equipada).
  function ativos(s) {
    const total = somarBonusArma(arma, s?.proficiencia);
    const lista = Object.entries(total).filter(([, v]) => v).map(([b, v]) => BONUS_PROFICIENCIA[b].formato(v));
    return criar('p', lista.length ? 'Ativos: ' + lista.join(' · ') : 'Nenhum bônus aplicado.', 'prof-ativos');
  }

  function desenharInfo() {
    const info = centro.querySelector('.prof-info'); if (!info) return;
    if (!foco) { info.textContent = 'Passe o mouse num bônus para ver o efeito.'; return; }
    info.replaceChildren(iconeBonus(foco.bonus), criar('strong', ' ' + BONUS_PROFICIENCIA[foco.bonus].nome + ' (nível ' + (foco.i + 1) + '): '),
      criar('span', descricaoBonus(arma, foco.i, foco.bonus)));
  }

  function desenhar(s, forcar = false) {
    if (!arma) return;
    const agora = salvasDe(s);
    if (agora !== salvas) { salvas = agora; rascunho = JSON.parse(agora); }
    const chave = JSON.stringify([arma, s?.proficiencia, s?.equipamentos?.arma, s?.godmode, s?.armasProficienciaTeste, rascunho, aplicando]);
    if (!forcar && chave === assinatura) return;
    assinatura = chave;
    desenharLado(s); desenharCentro(s);
  }

  function selecionar(id) {
    arma = armaBase(id); salvas = ''; foco = null; status.textContent = '';
    desenhar(obterEstado(), true);
  }

  async function enviar(dados, confirmacao) {
    if (aplicando) return;
    aplicando = true; desenhar(obterEstado(), true);
    try {
      const r = await acao({ ...dados, arma });
      if (r?.ok && dados.operacao === 'resetar') salvas = '';
      status.textContent = r?.ok ? confirmacao : r?.reason || 'Não foi possível salvar a proficiência.';
      status.className = 'prof-status ' + (r?.ok ? 'sucesso' : 'falha');
    } catch (erro) { status.textContent = erro.message; status.className = 'prof-status falha'; }
    finally { aplicando = false; desenhar(obterEstado(), true); }
  }

  return {
    abrir(id) { if (!armaBase(id) || !arvoreArma(id)) return; selecionar(id); if (!janela.open) janela.showModal(); },
    atualizar(s) { if (janela.open) desenhar(s); }
  };
}
