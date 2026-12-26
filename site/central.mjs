import { cartao, el, link, numero, data, lista } from './ficha-personagem.mjs';

const rota=location.pathname, q=new URLSearchParams(location.search), alvo=document.querySelector('#central');
const mapa={
  '/store':['store','Store oficial','Economia'], '/minha-conta/pedidos':['pedidos','Meus pedidos','Minha conta'],
  '/checkout-teste':['pedidos','Checkout de teste','Sandbox'], '/forum':['forum','Fórum oficial','Comunidade'],
  '/noticias':['noticias','Notícias e atualizações','Mural oficial'], '/eventos':['eventos','Calendário de eventos','Comunidade'],
  '/criadores':['criadores','Criadores de conteúdo','Comunidade'], '/suporte':['suporte','Central de suporte','Atendimento'],
  '/notificacoes':['notificacoes','Notificações','Minha conta'], '/admin':['admin','Painel administrativo','Operação do portal']
};
const [area,titulo,secao]=mapa[rota];
document.querySelector('#titulo').textContent=titulo;
document.querySelector('#secao').textContent=secao;
document.title=titulo+' — DBZ Evolution';
const dia=v=>v?data.format(v):'—';
const real=v=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(v/100);
const url=(path,v)=>path+'?'+new URLSearchParams(v);
const detalhes=(rotulo,...n)=>{const d=el('details',null,'central-detalhes');d.append(el('summary',rotulo),...n);return d;};
const selecionados=(d,keys)=>Object.fromEntries(keys.map(k=>[k,Boolean(d[k])]));
const labelStatus={aguardando:'Aguardando pagamento',processando:'Em processamento',aprovado:'Aprovado',entregue:'Entregue',
  expirado:'Expirado',cancelado:'Cancelado',recusado:'Recusado',estornado:'Estornado',contestacao:'Em contestação'};
const meios={pix:'Pix',cartao:'Cartão de crédito'};
const textos={sessaoExpirada:'Entre com sua conta para acessar esta área.',permissaoNegada:'Sua conta não tem permissão para esta ação.',
  senhaAtualInvalida:'Confira a senha atual.',precoAlterado:'O preço foi alterado. Atualize a página antes de comprar.',
  anexoInvalido:'Envie um PNG ou JPEG válido de até 512 KB.',cupomInvalido:'Cupom inválido para este pedido.',
  cupomEsgotado:'O cupom atingiu o limite de utilizações.',perfilForumObrigatorio:'Crie um perfil do fórum para participar.',
  perfilForumInvalido:'Confira o apelido e a visibilidade do personagem vinculado.',dadosInvalidos:'Confira os campos e as condições desta ação.',
  limiteMencoes:'Use até cinco menções por resposta.',sandboxIndisponivel:'O checkout de testes está desabilitado.',
  personagemEmJogo:'Encerre a sessão do personagem no jogo antes de comprar pelo portal.',bloqueioBazaar:'O personagem está bloqueado pelo Bazaar.',
  origemInvalida:'Origem da solicitação inválida.',limiteTentativas:'Aguarde antes de tentar novamente.'};
