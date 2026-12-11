/* Tema KIRASO oficial: monta o menu lateral (igual ao kiraso.online) e o rodape. Uso:
   <script src="/kz/kiraso.js" data-app="torre"></script>
   data-app: torre | painel | consulta ;  data-semmenu="1" = so as cores (telas de TV) ;  data-semrodape="1" = sem rodape */
(function(){
  if(window.__kz)return;window.__kz=1;
  var s=document.currentScript||{dataset:{}},app=s.dataset.app||'torre',semMenu=s.dataset.semmenu==='1';
  var I={grade:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    radar:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 12l6-6"/>',
    check:'<path d="M9 11l3 3 8-8"/><path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/>',
    mais:'<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    scan:'<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/>',
    power:'<path d="M12 2v10"/><path d="M18.4 6.6a9 9 0 1 1-12.8 0"/>',
    linhas:'<path d="M3 6h18M3 12h18M3 18h18"/>',
    tv:'<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
    lab:'<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/>',
    grafico:'<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
    caminhao:'<path d="M1 3h15v13H1z"/><path d="M16 8h4l3 3v5h-7z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>',
    chip:'<rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 1v4M15 1v4M9 19v4M15 19v4M1 9h4M1 15h4M19 9h4M19 15h4"/>',
    bancada:'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M7 20h10M12 16v4"/>',
    porta:'<path d="M3 21h18M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17"/><circle cx="14" cy="12" r="1"/>',
    busca:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>'};
  var MENUS={
    torre:{nome:'Torre de Controle',sub:'Santos & Zanon',grupos:[
      ['Acompanhamento',[['Pedidos','/acompanhar','radar'],['Conferir pedido','/','check']]],
      ['Cadastro',[['Cadastrar pedido','/cadastrar','mais']]],
      ['Peças',[['Bipar peças','/bipar','scan'],['Desligar lista','/desligar','power']]]]},
    painel:{nome:'Painel de Produção',sub:'Santos & Zanon',grupos:[
      ['Produção',[['Painel','/','grade'],['Linhas','/linhas','linhas'],['Resultados','/resultados','grafico']]],
      ['Monitores',[['Monitor geral','/geral','tv'],['Monitor laboratório','/lab','lab']]],
      ['Bancada',[['Bancada','/bancada','bancada'],['Bipar isca + chip','/chips','chip']]],
      ['Expedição',[['Expedição','/expedicao','caminhao'],['Portaria','/portaria','porta']]]]},
    consulta:{nome:'Painel de Produção',sub:'Consulta de pedidos',grupos:[['Consulta',[['Pedidos','#','busca']]]]}};
  if(window.KZ_MENU)MENUS[app]=window.KZ_MENU;
  if(semMenu&&s.dataset.semrodape==='1'&&s.src){var t=document.createElement('script');t.src=s.src.replace('kiraso.js','kiraso-tv.js');document.head.appendChild(t)}   // telas de TV: converte as cores escuras
  function svg(n){return '<svg viewBox="0 0 24 24">'+(I[n]||I.grade)+'</svg>'}
  function monta(){
    var b=document.body;if(!b||document.getElementById('kz-side'))return;
    b.classList.add('kz','kz-'+app);if(s.dataset.pagina)b.classList.add('kz-pg-'+s.dataset.pagina);
    if(!semMenu){
      var m=MENUS[app]||MENUS.torre,p=location.pathname.replace(/\.html$/,'').replace(/\/$/,'')||'/',h='';
      m.grupos.forEach(function(g){h+='<p class="kz-sec">'+g[0]+'</p>';g[1].forEach(function(it){var alvo=it[1].replace(/\/$/,'')||'/',on=it[1]==='#'||(alvo==='/'?(p==='/'||p==='/index'):p===alvo);
        h+='<a class="kz-item'+(on?' on':'')+'" href="'+it[1]+'">'+svg(it[2])+'<span>'+it[0]+'</span></a>'})});
      var a=document.createElement('aside');a.id='kz-side';a.setAttribute('aria-label','Menu');
      a.innerHTML='<a class="kz-logo" href="'+(app==='torre'?'/acompanhar':app==='painel'?'/':'#')+'"><i>SZ</i><span><b>'+m.nome+'</b><small>'+m.sub+'</small></span></a><nav>'+h+'</nav><div class="kz-pe"><i>SZ</i><span><b>Santos &amp; Zanon</b>Kiraso</span></div>';
      var ab=document.createElement('button');ab.id='kz-abre';ab.type='button';ab.title='Menu';ab.textContent='☰';ab.onclick=function(){b.classList.toggle('kz-aberto')};
      var f=document.createElement('div');f.id='kz-fundo';f.onclick=function(){b.classList.remove('kz-aberto')};
      b.insertBefore(f,b.firstChild);b.insertBefore(ab,b.firstChild);b.insertBefore(a,b.firstChild);b.classList.add('kz-menu');
    }
    if(!document.getElementById('kz-rodape')&&s.dataset.semrodape!=='1'){var r=document.createElement('footer');r.id='kz-rodape';r.textContent='© '+new Date().getFullYear()+' Santos & Zanon. Todos os direitos reservados.';b.appendChild(r)}
  }
  if(document.body)monta();else document.addEventListener('DOMContentLoaded',monta);
})();
