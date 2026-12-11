/* Aviso de ORGANIZAÇÃO E LIMPEZA em tela cheia, 10 minutos antes do fim do turno de cada setor.
   Linha 1 / Linha 2 / Linha 3 (monitores ?monitor=1|2|3), Expedição (/expedicao) e Monitor Geral (/geral, avisa o setor que está terminando).
   O Laboratório tem o aviso de fim de expediente dentro do próprio monitor (/lab).
   Horário de fim vem da jornada cadastrada no painel (inclui dia com saída diferente). Textos: edite TEXTOS abaixo. */
(function(){
  var ANTES=10;      // minutos antes do fim do turno
  var DUR=45000;     // tempo na tela
  var TEXTOS={
    'Linha 1':['Organize a bancada e guarde ferramentas e materiais no lugar','Limpe a área de trabalho e recolha lixo e embalagens','Deixe as peças prontas identificadas e separadas','Desligue os equipamentos que não precisam ficar ligados'],
    'Linha 2':['Organize a bancada e guarde ferramentas e materiais no lugar','Limpe a área de trabalho e recolha lixo e embalagens','Deixe as peças prontas identificadas e separadas','Desligue os equipamentos que não precisam ficar ligados'],
    'Linha 3':['Organize a bancada e guarde ferramentas e materiais no lugar','Limpe a área de trabalho e recolha lixo e embalagens','Deixe as peças prontas identificadas e separadas','Desligue os equipamentos que não precisam ficar ligados'],
    'Logística':['Organize volumes, caixas e materiais de embalagem','Confira o que fica separado para a próxima expedição','Limpe a área e recolha lixo e fitas','Deixe a bancada e a balança limpas e organizadas'],
    'Laboratório':['Registre os resultados e deixe a bancada organizada','Limpe a bancada e guarde os equipamentos','Separe baterias estufadas ou avariadas','Descarte o lixo e deixe a área limpa']
  };
  var p=location.pathname.replace(/\/+$/,''),q=location.search;
  var setor=null,geral=false;
  if(p==='/expedicao')setor='Logística';
  else if(p==='/geral')geral=true;
  else if((p===''||p==='/'||p==='/index.html')){var m=/[?&]monitor=([123])/.exec(q);if(m)setor='Linha '+m[1]}
  if(!setor&&!geral)return;
  var pad=function(n){return String(n).padStart(2,'0')};
  var iso=function(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
  var lsG=function(k){try{return localStorage.getItem(k)}catch(e){return null}};
  var lsS=function(k,v){try{localStorage.setItem(k,v)}catch(e){}};
  var J=null;
  function carrega(){fetch('/api/labjornada',{cache:'no-store'}).then(function(r){return r.json()}).then(function(j){J=j}).catch(function(){})}
  carrega();setInterval(carrega,600000);
  var mm=function(h){return +h.slice(0,2)*60+ +h.slice(3,5)};
  function fimHoje(nome,d){ // minutos do dia em que o setor termina hoje (ou null se não trabalha)
    if(!J||!J.setores||!J.setores[nome])return null;
    var s=J.setores[nome],hoje=iso(d);
    if((J.feriados||[]).indexOf(hoje)>=0)return null;
    var util=(s.dias||[1,2,3,4,5]).indexOf(d.getDay())>=0;
    if(util)return mm((s.fimDia&&s.fimDia[hoje])||s.fim);
    var ex=(s.extras||[]).filter(function(e){return e.data===hoje});
    return ex.length?Math.max.apply(null,ex.map(function(e){return mm(e.fim)})):null;
  }
  var AC=null;
  function beep(){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();var t=AC.currentTime+.05;[523,659,523].forEach(function(f,i){var o=AC.createOscillator(),g=AC.createGain(),a=t+i*.22;o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.001,a);g.gain.exponentialRampToValueAtTime(.3,a+.03);g.gain.exponentialRampToValueAtTime(.001,a+.2);o.connect(g);g.connect(AC.destination);o.start(a);o.stop(a+.22)})}catch(e){}}
  ['click','keydown','touchstart','mousemove'].forEach(function(ev){addEventListener(ev,function(){try{if(AC&&AC.state==='suspended')AC.resume()}catch(e){}},{passive:true})});
  function mostra(nome,fim){
    var itens=(TEXTOS[nome]||TEXTOS['Linha 1']).map(function(t){return '<li style="margin:1.2vh 0">'+t+'</li>'}).join('');
    var e=document.createElement('div');e.id='fimdia-ov';e.className='monkeep';
    e.style.cssText='position:fixed;left:0;top:0;width:100%;height:100%;z-index:2147482000;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;background:radial-gradient(circle at 50% 35%,#1d6f8a,#06222e);color:#fff;font-family:Segoe UI,Arial,sans-serif;padding:3vh 5vw;box-sizing:border-box';
    e.innerHTML='<div style="font-size:min(14vw,16vh);line-height:1">🧹</div>'
      +'<div style="font-size:min(6.5vw,8vh);font-weight:900;letter-spacing:2px;margin-top:1vh">ORGANIZAÇÃO E LIMPEZA</div>'
      +'<div style="font-size:min(3.6vw,4.6vh);font-weight:800;color:#bfe9f5;margin-top:1vh">'+(geral?nome+' · ':'')+'faltam '+ANTES+' minutos para o fim do turno ('+pad(Math.floor(fim/60))+':'+pad(fim%60)+')</div>'
      +'<ul style="list-style:none;padding:0;margin:3vh 0 0;font-size:min(3.4vw,4.2vh);font-weight:700;line-height:1.2;max-width:90vw;text-align:left">'+itens+'</ul>';
    e.onclick=function(){e.remove()};
    document.body.appendChild(e);beep();
    setTimeout(function(){e.remove()},DUR);
  }
  function tick(){
    if(!J)return;
    var d=new Date(),agora=d.getHours()*60+d.getMinutes();
    (geral?['Linha 1','Linha 2','Linha 3','Logística','Laboratório']:[setor]).forEach(function(nome){
      var fim=fimHoje(nome,d);if(fim==null)return;
      if(agora<fim-ANTES||agora>=fim-ANTES+1)return; // só no minuto certo
      var k='fimdia:'+nome+':'+iso(d)+':'+fim;
      if(lsG(k))return;
      lsS(k,'1');mostra(nome,fim);
    });
  }
  setInterval(tick,5000);
})();