async function api(t=area,tail='',d) {
  const r=await fetch('/api/central/'+t+tail,d===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)});
  const v=await r.json().catch(()=>({}));
  if(!r.ok)throw Error(textos[v.error]??v.reason??v.error??'A consulta não pôde ser concluída.');
  return v;
}
async function seAutenticado(t=area,extra=''){
  try{return await api(t,'/privado'+extra);}catch{return null;}
}
function campo(k,n,opts={}){
  const l=el('label',n,'account-field'), i=opts.type==='textarea'?el('textarea'):el('input');
  const {type,...props}=opts;
  if(i.tagName==='INPUT')i.type=type??'text';
  Object.assign(i,{name:k,...props});l.append(i);return l;
}
const texto=(k,n,max,value='')=>campo(k,n,{maxLength:max,value});
const corpo=(k,n,max,value='')=>campo(k,n,{type:'textarea',rows:4,maxLength:max,value,required:true});
const marcado=(k,n,value)=>campo(k,n,{type:'checkbox',checked:Boolean(value)});
const nCampo=(k,n,value=1)=>campo(k,n,{type:'number',min:1,required:true,value});
const senha=()=>campo('senha','Confirme com sua senha atual',{type:'password',required:true,autocomplete:'current-password'});
function escolher(k,n,itens,atual=''){
  const l=el('label',n,'account-field'), s=el('select');
  s.name=k;
  for(const item of itens){const [v,t]=Array.isArray(item)?item:[item,item];const o=el('option',t);o.value=v;o.selected=v===atual;s.append(o);}
  l.append(s);return l;
}
function formulario(campos,botao,fn,classe='account-form'){
  const f=el('form',null,classe), b=el('button',botao,'button gold small'), estado=el('p',null,'account-feedback');
  estado.role='alert';f.append(...campos,b,estado);
  f.onsubmit=async e=>{
    e.preventDefault();
    if(b.disabled)return;
    b.disabled=true;estado.textContent='';
    try{await fn(Object.fromEntries(new FormData(f)));}catch(e){estado.textContent=e.message;}
    finally{b.disabled=false;}
  };
  return f;
}
function acao(key,data,rotulo,campos=[],traduzir=v=>v,depois=()=>location.reload()){
  return formulario(campos,rotulo,async v=>depois(await api(key,'/acao',{acao:data,...await traduzir(v)})));
}
const entrar=()=>link('Entre com sua conta','/entrar','button outline small');
function paginar(r){
  const nav=el('nav',null,'pagination');
  const href=p=>url(rota,{...Object.fromEntries(q),pagina:p});
  if(r.pagina>1)nav.append(link('← Anterior',href(r.pagina-1)));
  nav.append(el('span','Página '+r.pagina+' de '+r.paginas));
  if(r.pagina<r.paginas)nav.append(link('Próxima →',href(r.pagina+1)));
  return nav;
}
function busca(campos){
  return formulario(campos,'Buscar',d=>location.assign(url(rota,d)),'public-filters');
}
function mini(v,classe='central-mini'){
  const i=el('img',null,classe);i.src=v;i.alt='';i.loading='lazy';return i;
}
const bandeira=()=>el('p','Ambiente de testes. Valores em reais são provisórios e as compras desta prévia são simuladas.','demo-note');
function chaveForm(){
  let dados, chave;
  return v=>{
    const s=JSON.stringify(v);
    if(s!==dados){dados=s;chave=crypto.randomUUID();}
    return {...v,chave};
  };
}
async function store(){
  const r=await api(), p=await seAutenticado();
  const listaProdutos=q.get('categoria')?r.produtos.filter(p=>p.categoria===q.get('categoria')):r.produtos;
  const cats=[...new Set(r.produtos.map(p=>p.categoria))];
  const filtros={vip:'VIP',moedas:'Moedas premium',beneficios:'Benefícios',itens:'Itens',passe:'Battle Pass'};
  const promocoes=r.promocoes.map(c=>c.codigo+' · '+(c.tipo==='percentual'?c.valor+'% de desconto':
    c.tipo==='fixo'?real(c.valor)+' de desconto':c.valor+' moedas de bônus')+(c.campanha?' · '+c.campanha:''));
  const grade=el('div',null,'central-grade');
  for(const item of listaProdutos){
    const caixa=cartao(item.nome,mini(item.imagem,'central-produto'),el('p',item.descricao),
      el('strong',item.moedas?item.precoCentavos?real(item.precoCentavos)+' · Sandbox':'Recarga indisponível':numero.format(item.preco)+' moedas premium'));
    if(!p)caixa.append(entrar());
    else if(item.moedas&&r.sandbox){
      const ch=chaveForm();
      caixa.append(detalhes('Preparar recarga',acao('pedidos','criar','Criar pedido',[
        escolher('metodo','Método de pagamento',Object.entries(meios)),texto('cupom','Cupom promocional',32)
      ],v=>ch({...v,produto:item.id,valor:item.precoCentavos}),pedido=>{
        location.assign(pedido.checkout??url('/minha-conta/pedidos',{pedido:pedido.id}));
      })));
    }else if(!item.moedas&&p.personagens.length){
      const ch=chaveForm(), qtd=item.item||item.pacote||item.cardsPrey;
      caixa.append(detalhes('Comprar com moedas',acao('store','comprar','Confirmar compra',[
        escolher('personagem','Personagem',p.personagens.map(c=>[c.id,c.nome])),...(qtd?[nCampo('quantidade','Quantidade')]:[])
      ],v=>ch({...v,quantidade:qtd?Number(v.quantidade):1,produto:item.id,preco:item.preco}))));
    }
    grade.append(caixa);
  }
  const destaque=r.produtos.find(p=>p.destaque)??r.produtos.find(p=>p.id==='vip-30');
  return [...(r.sandbox?[bandeira()]:[]),...(p?[cartao('Minha carteira',el('p',numero.format(p.saldo)+' moedas premium'),link('Meus pedidos','/minha-conta/pedidos'),
    detalhes('Histórico de compras e entregas',lista(p.historico,'Nenhuma movimentação.',h=>dia(h.quando)+' · '+h.nome+' · '+h.moedasDelta+' moedas')))]:[]),
    ...(destaque&&!q.get('categoria')?[cartao('Em destaque',link(destaque.nome,url('/store',{categoria:destaque.categoria})),el('p',destaque.descricao))]:[]),
    ...(promocoes.length?[cartao('Promoções',lista(promocoes,'',x=>x))]:[]),
    busca([escolher('categoria','Produtos',[['','Todos'],...cats.map(c=>[c,filtros[c]??c])],q.get('categoria')??'')]),grade];
}
async function pedidos(){
  const d=await api(area,'/privado'), id=q.get('pedido');
  const p=id?d.pedidos.find(p=>p.id===id):null;
  if(rota==='/checkout-teste'){
    if(!p||d.sandbox!=='simulador')return [cartao('Checkout indisponível',link('Meus pedidos','/minha-conta/pedidos'))];
    return [bandeira(),cartao(p.nome,el('p',real(p.valor)+' · '+meios[p.metodo]),el('p',labelStatus[p.status]),
      acao(area,'simular','Simular resposta',[
        escolher('status','Resposta de teste',[['aprovado','Aprovar'],['recusado','Recusar'],['aguardando','Manter pendente'],
          ['processando','Em processamento'],['cancelado','Cancelar'],['expirado','Expirar'],['contestacao','Contestar'],['estornado','Estornar']])
      ],v=>({...v,pedido:id}),()=>location.assign(url('/minha-conta/pedidos',{pedido:id}))))];
  }
  const linhas=id?(p?[p]:[]):d.pedidos;
  return [bandeira(),...(linhas.length?linhas.map(p=>cartao(p.nome,el('p','Pedido '+p.id,'central-id'),
    el('p',dia(p.criado)+' · '+real(p.valor)+' · '+(meios[p.metodo]??p.metodo)),
    el('strong','Pagamento · '+(labelStatus[p.status==='entregue'?'aprovado':p.status]??p.status)),
    el('p','Entrega · '+(p.entregueEm?'Registrada em '+dia(p.entregueEm):'Aguardando confirmação')),
    detalhes('Histórico e comprovante de teste',lista(p.historico,'Sem movimentações.',h=>dia(h.quando)+' · '+labelStatus[h.status]),
      el('p','Referência · '+(p.pagamento??'Aguardando gateway'))),
    ...(p.checkout&&(p.status==='aguardando'||d.sandbox==='simulador')?[link(d.sandbox==='simulador'?'Abrir simulador':'Abrir checkout',p.checkout)]:[]),
    link('Abrir ticket sobre este pedido',url('/suporte',{pedido:p.id})))):[cartao('Pedidos',el('p','Nenhum pedido encontrado.'),link('Abrir Store','/store'))])];
}
function perfilAutor(a){
  const bloco=el('p',a.apelido);
  if(a.personagem)bloco.append(document.createTextNode(' · '),link(a.personagem,url('/personagem',{nome:a.personagem})));
  return bloco;
}
async function forum(){
  const id=q.get('id'), r=await api(area,'?'+q), p=await seAutenticado(area,id?'?id='+encodeURIComponent(id):'');
  if(!id){
    const filtro=busca([texto('q','Pesquisar no fórum',80,q.get('q')??''),
      escolher('categoria','Categoria',[['','Todas'],...r.categorias],q.get('categoria')??'')]);
    const perfil=p?acao(area,'perfil','Salvar perfil',[
      texto('apelido','Apelido',24,p.perfil?.apelido),escolher('personagem','Personagem público opcional',
        [['','Sem vínculo'],...p.personagens.map(c=>[c.id,c.nome])],p.perfil?.personagem)
    ]):entrar();
    const novo=p?.perfil?detalhes('Criar tópico',acao(area,'criar','Publicar tópico',[texto('titulo','Título',100),
      escolher('categoria','Categoria',r.categorias.filter((_,i)=>p.papel||![1,2].includes(i))),corpo('texto','Mensagem',3000)],
      v=>v,r=>location.assign(url('/forum',{id:r.id})))):null;
    return [filtro,cartao('Meu perfil do fórum',perfil,...(novo?[novo]:[])),
      ...(r.linhas.length?r.linhas.map(t=>cartao(t.categoria,link(t.titulo,url(rota,{id:t.id})),
        el('p',[t.fixado?'Fixado':null,t.bloqueado?'Bloqueado':null,t.respostas+' respostas',dia(t.ultima)].filter(Boolean).join(' · ')))):[
        cartao('Tópicos',el('p','Nenhum tópico encontrado.'))]),paginar(r)];
  }
  const ps=[r.primeiro,...r.linhas].filter(Boolean);
  const posts=ps.map(m=>cartao(m===r.primeiro?'Publicação inicial':'Resposta',perfilAutor(m.autor),
    el('p',dia(m.quando)+(m.editado?' · Editado':'')),...(m.citacao?[el('blockquote',m.citacao.apelido+' · '+m.citacao.texto)]:[]),
    el('p',m.texto,'central-prosa'),el('p',m.reacoes+' reações'),
    ...(p?.perfil?[detalhes('Interações',acao(area,'reagir','Alternar reação',[],()=>({topico:id,post:m.id})),
      ...(!r.bloqueado&&p.posts.includes(m.id)?[acao(area,'editar','Salvar edição',[corpo('texto','Mensagem',3000,m.texto)],
        v=>({...v,topico:id,post:m.id}))]:[]),
      acao(area,'denunciar','Denunciar publicação',[corpo('texto','Motivo',500)],v=>({...v,topico:id,post:m.id})))]:[])));
  return [cartao(r.titulo,el('p',r.categoria+(r.bloqueado?' · Tópico bloqueado':'')),link('Ver todos os tópicos','/forum')),
    ...posts,paginar(r),...(!r.bloqueado&&p?.perfil?[cartao('Responder',acao(area,'responder','Publicar resposta',[
      escolher('post','Citar resposta',[['','Sem citação'],...ps.map(m=>[m.id,m.autor.apelido+' · '+m.texto.slice(0,55)])]),
      corpo('texto','Mensagem',3000)],v=>({...v,topico:id})))]:!p?[entrar()]:[])];
}
async function editorial(){
  const d=await api(area,'?'+q), evento=area==='eventos';
  if(q.get('id')){
    return [cartao(d.titulo,...(d.capa?[mini(d.capa,'central-capa')]:[]),
      el('p',evento?dia(d.inicio)+' até '+dia(d.fim):dia(d.quando)),el('p',d.texto,'central-prosa'),
      ...[['Regras',d.regras],['Requisitos',d.requisitos],['Recompensas confirmadas',d.recompensas]].filter(([,v])=>v)
        .map(([n,v])=>cartao(n,el('p',v,'central-prosa'))))];
  }
  return [busca([texto('q','Buscar',80,q.get('q')??''),escolher('tipo','Categoria',[['','Todas'],...d.tipos],q.get('tipo')??'')]),
    ...(d.linhas.length?d.linhas.map(e=>cartao(e.titulo,...(e.capa?[mini(e.capa,'central-capa')]:[]),el('p',dia(evento?e.inicio:e.quando)+' · '+e.tipo),
      el('p',e.resumo??e.texto),link('Ler detalhes',url(rota,{id:e.id})))):[cartao(titulo,el('p',evento?'Nenhum evento confirmado para esta consulta.':'Nenhuma publicação encontrada.'))]),
    paginar(d)];
}
const redes=['twitch','kick','youtube','tiktok','instagram'];
async function criadores(){
  const d=await api(area,'?'+q);
  const ficha=c=>cartao(c.nome,el('p',c.bio),el('p','Criador parceiro · Cupom '+c.codigo),
    ...Object.entries(c.redes).map(([r,v])=>link(r,v)));
  if(q.get('id'))return [ficha(d)];
  const p=await seAutenticado();
  return [cartao('Programa de criadores',p?(p.perfil?.aprovado?el('p','Seu código · '+p.perfil.codigo+' | Utilizações aprovadas · '+p.uso):
    detalhes(p.perfil?'Revisar candidatura':'Enviar candidatura',acao(area,'candidatar','Enviar para análise',
      [texto('nome','Nome público',45,p.perfil?.nome),corpo('bio','Apresentação',500,p.perfil?.bio),
        ...redes.map(r=>campo(r,r,{type:'url',maxLength:250,value:p.perfil?.redes[r]??''}))]))):entrar()),
    ...d.linhas.map(c=>cartao(c.nome,el('p',c.bio),link('Ver perfil',url(rota,{id:c.id})))),paginar(d)];
}
async function anexo(v){
  if(!v?.size)return '';
  if(v.size>512*1024||!['image/jpeg','image/png'].includes(v.type))throw Error(textos.anexoInvalido);
  return new Promise((resolve,reject)=>{
    const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(v);
  });
}
const captura=()=>campo('anexo','Captura de tela opcional · PNG ou JPEG, até 512 KB',{type:'file',accept:'image/png,image/jpeg'});
async function suporte(){
  const id=q.get('id'), d=await api(area,'/privado'+(id?'?id='+encodeURIComponent(id):''));
  if(id){
    return [cartao(d.titulo,el('p',d.categoria+' · '+d.status+(d.pedido?' · Pedido '+d.pedido:'')),
      ...d.mensagens.map(m=>cartao((m.equipe?'Atendimento':'Solicitante')+' · '+dia(m.quando),el('p',m.texto,'central-prosa'),
        ...(m.anexo?[link('Baixar captura',url('/api/central/suporte/anexo',{ticket:id,mensagem:m.id}))]:[])))),
      ...(d.status!=='encerrado'?[cartao('Responder',acao(area,'responder','Enviar resposta',[corpo('texto','Mensagem',3000),captura()],
        async v=>({...v,anexo:await anexo(v.anexo),ticket:id})),
        acao(area,'encerrar','Encerrar ticket',[],()=>({ticket:id})))]:[])];
  }
  return [cartao('Meus tickets',...d.tickets.map(t=>{const n=el('p');n.append(link(t.titulo,url(rota,{id:t.id})),
    document.createTextNode(' · '+t.status));return n;}),...(d.tickets.length?[]:[el('p','Nenhum ticket aberto.')]),
    detalhes('Abrir ticket',acao(area,'abrir','Enviar solicitação',[texto('titulo','Assunto',100),escolher('categoria','Categoria',d.categorias),
      escolher('personagem','Personagem relacionado',[['','Nenhum'],...d.personagens.map(c=>[c.id,c.nome])]),
      escolher('pedido','Pedido relacionado',[['','Nenhum'],...d.pedidos.map(p=>[p.id,p.nome+' · '+dia(p.criado)])],q.get('pedido')??''),
      texto('transacao','Identificador da transação (opcional)',150),corpo('texto','Descreva o ocorrido',3000),captura()],
    async v=>({...v,anexo:await anexo(v.anexo)}),r=>location.assign(url('/suporte',{id:r.id})))))];
}
async function notificacoes(){
  const d=await api(area,'/privado');
  return [cartao('Preferências',acao(area,'preferencias','Salvar preferências',
    d.tipos.map(t=>marcado(t,'Receber · '+t,!d.desativadas.includes(t))),v=>({desativadas:d.tipos.filter(t=>!v[t])}))),
    cartao('Caixa de notificações',acao(area,'ler','Marcar todas como lidas',[],()=>({todas:true})),
      ...(d.linhas.length?d.linhas.map(n=>cartao(n.titulo,el('p',dia(n.quando)+' · '+(n.lida?'Lida':'Nova')),
        link('Abrir',n.link),...(!n.lida?[acao(area,'ler','Marcar como lida',[],()=>({id:n.id}))]:[]))):[el('p','Nenhuma notificação.')]))];
}

