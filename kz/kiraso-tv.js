/* Tema KIRASO oficial para as TELAS DE TV (monitores das linhas, geral, laboratorio, resultados, expedicao).
   As TVs foram desenhadas escuras, com centenas de cores no codigo. Em vez de reescrever cada tela, este script
   converte as cores na hora: fundo escuro -> claro (padrao Kiraso), texto claro -> escuro, e mantem as cores de destaque
   (verde/vermelho/azul vivos de botoes, barras e alertas). Vale para os estilos da pagina, as animacoes e o que o
   JavaScript desenha depois (observa a tela). Carregado pelo kiraso.js so nas TVs. */
(function(){
  if(window.__kzTv)return;window.__kzTv=1;
  var cache={};
  function hsl(r,g,b){r/=255;g/=255;b/=255;var mx=Math.max(r,g,b),mn=Math.min(r,g,b),h=0,s=0,l=(mx+mn)/2;
    if(mx!==mn){var d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;h/=6}return[h,s,l]}
  function rgb(h,s,l){function f(p,q,t){if(t<0)t+=1;if(t>1)t-=1;return t<1/6?p+(q-p)*6*t:t<1/2?q:t<2/3?p+(q-p)*(2/3-t)*6:p}
    if(s===0){var v=Math.round(l*255);return[v,v,v]}var q=l<.5?l*(1+s):l+s-l*s,p=2*l-q;return[f(p,q,h+1/3),f(p,q,h),f(p,q,h-1/3)].map(function(x){return Math.round(x*255)})}
  function vivo(c){return c[1]>.45&&c[2]>.27&&c[2]<.63}
  // papel: 'bg' fundo/borda, 'tx' texto
  function conv(r,g,b,papel){var c=hsl(r,g,b),h=c[0],s=c[1],l=c[2];
    if(papel==='auto'){if(s>.45&&l>.27)return null;papel=l<.5?'bg':'tx'}   // variavel com cor viva (ex.: cor de cada secao) fica como esta
    if(papel==='bg'){ if(vivo(c)||l>=.55)return null;            // destaque vivo ou ja claro: mantem
      var nl=l<.12?(l<.07?.975:.995):l<.25?.94:l<.4?.9:.86;      // quase preto = fundo da pagina; um pouco mais claro = cartao branco
      return rgb(h,Math.min(s,.55),nl)}
    if(papel==='bd'){ if(vivo(c)||l>=.55)return null; return rgb(h,Math.min(s,.35),.84)}
    if(l<=.55)return null;                                        // texto ja escuro o bastante
    var nl2=Math.max(.1,Math.min(.36,(1-l)*1.05));
    return rgb(h,s<.15?Math.min(s,.25):Math.min(1,s*1.05),s<.15?Math.min(nl2,.16):nl2)}
  var RE=/#([0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b|rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)|\b(white|black)\b/gi;
  function troca(val,papel){var k=papel+'|'+val;if(cache[k]!==undefined)return cache[k];
    var out=val.replace(RE,function(m,hex,r,g,b,a,nome){var R,G,B,A=null;
      if(hex){if(hex.length<=4){R=parseInt(hex[0]+hex[0],16);G=parseInt(hex[1]+hex[1],16);B=parseInt(hex[2]+hex[2],16);if(hex.length===4)A=parseInt(hex[3]+hex[3],16)/255}
        else{R=parseInt(hex.slice(0,2),16);G=parseInt(hex.slice(2,4),16);B=parseInt(hex.slice(4,6),16);if(hex.length===8)A=parseInt(hex.slice(6,8),16)/255}}
      else if(nome){if(nome.toLowerCase()==='white'){R=G=B=255}else{R=G=B=0}}
      else{R=+r;G=+g;B=+b;if(a!=null)A=/%$/.test(a)?parseFloat(a)/100:+a}
      if(A!==null&&A<.04)return m;
      var n=conv(R,G,B,papel);if(!n)return m;
      return A===null?'rgb('+n.join(',')+')':'rgba('+n.join(',')+','+(+A.toFixed(3))+')'});
    cache[k]=out;return out}
  function papelDe(p){if(p==='color'||p==='fill'||p==='-webkit-text-fill-color'||p==='caret-color'||p==='text-decoration-color')return'tx';
    if(/^border|^outline|^column-rule/.test(p))return'bd';
    if(/^background|^stroke/.test(p))return'bg';if(/^--/.test(p))return'auto';return null}
  function bgVivo(st){var v=st.getPropertyValue('background-color')+' '+st.getPropertyValue('background-image');var vv=false;
    v.replace(RE,function(m,hex,r,g,b,a,nome){var R,G,B;if(hex&&hex.length>=6){R=parseInt(hex.slice(0,2),16);G=parseInt(hex.slice(2,4),16);B=parseInt(hex.slice(4,6),16)}
      else if(hex){R=parseInt(hex[0]+hex[0],16);G=parseInt(hex[1]+hex[1],16);B=parseInt(hex[2]+hex[2],16)}else if(r!=null){R=+r;G=+g;B=+b;if(a!=null&&+a<.5)return m}else return m;
      if(vivo(hsl(R,G,B)))vv=true;return m});return vv}
  function estilo(st){if(!st||!st.length)return;var viv=bgVivo(st),mud=[];
    for(var i=0;i<st.length;i++){var p=st[i];if(p==='text-shadow'&&!viv&&/#0|#1|rgba?\(\s*0|black|#000/i.test(st.getPropertyValue(p))){mud.push([p,'none',st.getPropertyPriority(p)]);continue}   // sombra escura embaixo de letra que agora e escura: borra
      var pp=papelDe(p);if(!pp)continue;if(pp==='tx'&&viv)continue;
      var v=st.getPropertyValue(p);if(!v||!/#|rgb|white|black/i.test(v))continue;var n=troca(v,pp);if(n!==v)mud.push([p,n,st.getPropertyPriority(p)])}
    for(var j=0;j<mud.length;j++)st.setProperty(mud[j][0],mud[j][1],mud[j][2])}
  var ILHA='#ov,#pt-ov,#lb-ov,[data-kz-ilha]',ILHA_RE=/#ov|#pt-ov|#lb-ov/;
  function regras(lista){if(!lista)return;for(var i=0;i<lista.length;i++){var r=lista[i];
    if(r.selectorText&&ILHA_RE.test(r.selectorText))continue;   // avisos de tela cheia (alerta / comemoracao) ficam com as cores originais
    if(r.style)estilo(r.style);if(r.cssRules)regras(r.cssRules)}}
  var feitas=new WeakSet();
  function folha(sh){if(!sh||feitas.has(sh))return;var on=sh.ownerNode;if(on&&on.closest&&on.closest(ILHA)){feitas.add(sh);return}try{var rs=sh.cssRules;feitas.add(sh);regras(rs)}catch(e){}}
  function folhas(){for(var i=0;i<document.styleSheets.length;i++){var s=document.styleSheets[i];if(s.href&&/\/kz\//.test(s.href))continue;folha(s)}}
  var visto=new WeakMap();
  function el(e){if(e.nodeType!==1)return;
    var a0=e.getAttribute('style')||'';
    if(/position:\s*fixed/.test(a0)&&/inset:\s*0|width:\s*100v/.test(a0)&&+((a0.match(/z-index:\s*(\d+)/)||[])[1]||0)>=9000)e.setAttribute('data-kz-ilha','1');
    if(e.closest&&e.closest(ILHA)){if(e.tagName==='STYLE'&&e.sheet)feitas.add(e.sheet);return}
    if(e.tagName==='STYLE'){folha(e.sheet);return}
    var a=e.getAttribute('style');if(a&&visto.get(e)!==a){estilo(e.style);visto.set(e,e.getAttribute('style'))}
    if(e.namespaceURI==='http://www.w3.org/2000/svg'){['fill','stroke'].forEach(function(at){var v=e.getAttribute(at);if(v&&/#|rgb/.test(v)){var n=troca(v,at==='fill'?(e.tagName==='text'?'tx':'bg'):'bd');if(n!==v)e.setAttribute(at,n)}})}}
  function arvore(r){el(r);if(r.querySelectorAll){var t=r.querySelectorAll('[style],style,svg *');for(var i=0;i<t.length;i++)el(t[i])}}
  function liga(){document.documentElement.classList.add('kz-tv');folhas();arvore(document.body);
    new MutationObserver(function(ms){for(var i=0;i<ms.length;i++){var m=ms[i];
      if(m.type==='attributes')el(m.target);
      else for(var j=0;j<m.addedNodes.length;j++){var n=m.addedNodes[j];if(n.nodeType===1)arvore(n)}}
      folhas()}).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['style','fill','stroke']});
    setInterval(folhas,5000)}
  window.kzTvTroca=troca;
  if(document.body)liga();else document.addEventListener('DOMContentLoaded',liga);
})();
