import { randomUUID } from 'node:crypto';
import { FalhaAuth } from './auth.mjs';
import { privacidadeDaFicha } from './comunidade-portal.mjs';

export const CATEGORIAS_FORUM = ['Discussões gerais','Notícias e anúncios','Atualizações e patch notes','Sugestões',
  'Reporte de bugs','Guias e tutoriais','Vocações e builds','Recrutamento de guildas','Eventos','Comércio','Criadores de conteúdo'];
export const CATEGORIAS_TICKET = ['Conta','Pagamento','Bug','Perda de itens','Character Bazaar','Mercado de itens',
  'Denúncia de jogador','Problema técnico','Sugestão','Outros assuntos'];
const CATEGORIAS_NOTICIA = ['noticia','atualizacao','patch','evento','manutencao','aviso','promocao','vocacao','mundo'];
const CATEGORIAS_EVENTO = ['boss','sazonal','experiencia','drop','manutencao','competicao','promocao','atualizacao'];
const REDES={twitch:['twitch.tv','www.twitch.tv'],kick:['kick.com','www.kick.com'],youtube:['youtube.com','www.youtube.com','youtu.be'],
  tiktok:['tiktok.com','www.tiktok.com'],instagram:['instagram.com','www.instagram.com']};
const TIPOS_AVISO=['pagamentos','vip','bazaar','mercado','guildas','suporte','forum','eventos','administracao'];
const ROLES=['moderador','atendente','comercial'];
const texto=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
const falhar=(code,status=400)=>{throw new FalhaAuth(code,status);};
const exigir=(c,code='dadosInvalidos',status=400)=>{if(!c)falhar(code,status);};
const ordenar=(a,b)=>b.quando-a.quando;
const dia=86_400_000;
const normal=v=>String(v??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
const contem=(q,s)=>normal(s).includes(normal(q));
function paginar(v,q){
  const paginas=Math.max(1,Math.ceil(v.length/15));
  const pagina=Math.min(paginas,Math.max(1,Math.floor(Number(q.get('pagina')))||1));
  return {linhas:v.slice((pagina-1)*15,pagina*15),total:v.length,pagina,paginas};
}
function porId(obj,id){return typeof id==='string'&&Object.hasOwn(obj,id)?obj[id]:null;}
function capa(v) {
  return /^\/(?:assets|media)\/[a-z0-9/_-]+\.(?:png|jpe?g|webp)$/i.test(v??'')?v:null;
}
function validarCaptura(s){
  if(!s)return null;
  exigir(typeof s==='string'&&s.length<=720000,'anexoInvalido');
  const m=/^data:image\/(png|jpeg);base64,([A-Za-z0-9+/]+={0,2})$/.exec(s);
  exigir(m,'anexoInvalido');
  const b=Buffer.from(m[2],'base64');
  exigir(b.length<=512*1024&&b.toString('base64')===m[2],'anexoInvalido');
  const fino=b.toString('hex',0,8), fim=b.toString('hex',Math.max(0,b.length-12));
  const png=m[1]==='png'&&fino==='89504e470d0a1a0a'&&b.length>=45&&b.toString('ascii',12,16)==='IHDR'&&
    b.readUInt32BE(16)>0&&b.readUInt32BE(16)<=4096&&b.readUInt32BE(20)>0&&b.readUInt32BE(20)<=4096&&fim==='0000000049454e44ae426082';
  const jpeg=m[1]==='jpeg'&&b.length>=32&&fino.startsWith('ffd8ff')&&fim.endsWith('ffd9');
  exigir(png||jpeg,'anexoInvalido');
  return {tipo:m[1],dados:m[2]};
}

export function criarCentralPortal({estado,auth,economia,checkout,admin,gravar,agora=Date.now,noticiasBase,eventosBase,externos,metricas,recomprar}) {
  for(const k of ['topicos','tickets','criadores','publicacoes','eventos','perfis','avisos','preferencias','papeis','denuncias','catalogo'])
    estado[k]??={};
  estado.auditoria??=[];
  const tem=(a,papel)=>Boolean(a&&(admin(a)||estado.papeis[a.id]?.includes(papel)));
  const autorizar=(a,papel)=>exigir(tem(a,papel),'permissaoNegada',403);
  const papeis=a=>admin(a)?['administrador',...ROLES]:estado.papeis[a.id]??[];
  const pessoa=(a)=>a&&auth.contas.get(a);
  const registro=(id)=>porId(estado.perfis,id);
  const charPublico=(a,id)=>a?.personagens.find(c=>c.id===id&&privacidadeDaFicha(c).perfil&&!c.bot);
  const rotulo=(id)=>registro(id)?.apelido??'Membro da comunidade';
  const ator=(id)=>({apelido:rotulo(id),personagem:charPublico(pessoa(id),registro(id)?.personagem)?.save.name??null});
  const criado=(d)=>({id:randomUUID(),quando:agora(),...d});
  const publicado=(p)=>p&&p.publicado&&p.data<=agora();
  const noticia=(n)=>({...n,quando:n.data});
  function reservarAviso(id,tipo,titulo,link){
    const lista=estado.avisos[id]??=[];
    const a=criado({tipo,titulo,link});
    lista.push(a);
    return ()=>{const i=lista.indexOf(a);if(i>=0)lista.splice(i,1);};
  }
  function agenda(){
    return [...Object.values(estado.eventos).filter(e=>publicado(e)),...eventosBase()]
      .sort((a,b)=>a.inicio-b.inicio);
  }
  const eventoAtivo=id=>agenda().some(e=>e.id===id&&e.inicio<=agora()&&e.fim>agora());
  function noticias() {
    return [...Object.values(estado.publicacoes).filter(publicado).map(noticia),...noticiasBase()].sort(ordenar);
  }
  function mural() {
    return noticias().filter(n=>n.mural).map(n=>({id:'portal-'+n.id,titulo:n.titulo,descricao:n.resumo,conteudo:n.texto,
      categoria:n.tipo==='patch'||n.tipo==='atualizacao'?'atualizacao':
        ['evento','manutencao'].includes(n.tipo)?n.tipo:'aviso',data:new Date(n.data).toISOString()}));
  }
  const postPublico=p=>({id:p.id,quando:p.quando,texto:p.texto,autor:ator(p.autor),editado:p.editado??null,
    citacao:p.citacao??null,reacoes:Object.keys(p.reacoes??{}).length});
  const criadorPublico=c=>({id:c.id,nome:c.nome,bio:c.bio,redes:c.redes,codigo:c.codigo,parceiro:true});
  function publico(area,q){
    const id=q.get('id'), busca=texto(q.get('q'),80);
    if(area==='store')return checkout.publico();
    if(area==='noticias'){
      const n=noticias();
      if(id){const p=n.find(p=>p.id===id);exigir(p,'conteudoInvalido',404);return p;}
      return {...paginar(n.filter(p=>(!q.get('tipo')||q.get('tipo')===p.tipo)&&contem(busca,p.titulo)),q),
        destaque:n.find(p=>p.destaque)??n[0]??null,tipos:CATEGORIAS_NOTICIA};
    }
    if(area==='eventos'){
      const e=agenda();
      if(id){const p=e.find(p=>p.id===id);exigir(p,'conteudoInvalido',404);return p;}
      return {tipos:CATEGORIAS_EVENTO,...paginar(e.filter(e=>(!q.get('tipo')||q.get('tipo')===e.tipo)&&contem(busca,e.titulo)),q)};
    }
    if(area==='criadores'){
      const ativos=Object.values(estado.criadores).filter(c=>c.aprovado);
      if(id){const p=ativos.find(c=>c.id===id);exigir(p,'conteudoInvalido',404);return criadorPublico(p);}
      return paginar(ativos.filter(c=>contem(busca,c.nome)).map(criadorPublico),q);
    }
    if(area==='forum'){
      const p=porId(estado.topicos,id);
      if(id){
        exigir(p&&!p.oculto,'topicoInvalido',404);
        const [primeiro,...respostas]=p.posts.filter(r=>!r.oculto);
        return {id:p.id,titulo:p.titulo,categoria:p.categoria,fixado:p.fixado,bloqueado:p.bloqueado,
          primeiro:primeiro?postPublico(primeiro):null,...paginar(respostas.map(postPublico),q)};
      }
      const linhas=Object.values(estado.topicos).filter(t=>!t.oculto&&(!q.get('categoria')||t.categoria===q.get('categoria'))&&
        (contem(busca,t.titulo)||t.posts.some(p=>!p.oculto&&contem(busca,p.texto))));
      linhas.sort((a,b)=>Number(b.fixado)-Number(a.fixado)||b.ultima-a.ultima);
      return {categorias:CATEGORIAS_FORUM,...paginar(linhas.map(t=>({id:t.id,titulo:t.titulo,categoria:t.categoria,
        respostas:t.posts.filter(p=>!p.oculto).length-1,fixado:t.fixado,bloqueado:t.bloqueado,ultima:t.ultima,autor:ator(t.posts[0].autor)})),q)};
    }
    falhar('rotaInvalida',404);
  }
  const ticketAutor=(a,t)=>a.id===t.conta||tem(a,'atendente');
  const ticketPublico=t=>({...t,mensagens:t.mensagens.map(({anexo,...m})=>({...m,anexo:Boolean(anexo)}))});
  function avisos(a) {
    const pref=estado.preferencias[a.id]??{desativadas:[],lidas:[]};
    const lista=[...(estado.avisos[a.id]??[]),...externos(a)];
    const vip=economia.carteira(a).vipAte;
    if(vip>agora()&&vip-agora()<=3*dia)lista.push({id:'vip-'+vip,quando:vip-3*dia,tipo:'vip',titulo:'Seu VIP vence em breve',link:'/store'});
    for(const e of agenda().filter(e=>e.inicio>=agora()-dia&&e.inicio<=agora()+dia)){
      lista.push({id:'evento-'+e.id,quando:e.inicio,tipo:'eventos',titulo:e.titulo,link:'/eventos?id='+encodeURIComponent(e.id)});
    }
    const unicos=[...new Map(lista.map(n=>[n.id,n])).values()];
    return {tipos:TIPOS_AVISO,desativadas:pref.desativadas,linhas:unicos.filter(n=>!pref.desativadas.includes(n.tipo))
      .sort(ordenar).slice(0,150).map(n=>({...n,lida:pref.lidas.includes(n.id)}))};
  }
  function privado(a,area,q) {
    const id=q.get('id');
    const personagens=a.personagens.map(c=>({id:c.id,nome:c.save.name}));
    if(area==='store')return {saldo:economia.carteira(a).saldo,historico:economia.carteira(a).transacoes.slice(-50).reverse(),personagens};
    if(area==='pedidos')return {pedidos:checkout.meus(a),sandbox:checkout.gateway?.id??null};
    if(area==='notificacoes')return avisos(a);
    if(area==='forum'){
      const t=porId(estado.topicos,id);
      return {perfil:registro(a.id),personagens,papel:tem(a,'moderador'),posts:t?.posts.filter(p=>p.autor===a.id).map(p=>p.id)??[]};
    }
    if(area==='criadores'){
      const c=estado.criadores[a.id];
      return {perfil:c??null,uso:c?Object.values(estado.pedidos??{}).filter(p=>p.cupom===c.codigo&&p.entregueEm&&!p.estornoEm).length:0};
    }
    if(area==='suporte'){
      if(id){const t=porId(estado.tickets,id);exigir(t&&ticketAutor(a,t),'ticketInvalido',404);return ticketPublico(t);}
      return {personagens,categorias:CATEGORIAS_TICKET,pedidos:checkout.meus(a),
        tickets:Object.values(estado.tickets).filter(t=>t.conta===a.id).sort(ordenar).slice(0,100).map(({id,titulo,status,quando})=>({id,titulo,status,quando}))};
    }
    if(area==='admin'){
      const funcoes=papeis(a);
      exigir(funcoes.length,'permissaoNegada',403);
      return {funcoes,metricas:metricas(funcoes),links:admin(a)?['/bazaar/admin','/operacoes/admin']:[],
        ...(admin(a)&&{contas:[...auth.contas.values()].slice(0,100).map(v=>({id:v.id,usuario:v.usuario,papeis:estado.papeis[v.id]??[]})),
          auditoria:estado.auditoria.slice(-100).reverse(),
          publicacoes:Object.values(estado.publicacoes),eventos:Object.values(estado.eventos)}),
        ...(tem(a,'moderador')&&{denuncias:Object.values(estado.denuncias).sort(ordenar).slice(0,100),
          criadores:Object.values(estado.criadores).filter(p=>!p.aprovado)}),
        ...(tem(a,'atendente')&&{tickets:Object.values(estado.tickets).sort(ordenar).slice(0,100)
          .map(({id,titulo,status,quando})=>({id,titulo,status,quando}))}),
        ...(tem(a,'comercial')&&{cupons:Object.values(estado.cupons??{}),catalogo:economia.catalogo({incluirOcultos:true}),
          pedidos:Object.values(estado.pedidos??{}).sort((a,b)=>b.criado-a.criado).slice(0,100)
            .map(({id,nome,valor,status,ambiente,estornoPendente,conciliar})=>({id,nome,valor,status,ambiente,estornoPendente,conciliar}))})};
    }
    falhar('rotaInvalida',404);
  }
  const perfilObrigatorio=a=>exigir(registro(a.id),'perfilForumObrigatorio');
  function mencionar(a,conteudo,t){
    const nomes=[...new Set([...conteudo.matchAll(/@([a-z0-9_]{3,24})/gi)].map(m=>m[1].toLowerCase()))];
    exigir(nomes.length<=5,'limiteMencoes');
    for(const [id,p] of Object.entries(estado.perfis)){
      if(id!==a.id&&nomes.includes(p.apelido.toLowerCase()))reservarAviso(id,'forum',rotulo(a.id)+' mencionou você em '+t.titulo,'/forum?id='+t.id);
    }
  }
  function foro(a,d) {
    if(d.acao==='perfil'){
      const apelido=texto(d.apelido,24);
      exigir(/^[a-z0-9_]{3,24}$/i.test(apelido)&&(!d.personagem||charPublico(a,d.personagem))&&
        !Object.entries(estado.perfis).some(([id,p])=>id!==a.id&&p.apelido.toLowerCase()===apelido.toLowerCase()),'perfilForumInvalido');
      estado.perfis[a.id]={apelido,personagem:d.personagem||null};
      return;
    }
    perfilObrigatorio(a);
    if(d.acao==='criar'){
      const titulo=texto(d.titulo,100), corpo=texto(d.texto,3000);
      exigir(titulo.length>=6&&corpo.length>=10&&CATEGORIAS_FORUM.includes(d.categoria));
      if(CATEGORIAS_FORUM.indexOf(d.categoria)===1||CATEGORIAS_FORUM.indexOf(d.categoria)===2)autorizar(a,'moderador');
      const t=criado({titulo,categoria:d.categoria,ultima:agora(),fixado:false,bloqueado:false,
        posts:[criado({autor:a.id,texto:corpo})]});
      mencionar(a,corpo,t);estado.topicos[t.id]=t;return {id:t.id};
    }
    const t=porId(estado.topicos,d.topico);
    exigir(t&&!t.oculto,'topicoInvalido',404);
    const p=t.posts.find(p=>p.id===d.post&&!p.oculto), corpo=texto(d.texto,3000);
    if(d.acao==='responder'){
      exigir(!t.bloqueado&&t.posts.length<500&&corpo.length>=2&&(!d.post||p));
      mencionar(a,corpo,t);
      t.posts.push(criado({autor:a.id,texto:corpo,citacao:p?{origem:p.id,apelido:rotulo(p.autor),texto:p.texto.slice(0,240)}:null}));t.ultima=agora();
    }else if(d.acao==='editar'){
      exigir(p?.autor===a.id&&!t.bloqueado&&corpo.length>=2,'permissaoNegada',403);
      p.texto=corpo;p.editado=agora();
    }else if(d.acao==='reagir'){
      exigir(p,'postInvalido',404);
      p.reacoes??={};
      if(p.reacoes[a.id])delete p.reacoes[a.id];else p.reacoes[a.id]=true;
    }else if(d.acao==='denunciar'){
      exigir(p&&corpo.length>=8&&!Object.values(estado.denuncias).some(r=>r.conta===a.id&&r.post===p.id&&!r.resolvida));
      const r=criado({conta:a.id,topico:t.id,post:p.id,motivo:corpo.slice(0,500),resolvida:false});
      estado.denuncias[r.id]=r;
    }else falhar('rotaInvalida',404);
  }
  function suporte(a,d){
    const titulo=texto(d.titulo,100), msg=texto(d.texto,3000);
    if(d.acao==='abrir'){
      exigir(titulo.length>=5&&msg.length>=8&&CATEGORIAS_TICKET.includes(d.categoria));
      if(d.personagem)auth.dono(a,d.personagem);
      if(d.pedido)checkout.obter(a,d.pedido);
      const fontes=d.transacao&&externos(a).some(n=>n.id===d.transacao&&['bazaar','mercado'].includes(n.tipo));
      exigir(!d.transacao||fontes||economia.carteira(a).transacoes.some(t=>t.id===d.transacao));
      exigir(Object.values(estado.tickets).filter(t=>t.conta===a.id&&t.status!=='encerrado').length<8,'limiteTickets');
      const t=criado({conta:a.id,titulo,categoria:d.categoria,personagem:d.personagem||null,pedido:d.pedido||null,
        transacao:d.transacao||null,status:'aberto',mensagens:[criado({texto:msg,equipe:false,anexo:validarCaptura(d.anexo)})]});
      estado.tickets[t.id]=t;return {id:t.id};
    }
    const t=porId(estado.tickets,d.ticket);
    exigir(t&&ticketAutor(a,t),'ticketInvalido',404);
    if(d.acao==='encerrar'){t.status='encerrado';return;}
    exigir(d.acao==='responder'&&t.status!=='encerrado'&&msg.length>=2&&t.mensagens.length<100);
    const equipe=a.id!==t.conta;
    t.status=equipe?'respondido':'aguardando';
    t.mensagens.push(criado({texto:msg,equipe,anexo:validarCaptura(d.anexo)}));
    if(equipe)reservarAviso(t.conta,'suporte','Seu ticket recebeu uma resposta','/suporte?id='+t.id);
  }
  function aplicarCriador(a,d){
    const c=estado.criadores[a.id];
    const nome=texto(d.nome,45),bio=texto(d.bio,500),redes={};
    exigir(d.acao==='candidatar'&&nome.length>=3&&bio.length>=8&&!c?.aprovado);
    for(const [id,hosts] of Object.entries(REDES)){
      const v=texto(d[id],250);if(!v)continue;
      let url;
      try{url=new URL(v);}catch{falhar('redeInvalida');}
      exigir(url.protocol==='https:'&&!url.username&&!url.password&&!url.port&&hosts.includes(url.hostname)&&url.pathname!=='/');
      redes[id]=url.href;
    }
    exigir(Object.keys(redes).length>0);
    estado.criadores[a.id]={id:c?.id??randomUUID(),nome,bio,redes,aprovado:false};
  }
  function administrativo(a,d) {
    if(d.acao==='cupom'){autorizar(a,'comercial');return {id:checkout.configurarCupon(d)};}
    if(d.acao==='catalogo'){
      autorizar(a,'comercial');
      exigir(economia.catalogo({incluirOcultos:true}).some(p=>p.id===d.produto));
      estado.catalogo[d.produto]={descricao:texto(d.descricao,500),destaque:d.destaque===true,oculto:d.oculto===true};
      return {id:d.produto};
    }
    if(d.acao==='moderarTopico'){
      autorizar(a,'moderador');
      const t=porId(estado.topicos,d.topico);
      exigir(t,'topicoInvalido',404);
      if(d.medida==='ocultarPost'){
        const p=t.posts.find(p=>p.id===d.post);exigir(p,'postInvalido',404);p.oculto=true;
        for(const r of t.posts)if(r.citacao?.origem===p.id)delete r.citacao;
        if(t.posts[0]===p)t.oculto=true;
      }else{exigir(['fixado','bloqueado','oculto'].includes(d.medida)&&typeof d.ativo==='boolean');t[d.medida]=d.ativo;}
      return;
    }
    if(d.acao==='resolverDenuncia'){
      autorizar(a,'moderador');const r=porId(estado.denuncias,d.id);exigir(r);r.resolvida=true;return;
    }
    if(d.acao==='aprovarCriador'){
      autorizar(a,'moderador');
      const c=Object.values(estado.criadores).find(p=>p.id===d.id);
      const codigo=texto(d.codigo,32).toUpperCase();
      exigir(c&&!c.aprovado&&Object.hasOwn(estado.cupons??{},codigo)&&!Object.values(estado.criadores).some(p=>p.codigo===codigo));
      Object.assign(c,{codigo,aprovado:true});return;
    }
    exigir(admin(a),'permissaoNegada',403);
    if(d.acao==='papel'){
      exigir(pessoa(d.conta)&&Array.isArray(d.papeis)&&d.papeis.every(p=>ROLES.includes(p)));
      estado.papeis[d.conta]=[...new Set(d.papeis)];return;
    }
    if(d.acao==='noticia'||d.acao==='evento'){
      const evento=d.acao==='evento', tabela=evento?estado.eventos:estado.publicacoes, anterior=porId(tabela,d.id);
      exigir(!d.id||anterior);
      const titulo=texto(d.titulo,110), corpo=texto(d.texto,6000), data=Date.parse(d.data);
      exigir(titulo.length>=5&&corpo.length>=8&&Number.isFinite(data)&&
        (evento?CATEGORIAS_EVENTO:CATEGORIAS_NOTICIA).includes(d.tipo));
      const p={id:anterior?.id??randomUUID(),titulo,texto:corpo,tipo:d.tipo,data,publicado:d.publicado===true,
        resumo:texto(d.resumo,250)||corpo.slice(0,170),capa:capa(d.capa)};
      if(evento){
        const inicio=Date.parse(d.inicio),fim=Date.parse(d.fim);
        exigir(fim>inicio);
        Object.assign(p,{quando:inicio,inicio,fim,regras:texto(d.regras,1500),requisitos:texto(d.requisitos,1000),recompensas:texto(d.recompensas,1200)});
      }else Object.assign(p,{destaque:d.destaque===true,mural:d.mural===true});
      tabela[p.id]=p;return {id:p.id};
    }
    if(d.acao==='aviso'){
      const titulo=texto(d.titulo,180);exigir(titulo.length>=5);
      exigir(!d.conta||pessoa(d.conta));
      for(const v of d.conta?[pessoa(d.conta)]:auth.contas.values())reservarAviso(v.id,'administracao',titulo,'/notificacoes');
      return;
    }
    falhar('rotaInvalida',404);
  }
  function anexo(a,id,msg){
    const t=porId(estado.tickets,id);
    exigir(t&&ticketAutor(a,t),'ticketInvalido',404);
    const anexo=t.mensagens.find(m=>m.id===msg)?.anexo;
    exigir(anexo,'anexoInvalido',404);
    return anexo;
  }
  async function agir(acesso,area,d,ip) {
    const a=acesso.conta;
    if(area==='pedidos'){
      if(d.acao==='criar')return checkout.criar(a,d);
      if(d.acao==='simular')return checkout.simular(a,d);
      falhar('rotaInvalida',404);
    }
    if(area==='store'&&d.acao==='comprar')return recomprar(a,d);
    if(area==='admin'){
      exigir(papeis(a).length,'permissaoNegada',403);
      await auth.reautenticar(acesso,d.senha,ip);
    }
    auth.validarSessao(acesso);
    const anterior=structuredClone(estado);
    try{
      let r;
      if(area==='forum')r=foro(a,d);
      else if(area==='suporte')r=suporte(a,d);
      else if(area==='criadores')aplicarCriador(a,d);
      else if(area==='admin'){
        r=administrativo(a,d);
        estado.auditoria.push(criado({conta:a.id,acao:d.acao,alvo:d.id??d.topico??d.conta??r?.id??null}));
      }else if(area==='notificacoes'){
        const pref=estado.preferencias[a.id]??={lidas:[],desativadas:[]};
        if(d.acao==='ler'){
          const visiveis=avisos(a).linhas;
          const ids=d.todas?visiveis.map(x=>x.id):visiveis.filter(x=>x.id===d.id).map(x=>x.id);
          pref.lidas=[...new Set([...pref.lidas,...ids])].slice(-1000);
        }else if(d.acao==='preferencias'){
          exigir(Array.isArray(d.desativadas)&&d.desativadas.every(x=>TIPOS_AVISO.includes(x)));
          pref.desativadas=[...new Set(d.desativadas)];
        }else falhar('rotaInvalida',404);
      }else falhar('rotaInvalida',404);
      gravar();return {ok:true,...r};
    }catch(e){
      for(const [k,v] of Object.entries(anterior)){
        if(k==='pedidos'||k==='cupons'){
          for(const id of Object.keys(estado[k]))delete estado[k][id];
          Object.assign(estado[k],v);
        }else estado[k]=v;
      }
      throw e;
    }
  }
  return {publico,privado,agir,mural,eventoAtivo,avisar:reservarAviso,papeis,anexo,agenda};
}