function editorialForm(tipo,atuais){
  const evento=tipo==='evento';
  const tipos=evento?['boss','sazonal','experiencia','drop','manutencao','competicao','promocao','atualizacao']:
    ['noticia','atualizacao','patch','evento','manutencao','aviso','promocao','vocacao','mundo'];
  const local=v=>v?new Date(v-new Date(v).getTimezoneOffset()*60000).toISOString().slice(0,16):'';
  const dt=(k,n,v)=>campo(k,n,{type:'datetime-local',required:true,value:local(v)});
  const editar=q.get('editar'), p=atuais.find(x=>x.id===editar)??{};
  return cartao(evento?'Calendário editorial':'Publicações',
    ...atuais.map(p=>link(p.titulo+' · '+(p.publicado?'Programado/publicado':'Rascunho'),url('/admin',{editar:p.id}))),
    detalhes(p.id?'Editar '+p.titulo:evento?'Criar evento':'Criar publicação',
      acao('admin',tipo,'Salvar',[
        escolhaTipo(),texto('titulo','Título',110,p.titulo),texto('resumo','Resumo',250,p.resumo),corpo('texto','Descrição',6000,p.texto),
        texto('capa','Capa em /assets/ ou /media/',160,p.capa??''),dt('data','Visível a partir de',p.data??Date.now()),
        marcado('publicado','Publicar na data escolhida',p.publicado),
        ...(evento?[dt('inicio','Início',p.inicio),dt('fim','Fim',p.fim),texto('regras','Regras',1500,p.regras),
          texto('requisitos','Requisitos',1000,p.requisitos),texto('recompensas','Recompensas confirmadas',1200,p.recompensas)]:
          [marcado('destaque','Destacar na página inicial',p.destaque),marcado('mural','Exibir no mural do jogo',p.mural)]),senha()
      ],v=>({...v,id:p.id,data:new Date(v.data).toISOString(),...selecionados(v,['publicado','destaque','mural']),
        ...(evento&&{inicio:new Date(v.inicio).toISOString(),fim:new Date(v.fim).toISOString()})}))));
  function escolhaTipo(){return escolher('tipo','Categoria',tipos,p.tipo);}
}
async function admin(){
  function metrica(k,v){
    if(v&&typeof v==='object')return detalhes(k,...Object.entries(v).map(([chave,valor])=>metrica(chave,valor)));
    return el('p',k+' · '+(typeof v==='number'?numero.format(v):v??'Sem registros'));
  }
  const d=await api(area,'/privado'), partes=[cartao('Visão geral',el('p',d.funcoes.join(' · ')),
    ...Object.entries(d.metricas).map(([k,v])=>metrica(k,v)),
    ...d.links.map(v=>link(v.startsWith('/bazaar')?'Gestão do Bazaar':'Gestão de mercado e guildas',v)))];
  if(d.publicacoes){
    partes.push(editorialForm('noticia',d.publicacoes),editorialForm('evento',d.eventos),
      cartao('Contas e permissões',acao(area,'papel','Atualizar permissões',[
        escolher('conta','Conta',d.contas.map(c=>[c.id,c.usuario+' · '+(c.papeis.join(', ')||'Jogador')])),
        ...['moderador','atendente','comercial'].map(p=>marcado(p,p)),senha()
      ],v=>({...v,papeis:['moderador','atendente','comercial'].filter(p=>v[p])}))),
      cartao('Aviso administrativo',acao(area,'aviso','Publicar aviso',[
        escolher('conta','Destinatário',[['','Todas as contas'],...d.contas.map(c=>[c.id,c.usuario])]),texto('titulo','Aviso',180),senha()
      ])),
      cartao('Auditoria',lista(d.auditoria,'Sem auditoria registrada.',a=>dia(a.quando)+' · '+a.acao+' · '+(a.alvo??'')+' · '+a.conta)));
  }
  if(d.tickets)partes.push(cartao('Fila de suporte',...d.tickets.map(t=>link(t.titulo+' · '+t.status,url('/suporte',{id:t.id})))));
  if(d.denuncias){
    partes.push(cartao('Moderação do fórum',acao(area,'moderarTopico','Aplicar moderação',[
      texto('topico','ID do tópico',60),texto('post','ID da resposta para ocultar (se aplicável)',60),
      escolher('medida','Medida',[['fixado','Fixar tópico'],['bloqueado','Bloquear respostas'],['oculto','Ocultar tópico'],['ocultarPost','Ocultar publicação']]),
      marcado('ativo','Ativar medida',true),senha()
    ],v=>({...v,ativo:Boolean(v.ativo)})),...d.denuncias.map(r=>cartao(r.resolvida?'Denúncia resolvida':'Denúncia pendente',
      el('p',r.motivo),link('Abrir tópico',url('/forum',{id:r.topico})),el('p','Publicação '+r.post),
      ...(!r.resolvida?[acao(area,'resolverDenuncia','Marcar como resolvida',[senha()],v=>({...v,id:r.id}))]:[])))));
    partes.push(cartao('Candidaturas de criadores',...d.criadores.map(c=>cartao(c.nome,el('p',c.bio),
      ...Object.entries(c.redes).map(([r,v])=>link(r,v)),
      acao(area,'aprovarCriador','Aprovar candidatura',[texto('codigo','Cupom individual já cadastrado',32),senha()],v=>({...v,id:c.id}))))));
  }
  if(d.cupons)partes.push(cartao('Cupons promocionais',
    ...d.cupons.map(c=>el('p',c.codigo+' · '+c.tipo+' · '+dia(c.fim))),
    acao(area,'cupom','Salvar cupom',[texto('codigo','Código',32),
      escolher('tipo','Tipo',[['percentual','Desconto percentual'],['fixo','Desconto em centavos'],['bonus','Bônus de moedas']]),
      nCampo('valor','Valor'),nCampo('total','Limite geral'),nCampo('porConta','Limite por conta'),
      campo('inicio','Início',{type:'datetime-local',required:true}),campo('fim','Fim',{type:'datetime-local',required:true}),
      escolher('produto','Produto',[['','Todos os pacotes'],...d.catalogo.filter(x=>x.moedas).map(x=>[x.id,x.nome])]),
      texto('campanha','Campanha',80),texto('evento','ID de evento vinculado',80),marcado('publico','Exibir promoção na Store'),senha()
    ],v=>({...v,valor:Number(v.valor),total:Number(v.total),porConta:Number(v.porConta),inicio:new Date(v.inicio).toISOString(),
      fim:new Date(v.fim).toISOString(),produtos:v.produto?[v.produto]:[],publico:Boolean(v.publico)}))),
    cartao('Pedidos de teste',lista(d.pedidos,'Nenhum pedido.',p=>[p.nome,real(p.valor),labelStatus[p.status],p.ambiente,p.id,
      p.estornoPendente?'Estorno pendente de '+p.estornoPendente+' moedas':null,
      p.conciliar?.length?'Pagamentos duplicados aguardando conciliação · '+p.conciliar.join(', '):null].filter(Boolean).join(' · '))),
    cartao('Catálogo oficial',lista(d.catalogo,'Nenhum produto.',p=>p.nome+' · '+(p.moedas?'Recarga de moedas':p.preco+' moedas premium')+
      (p.oculto?' · Oculto':'')+(p.destaque?' · Destaque':'')),
      acao(area,'catalogo','Atualizar o catálogo',[escolher('produto','Produto',d.catalogo.map(p=>[p.id,p.nome])),
        texto('descricao','Descrição alternativa (opcional)',500),marcado('destaque','Destacar produto'),
        marcado('oculto','Ocultar na Store do portal e do jogo'),senha()],v=>({...v,...selecionados(v,['destaque','oculto'])}))));
  return partes;
}
try{
  const abrir={store,pedidos,forum,noticias:editorial,eventos:editorial,criadores,suporte,notificacoes,admin};
  alvo.replaceChildren(...await abrir[area]());
}catch(e){
  alvo.replaceChildren(cartao('Consulta indisponível',el('p',e.message),entrar()));
}finally{
  alvo.setAttribute('aria-busy','false');
}
