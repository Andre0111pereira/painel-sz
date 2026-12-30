/* Aviso de campanha atrasada em tela cheia — compartilhado por /geral, /expedicao e /lab.
   - Atraso: dispara 5 min depois de passar do horário previsto de término (tempo útil de expediente).
   - Pré-aviso: 20 min antes de atrasar (só na página com data-pre="1": Monitor Geral).
   - Só considera a campanha que está rodando em cada linha (Linha 1 / Linha 2 / Linha 3) e só em horário de expediente.
   - Não mexe nos monitores S01/S02/S03. Teclas de teste: X = aviso de atraso · Y = pré-aviso · Esc fecha. */
(function(){
const ATRASO_MIN=5, PRE_MIN=20;
const LOGI=/^\/expedicao/.test(location.pathname),LABM=/^\/lab/.test(location.pathname);
const CS=document.currentScript,PRE=!!(CS&&CS.dataset.pre==='1'),SO_URG=!!(CS&&CS.dataset.only==='urg'),MINHA_LINHA=(CS&&CS.dataset.linha)||'';
const CHAVE='atrAv_'+location.pathname;
const pad=n=>String(n).padStart(2,'0');
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const lsG=(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}};
const lsS=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const LN=x=>{const s=String(x||'').toLowerCase();return s.startsWith('lab')?'LAB':s.startsWith('log')?'LOG':/1$/.test(s)?'L1':/2$/.test(s)?'L2':/3$/.test(s)?'L3':s.toUpperCase()};
const STN={L1:'Linha 1',L2:'Linha 2',L3:'Linha 3'};
const n4=p=>String(p||'').slice(0,4);
const dmh=s=>s?s.slice(8,10)+'/'+s.slice(5,7)+' '+s.slice(11,16):'—';
/* calendário de produção (mesma conta dos monitores S01/S02) */
let CAL={},P=[];
const hmm=t=>{const [a,b]=(t||'0:0').split(':');return (+a||0)*60+(+b||0)};
const tms=s=>Date.parse((s.length===10?s+'T00:00':s)+'Z'),tstr=m=>new Date(m).toISOString().slice(0,16),addDay=(d,n)=>tstr(tms(d)+n*864e5).slice(0,10);
const agoraSeg=()=>new Date().toLocaleString('sv',{timeZone:'America/Sao_Paulo'}).replace(' ','T');
function segsDia(st,d){const j=(CAL.setores||{})[st];if(!j)return [];const w=new Date(tms(d)).getUTCDay();let s=[];
  if(j.dias.includes(w)&&!(CAL.feriados||[]).includes(d)){s=[[hmm((j.iniDia&&j.iniDia[d])||j.ini),hmm((j.fimDia&&j.fimDia[d])||j.fim)]];const ov=j.almDia&&j.almDia[d],aI=ov?ov.ini:j.almIni,aF=ov?ov.fim:j.almFim,cuts=[...(aI&&aF?[[hmm(aI),hmm(aF)]]:[]),...(j.pausas||[]).map(p=>[hmm(p.ini),hmm(p.fim)])];
    cuts.forEach(([x,y])=>{s=s.flatMap(([a,b])=>{if(y<=a||x>=b)return [[a,b]];const r=[];if(x>a)r.push([a,x]);if(y<b)r.push([y,b]);return r})})}
  (j.extras||[]).filter(e=>e.data===d).forEach(e=>s.push([hmm(e.ini),hmm(e.fim)]));
  s=s.filter(x=>x[1]>x[0]).sort((a,b)=>a[0]-b[0]);const r=[];s.forEach(x=>{const l=r[r.length-1];if(l&&x[0]<=l[1])l[1]=Math.max(l[1],x[1]);else r.push([x[0],x[1]])});return r}
function segProd(st,a,b){const A=tms(a),B=tms(b);let s=0;if(!(B>A))return 0;
  for(let d=a.slice(0,10),n=0;tms(d)<B&&n<800;d=addDay(d,1),n++){const base=tms(d);for(const [x,y] of segsDia(st,d)){const lo=Math.max(A,base+x*6e4),hi=Math.min(B,base+y*6e4);if(hi>lo)s+=(hi-lo)/1e3}}return s}
const restanteProd=(st,agora,fim)=>tms(fim)>=tms(agora)?segProd(st,agora,fim):-segProd(st,fim,agora);
const emExpediente=(st,agora)=>{const d=agora.slice(0,10),base=tms(d),t=tms(agora);return segsDia(st,d).some(([x,y])=>t>=base+x*6e4&&t<base+y*6e4)};
const comp=(a,b)=>((a.ordem??1e9)-(b.ordem??1e9))||String(a.inicio||'9').localeCompare(String(b.inicio||'9'))||String(a.cliente).localeCompare(String(b.cliente));

/* simulação (teste): window.AtrasoAlerta.sim.L1 = true força a campanha atual da linha como muito atrasada */
const SIM={};
function fimDe(l,cur){
  if(SIM[l]){const d=new Date();d.setDate(d.getDate()-1);while(d.getDay()===0||d.getDay()===6)d.setDate(d.getDate()-1);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'T14:00'}
  return (cur.previsao||'').slice(0,16)}

/* ---------- tela cheia ---------- */
let AC=null;
function beep(fs){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();const t=AC.currentTime+.05;fs.forEach((f,i)=>{const o=AC.createOscillator(),g=AC.createGain(),a=t+i*.24;o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.001,a);g.gain.exponentialRampToValueAtTime(.3,a+.03);g.gain.exponentialRampToValueAtTime(.001,a+.24);o.connect(g);g.connect(AC.destination);o.start(a);o.stop(a+.28)})}catch(e){}}
['click','keydown','touchstart','mousemove'].forEach(ev=>addEventListener(ev,()=>{try{if(AC&&AC.state==='suspended')AC.resume()}catch(e){}},{passive:true}));
const st=document.createElement('style');
st.textContent=`#atr-ov{position:fixed;inset:0;z-index:2147483000;display:none;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:3vmin 6vmin;color:#fff;font-family:Segoe UI,Arial,sans-serif;cursor:pointer;background:radial-gradient(circle at 50% 30%,#7a0f0f,#2a0505)}
#atr-ov.on{display:flex}#atr-ov.pre{background:radial-gradient(circle at 50% 30%,#8a5a00,#2b1c00)}#atr-ov.sx{background:radial-gradient(circle at 50% 25%,#0f4d3a,#04140f);cursor:pointer;justify-content:flex-start;padding-top:5vmin}#atr-ov.sx::before{border-color:#3ddc97;animation:atrP 2.4s infinite}
#atr-ov.sx .tg{color:#c8ffe6}#atr-ov.sx .hr{font-size:6vmin;font-weight:800;color:#9ff0c9;margin-top:1vmin}
#atr-ov .cena{position:absolute;left:0;right:0;bottom:3vmin;height:26vmin;overflow:hidden;pointer-events:none}
#atr-ov .rua{position:absolute;left:0;right:0;bottom:3vmin;height:1.1vmin;background:repeating-linear-gradient(90deg,#9ff0c9 0 5vmin,transparent 5vmin 10vmin);opacity:.55;animation:atrRua .5s linear infinite}
@keyframes atrRua{to{background-position:-10vmin 0}}
#atr-ov .veic{position:absolute;bottom:4.5vmin;left:-24vmin;font-size:16vmin;line-height:1;animation:atrAnda 5.4s ease-in 2 both}
#atr-ov .veic i{display:block;font-style:normal;animation:atrBob .28s ease-in-out infinite alternate}
#atr-ov .veic.caixa i{animation:atrHop .5s ease-in-out infinite alternate}
#atr-ov .veic.est{animation:atrEntra 5.4s ease-in 2 both}
#atr-ov .pred{position:absolute;bottom:4.5vmin;right:6vmin;font-size:19vmin;line-height:1}
#atr-ov .veic svg{display:block;height:21vmin;width:auto;overflow:visible}
#atr-ov .rod{animation:atrRoda .45s linear infinite}
@keyframes atrRoda{to{transform:rotate(360deg)}}
@keyframes atrAnda{0%{left:-60vmin}100%{left:calc(100vw + 4vmin)}}
@keyframes atrEntra{0%{left:-24vmin;opacity:1;transform:scale(1)}80%{left:calc(100vw - 33vmin);opacity:1;transform:scale(1)}100%{left:calc(100vw - 30vmin);opacity:0;transform:scale(.4)}}
@keyframes atrBob{from{transform:translateY(0)}to{transform:translateY(-1vmin)}}
@keyframes atrHop{from{transform:translateY(0) rotate(-6deg)}to{transform:translateY(-4vmin) rotate(6deg)}}
#atr-ov.ur{background:radial-gradient(circle at 50% 30%,#9a3a00,#2b0f00)}#atr-ov.ur::before{border-color:#ff8a1f;animation:atrP .8s infinite}#atr-ov.ur .rd{color:#ffd9a8}#atr-ov.rp{background:radial-gradient(circle at 50% 30%,#12467f,#06172b)}#atr-ov.rp::before{border-color:#58a6ff;animation:atrP 2.2s infinite}#atr-ov.rp .rd{color:#cfe4ff}
#atr-ov.pu{background:#b3121b;animation:atrFlash .8s steps(1) infinite;cursor:default}#atr-ov.pu::before{border-color:#fff;animation:atrP .5s infinite}#atr-ov.pu .rd{color:#fff;background:rgba(0,0,0,.4);border-radius:3vmin;padding:1.5vmin 4vmin;font-size:6.2vmin}#atr-ov.pu .tg{font-size:7vmin}
@keyframes atrFlash{50%{background:#ff6a00}}
#atr-ov.rc{background:radial-gradient(circle at 50% 30%,#ffd60a,#b88a00);color:#1a1300;cursor:pointer}#atr-ov.rc::before{border-color:#7a5c00;animation:atrP 1.8s infinite}#atr-ov.rc .br{background:rgba(0,0,0,.55)}#atr-ov.rc .tg{font-size:7vmin}#atr-ov.rc .rtt{font-size:4vmin;font-weight:900;letter-spacing:1vmin;background:#1a1300;color:#ffd60a;border-radius:2vmin;padding:.6vmin 3vmin;margin-top:2vmin}#atr-ov.rc .rtx{text-shadow:none}#atr-ov.rc.pisca{animation:atrPisca .9s steps(1) infinite}@keyframes atrPisca{0%{background:#ffd60a}50%{background:#7a5c00}}#atr-ov .rtx{font-weight:900;line-height:1.15;max-width:92vw;margin:2vmin 0;text-shadow:0 0 3vmin rgba(0,0,0,.5)}
#atr-ov.pu .num{font-size:11vmin;font-weight:900;line-height:1;margin:.5vmin 0 1.5vmin}#atr-ov.pu .tmr{display:flex;gap:3vmin;flex-wrap:wrap;justify-content:center;margin-top:3vmin}#atr-ov.pu .tmr div{background:rgba(0,0,0,.45);border:.5vmin solid #fff;border-radius:3vmin;padding:1.2vmin 3.5vmin;font-size:4.4vmin;font-weight:800}#atr-ov.pu .tmr b{font-size:7.5vmin;font-variant-numeric:tabular-nums}#atr-ov.pu .tmr small{font-size:3.6vmin;opacity:.9;font-weight:700}
#atr-pb{position:fixed;left:0;right:0;top:0;z-index:2147482000;display:none;text-align:center;font:900 3.6vmin Segoe UI,Arial,sans-serif;color:#fff;padding:1vmin 2vmin;pointer-events:none;background:#c1121f;animation:atrFlash 1s steps(1) infinite}#atr-pb.on{display:block}
#atr-ov::before{content:"";position:absolute;inset:0;border:1.6vmin solid #ff3b30;animation:atrP 1s infinite;pointer-events:none}#atr-ov.pre::before{border-color:#ffb020;animation:atrP 1.6s infinite}
@keyframes atrP{0%,100%{opacity:1}50%{opacity:.12}}
#atr-ov .tg{font-size:5.2vmin;font-weight:900;letter-spacing:.5vmin}#atr-ov .nm{font-size:22vmin;font-weight:900;line-height:1;margin:1.5vmin 0;text-shadow:0 0 4vmin rgba(0,0,0,.5)}
#atr-ov .cl{font-size:7vmin;font-weight:800;max-width:92vw}#atr-ov .ch{display:flex;gap:2vmin;flex-wrap:wrap;justify-content:center;margin-top:3vmin}
#atr-ov .ch div{font-size:4vmin;font-weight:800;background:rgba(0,0,0,.35);border:.4vmin solid rgba(255,255,255,.4);border-radius:3vmin;padding:.8vmin 3vmin}
#atr-ov .rd{font-size:6vmin;font-weight:900;color:#ffd0cc;margin-top:3.5vmin}#atr-ov.pre .rd{color:#ffe9a8}
#atr-ov .ft{font-size:3.3vmin;font-weight:700;opacity:.85;margin-top:3vmin;max-width:90vw}#atr-ov .br{position:absolute;left:0;bottom:0;height:1.2vmin;width:100%;background:rgba(255,255,255,.55);transform-origin:0 0}`;
document.head.appendChild(st);
const ov=document.createElement('div');ov.id='atr-ov';document.body.appendChild(ov);
let FILA=[],TM=null;
const KP=SO_URG?'monkeep ':'';let PUI=null,PUT=null;
function fecha(){clearTimeout(TM);TM=null;clearTimeout(PUI);PUI=null;clearInterval(PUT);PUT=null;ov.className=KP+'';ov.innerHTML='';setTimeout(prox,600)}
const VOZ='francisca'; // vozes geradas em /voz: francisca, thalita ou antonio
function toque(){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();const t=AC.currentTime+.05;
  [[523.25,0],[659.25,.17],[783.99,.34],[1046.5,.51],[783.99,.78],[1046.5,.95]].forEach(([f,d])=>{[[1,.22],[2,.07]].forEach(([m,v])=>{const o=AC.createOscillator(),g=AC.createGain(),a=t+d;o.type='sine';o.frequency.value=f*m;g.gain.setValueAtTime(.001,a);g.gain.exponentialRampToValueAtTime(v,a+.02);g.gain.exponentialRampToValueAtTime(.001,a+.7);o.connect(g);g.connect(AC.destination);o.start(a);o.stop(a+.75)})})}catch(e){}}
function voz(k){try{const a=new Audio('voz/'+VOZ+'-'+k+'.mp3');a.volume=1;a.play().catch(()=>{})}catch(e){}}
const PB=document.createElement('div');PB.id='atr-pb';document.body.appendChild(PB);let PBT=null;
function banner(fim,txt){clearInterval(PBT);const f=()=>{const r=Math.round((fim-Date.now())/1000);if(r<=0){clearInterval(PBT);PB.className=KP.trim();PB.textContent='';return}PB.className=KP+'on';PB.textContent='⚡ '+txt+' — comece em '+Math.floor(r/60)+':'+pad(r%60)};f();PBT=setInterval(f,1000)}
const RODA=(x,y,r)=>`<g class="rod" style="transform-origin:${x}px ${y}px"><circle cx="${x}" cy="${y}" r="${r}" fill="#1f2937"/><circle cx="${x}" cy="${y}" r="${r*0.62}" fill="#cbd5e1"/><path d="M${x-r*0.62} ${y}H${x+r*0.62}M${x} ${y-r*0.62}V${y+r*0.62}" stroke="#64748b" stroke-width="3"/><circle cx="${x}" cy="${y}" r="${r*0.18}" fill="#475569"/></g>`;
const SVG_MOTO=`<svg viewBox="0 0 320 165" xmlns="http://www.w3.org/2000/svg"><ellipse cx="165" cy="161" rx="150" ry="4" fill="#000" opacity=".3"/>
<rect x="40" y="30" width="92" height="58" rx="6" fill="#e63946"/><rect x="40" y="30" width="92" height="14" rx="6" fill="#b91c2c"/><rect x="52" y="56" width="68" height="8" rx="2" fill="#fff" opacity=".92"/>
<rect x="48" y="4" width="40" height="28" rx="2" fill="#c8935a"/><rect x="62" y="4" width="10" height="28" fill="#ecd3a6"/><rect x="90" y="11" width="32" height="21" rx="2" fill="#d9a066"/><rect x="101" y="11" width="9" height="21" fill="#f3dfb8"/>
<rect x="34" y="86" width="108" height="7" rx="3" fill="#374151"/>
${RODA(75,132,27)}
<path d="M75 132L132 112" stroke="#374151" stroke-width="8" stroke-linecap="round"/>
<path d="M233 90L245 132" stroke="#9ca3af" stroke-width="7" stroke-linecap="round"/>
<path d="M233 88L296 74V110L233 98Z" fill="#fde047" opacity=".22"/>
<path d="M94 94H178Q206 92 224 108L212 124H120Q98 124 94 110Z" fill="#2563eb"/>
<path d="M97 93Q125 85 172 90V99H97Z" fill="#111827"/>
<rect x="124" y="112" width="52" height="19" rx="4" fill="#4b5563"/>
<path d="M96 127L152 129" stroke="#9ca3af" stroke-width="7" stroke-linecap="round"/>
<path d="M216 86L224 66H236" stroke="#111827" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
<ellipse cx="231" cy="94" rx="7" ry="9" fill="#fde047"/>
${RODA(245,132,27)}
<path d="M232 112Q254 102 268 120" stroke="#2563eb" stroke-width="6" fill="none" stroke-linecap="round"/>
<path d="M150 94L192 99L200 124" stroke="#1f2937" stroke-width="14" fill="none" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="207" cy="128" rx="12" ry="5" fill="#111827"/>
<path d="M146 92L172 54" stroke="#f97316" stroke-width="28" stroke-linecap="round"/>
<path d="M172 58L198 68L220 68" stroke="#ea580c" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="222" cy="67" r="6" fill="#111827"/>
<circle cx="181" cy="34" r="16" fill="#fff"/><path d="M186 27Q202 27 199 39L184 41Z" fill="#0ea5e9"/><path d="M165 30Q181 14 197 26" stroke="#e63946" stroke-width="4" fill="none"/></svg>`;
const SVG_CORREIOS=`<svg viewBox="0 0 360 165" xmlns="http://www.w3.org/2000/svg"><ellipse cx="180" cy="161" rx="170" ry="4" fill="#000" opacity=".3"/>
<rect x="8" y="14" width="212" height="106" rx="7" fill="#ffcc00"/><rect x="8" y="14" width="212" height="8" rx="4" fill="#e6b800"/>
<text x="114" y="64" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="900" font-size="30" fill="#003da5">CORREIOS</text>
<path d="M222 48H280Q298 48 306 66L330 92Q340 100 340 112V124H222Z" fill="#ffcc00"/>
<path d="M232 57H278Q288 57 294 69L308 90H232Z" fill="#bfe3ff"/><path d="M236 61H276L284 74H236Z" fill="#fff" opacity=".35"/>
<rect x="8" y="80" width="332" height="14" fill="#003da5"/>
<rect x="8" y="120" width="332" height="10" rx="3" fill="#374151"/><rect x="330" y="104" width="14" height="22" rx="3" fill="#9ca3af"/>
<circle cx="336" cy="100" r="6" fill="#fff7a8"/><path d="M342 96L360 90V112L342 106Z" fill="#fde047" opacity=".3"/>
<path d="M44 138A26 26 0 0 1 96 138" fill="#1f2937"/><path d="M132 138A26 26 0 0 1 184 138" fill="#1f2937"/><path d="M262 138A26 26 0 0 1 314 138" fill="#1f2937"/>
${RODA(70,138,22)}${RODA(158,138,22)}${RODA(288,138,22)}</svg>`;
const VEIC={'Correios':[SVG_CORREIOS,'',0],'Motoboy':[SVG_MOTO,'',0],'Transportadora':['🚚','',1],'Entrega própria':['🚐','',1],'Retirada pelo cliente':['🚶','',1],'Outro':['🚚','',1]};
function cenaSaida(a){const v=a.estoque?['📦','caixa est',0]:(VEIC[a.via]||VEIC['Outro']);
  return `<div class="rua"></div><div class="cena"><div class="veic ${v[1]}"${v[2]?' style="transform:scaleX(-1)"':''}><i>${v[0]}</i></div>${a.estoque?'<div class="pred">🏬</div>':''}</div>`}
function prox(){if(TM||!FILA.length)return;const a=FILA.shift();
  if(a.sx){ov.className=KP+'on sx';
    ov.innerHTML=`<div class="tg">${a.estoque?'🏬 FOI PARA O ESTOQUE':'🚚 SAIU DA EXPEDIÇÃO'}</div><div class="hr">às ${esc(a.hora)}</div><div class="nm" style="font-size:15vmin;margin:.5vmin 0">${esc(a.num)}</div><div class="cl" style="font-size:6vmin">${esc(a.cli)}</div><div class="ch"><div><b>${a.qtd}</b> peça(s)</div>${a.estoque?'':`<div>por ${esc(a.via||'—')}</div>`}</div>${cenaSaida(a)}<div class="br"></div>`;
    ov.querySelector('.br').animate([{transform:'scaleX(1)'},{transform:'scaleX(0)'}],{duration:11000,easing:'linear'});beep([698,523,698]);TM=setTimeout(fecha,11000);return}
  if(a.rc){const MS=a.part?60000:Math.max(22500,Math.min(45000,(a.texto||'').length*225));ov.className=KP+'on rc';
    if(a.por)ov.className+=a.mudo?' pisca':'';
    ov.innerHTML=`<div class="tg"${a.por?' style="font-size:13vmin;line-height:1"':''}>${esc(a.cab||'📣 ATENÇÃO — '+String(a.linha).toUpperCase())}</div>${a.por?'<div class="rtt" style="font-size:7vmin">'+esc(String(a.de||'PORTARIA').toUpperCase())+'</div>':a.cab?'':'<div class="rtt">RECADO</div>'}${a.sub?`<div class="cl" style="margin:2vmin 0">${esc(a.sub)}</div>`:''}<div class="rtx" style="font-size:${a.texto.length>90?6.5:a.texto.length>45?8:10}vmin">${esc(a.texto)}</div><div class="ft">${esc(a.rod||'')}</div><div class="br"></div>`;
    ov.querySelector('.br').animate([{transform:'scaleX(1)'},{transform:'scaleX(0)'}],{duration:MS,easing:'linear'});
    if(!a.mudo){toque();if(a.audio)setTimeout(()=>{try{const au=new Audio('voz/'+a.audio);au.volume=1;au.play().catch(()=>{})}catch(e){}},1900);else if(a.vz)setTimeout(()=>voz(a.vz),1900)}TM=setTimeout(fecha,MS);return}
  if(a.pu){const MS=70000,T0=Date.now()+5*60000;ov.className=KP+'on pu';
    const hm=f=>f.slice(0,10)===agoraSeg().slice(0,10)?f.slice(11,16):dmhx(f);
    ov.innerHTML=`<div class="tg">⚠ ATENÇÃO — ${esc(a.linha.toUpperCase())} ⚠</div><div class="nm" style="font-size:13vmin">PRIORIDADE</div>${a.num?`<div class="num">${/^Protocolo/.test(a.num)?'':'Campanha '}${esc(a.num)}</div>`:''}<div class="cl">${esc(a.cli)}</div><div class="ch"><div><b>${a.qtd}</b> peça(s)</div>${a.mod?`<div>${esc(a.mod)}</div>`:''}</div><div class="rd">${esc(a.rd)}</div>${a.ex?`<div class="rd" style="margin-top:1.5vmin;font-size:5vmin">${esc(a.ex)}</div>`:''}${a.vb?`<div class="tmr"><div>${esc(a.vb)} EM <b class="t1">05:00</b></div>${a.fim?`<div>${esc(a.fb)} ATÉ <b>${esc(hm(a.fim))}</b> <small class="t2"></small></div>`:''}</div>`:''}<div class="br"></div>`;
    ov.querySelector('.br').animate([{transform:'scaleX(1)'},{transform:'scaleX(0)'}],{duration:MS,easing:'linear'});
    const mmss=r=>pad(Math.floor(r/60))+':'+pad(r%60),hms=r=>Math.floor(r/3600)+':'+pad(Math.floor(r%3600/60))+':'+pad(r%60);
    const tic=()=>{const r1=Math.round((T0-Date.now())/1000),e1=ov.querySelector('.t1'),e2=ov.querySelector('.t2');if(e1)e1.textContent=r1>0?mmss(r1):'JÁ!';
      if(e2&&a.fim){const r2=Math.round((tms(a.fim)-tms(agoraSeg()))/1000);e2.textContent=r2>0&&r2<86400?'(faltam '+(r2>=3600?hms(r2):mmss(r2))+')':''}};tic();PUT=setInterval(tic,1000);
    const toca=()=>{beep([988,784,988,784,988,784]);setTimeout(()=>voz(a.vz),1600)};toca();PUI=setTimeout(toca,30000);
    if(a.vb)banner(T0,a.bn);TM=setTimeout(fecha,MS);return}
  ov.className=KP+'on'+(a.pre?' pre':a.rp?' rp':a.ur?' ur':'');
  ov.innerHTML=`<div class="tg">${a.tag||(a.pre?'⏳ PODE ATRASAR':'⚠ CAMPANHA ATRASADA')} — ${esc(a.linha.toUpperCase())}</div><div class="nm"${a.nmTxt?' style="font-size:15vmin"':''}>${esc(a.nmTxt||a.num)}</div><div class="cl">${esc(a.cli)}</div><div class="ch">${a.qtd!==''?`<div><b>${a.qtd}</b> peça(s)</div>`:''}${a.mod?`<div>${esc(a.mod)}</div>`:''}${a.chip2?`<div>${esc(a.chip2)}</div>`:`<div>previsto ${esc(a.prev)}</div>`}${a.chip3?`<div>${esc(a.chip3)}</div>`:''}</div><div class="rd">${esc(a.rd)}</div><div class="ft">${esc(a.ft)}</div><div class="br"></div>`;
  const ms=a.ur?26000:a.rp?16000:a.pre?20000:30000;ov.querySelector('.br').animate([{transform:'scaleX(1)'},{transform:'scaleX(0)'}],{duration:ms,easing:'linear'});
  beep(a.ur?[784,988,784,988,1175]:a.rp?[660,880]:a.pre?[587,740,587]:[880,659,880,659,880]);
  TM=setTimeout(fecha,ms)}
ov.addEventListener('click',fecha);
const dur=sec=>{const m=Math.round(Math.abs(sec)/60),h=Math.floor(m/60);return h?h+'h'+pad(m%60):m+' min'};
function monta(l,cur,s,pre,demo){
  const m=String(cur.modelo||'').split(' - ');
  return {pre,linha:STN[l]||l,num:n4(cur.pedido),cli:cur.cliente||'',qtd:cur.qtd,mod:(m[0]||'')+(m[1]?' · '+m[1]:''),prev:dmh((cur.previsao||'').slice(0,16)),
    rd:pre?('termina em cerca de '+dur(s)+' (tempo útil)'):('atrasada há '+dur(s)),
    ft:pre?'Vale uma volta na linha para conferir se vai atrasar e já decidir o que fazer.':'Confira com a linha o que aconteceu e corrija. Clique na tela para fechar.'}}
function avisa(l,cur,s,pre){FILA.push(monta(l,cur,s,pre));prox()}
/* reprogramações feitas pelo gestor no Monitor Geral: avisa todas as telas (menos quem fez, via visto()) */
const VISTOS=new Set();let rpInit=false;
const dmhx=s=>s?s.slice(8,10)+'/'+s.slice(5,7)+' '+s.slice(11,16):'—';
async function pollRp(){try{const j=await (await fetch('/api/reprogramacoes',{cache:'no-store'})).json(),L=j.itens||[];
  if(!rpInit){L.forEach(x=>VISTOS.add(x.id));rpInit=true;return}
  L.filter(x=>!VISTOS.has(x.id)&&!x.desfeito).forEach(x=>{VISTOS.add(x.id);
    FILA.push({rp:true,tag:'🔁 CAMPANHA REPROGRAMADA',linha:x.linha||'',num:n4(x.pedido),cli:x.cliente||'',qtd:'',mod:'',prev:'',chip2:'antes '+dmhx(x.antes)+' → novo término '+dmhx(x.novo),
      rd:x.min?('+'+x.min+' min de prazo'):'novo término '+dmhx(x.novo),ft:(x.motivo?'Motivo: '+x.motivo+'. ':'')+(x.empurradas?x.empurradas+' campanha(s) seguinte(s) empurrada(s). ':'')+'Clique na tela para fechar.'})});prox()}catch(e){}}
if(!SO_URG){setInterval(pollRp,15000);setTimeout(pollRp,1500)}
/* encaixe urgente programado pelo gestor: avisa as telas (monitor da linha só avisa a própria linha) */
const VURG=new Set();let urInit=false;
async function pollUr(){try{const j=await (await fetch('/api/urgencias',{cache:'no-store'})).json(),L=j.itens||[];
  if(!urInit){L.forEach(x=>VURG.add(x.id));urInit=true;return}
  L.filter(x=>!VURG.has(x.id)&&!x.desfeito).forEach(x=>{VURG.add(x.id);const ps=x.partes||[];if(SO_URG&&!ps.some(p=>p.linha===MINHA_LINHA))return;
    const meus=SO_URG?ps.filter(p=>p.linha===MINHA_LINHA):ps,qtd=meus.reduce((a,p)=>a+(+p.qtd||0),0);
    const num=x.pedido?n4(x.pedido):'',cli=x.cliente||'',mod=x.modelo||'';
    if(SO_URG){const pt=meus[0]||{},ag=(pt.modo||x.modo)!=='depois',ln=MINHA_LINHA;
      FILA.push({pu:true,linha:ln,num,cli,qtd,mod,fim:pt.pronto||'',vb:'COMEÇAR',fb:'TERMINAR',vz:/3/.test(ln)?'linha3':/2/.test(ln)?'linha2':'linha1',ex:qtd+' PEÇAS: VÁ À LOGÍSTICA BUSCAR'+(mod?' ('+mod.toUpperCase()+')':''),
        rd:ag?'⛔ PARE A ATUAL E COMECE ESTA':'✅ TERMINE A ATUAL E COMECE ESTA',
        bn:'PRIORIDADE'+(num?' '+num:'')+' — '+ln+(ag?': pare a atual':': termine a atual')});return}
    if(LOGI){const fim=meus.map(p=>p.sepAte||p.inicio||'').filter(Boolean).sort().pop()||'';
      FILA.push({pu:true,linha:'Logística',num,cli,qtd,mod,fim,vb:'COMEÇAR',fb:'SEPARAR',vz:'logistica',ex:meus.map(p=>p.linha.toUpperCase()+(meus.length>1?' ('+p.qtd+' pç)':'')).join(' + ')+' VAI BUSCAR AS PEÇAS',
        rd:'SEPARAR '+qtd+' PEÇAS'+(mod?' — '+mod.toUpperCase():'')+(meus.length>1?' ('+meus.map(p=>p.qtd+' p/ '+p.linha).join(' + ')+')':''),
        bn:'PRIORIDADE'+(num?' '+num:'')+' — separar '+qtd+' pç'+(mod?' '+mod:'')});return}
    FILA.push({ur:true,tag:x.existente?'⚡ CAMPANHA PRIORIZADA':'⚡ PRIORIDADE URGENTE',linha:meus.map(p=>p.linha).join(' + '),nmTxt:(x.existente&&x.pedido?String(x.pedido).slice(0,4):qtd+' PEÇAS'),num:'',cli:(x.cliente||'')+(x.existente?' · '+qtd+' pç':''),qtd:'',mod:'',prev:'',
      chip2:'pronto '+meus.map(p=>dmhx(p.pronto)).join(' / '),chip3:'entregar até '+dmhx(x.prazo),
      rd:'ENTRA NA FRENTE DA FILA — comece '+meus.map(p=>dmhx(p.inicio).slice(6)).join(' / '),
      ft:(x.empurradas?x.empurradas+' campanha(s) seguinte(s) foram empurradas. ':'Nenhuma campanha foi empurrada. ')+(x.pedido?'Pedido '+x.pedido+'. ':'')+'Clique na tela para fechar.'})});prox()}catch(e){}}
setInterval(pollUr,15000);setTimeout(pollUr,1500);
/* recados do gestor (painel principal → aba Recado) e particularidades por cliente */
/* telas de TV: se o atrasos.js mudou no servidor, recarrega a página sozinha (quando não há aviso na tela) */
let ATR_V=null;
async function checaVersao(){try{const t=await (await fetch('/atrasos.js?v='+Date.now(),{cache:'no-store'})).text(),v=t.length+':'+t.slice(-80);
  if(ATR_V===null){ATR_V=v;return}
  if(v!==ATR_V&&!ov.classList.contains('on'))location.reload()}catch(e){}}
setInterval(checaVersao,60000);setTimeout(checaVersao,3000);
const DEST=SO_URG?MINHA_LINHA:LOGI?'Logística':LABM?'Laboratório':/^\/geral/.test(location.pathname)?'Geral':'';
const VZK={'Linha 1':'linha1','Linha 2':'linha2','Linha 3':'linha3','Logística':'logistica','Laboratório':'laboratorio'};
const VREC=new Set();let rcInit=false;
/* aviso da portaria no Monitor Geral: cartão amarelo pequeno no canto (sem tela cheia, sem som); some sozinho ou ao tocar */
function cantoPortaria(mot,para,de){let c=document.getElementById('atr-pt');if(!c){const st=document.createElement('style');
  st.textContent='#atr-pt{position:absolute;left:22px;top:16px;width:520px;z-index:2147483000;display:flex;flex-direction:column;gap:10px;box-sizing:border-box}#atr-pt.fx{position:fixed;left:14px;top:14px;width:min(460px,92vw)}#atr-pt .pc{background:#ffd60a;color:#1a1300;border:3px solid #7a5c00;border-radius:14px;padding:12px 18px;box-shadow:0 6px 24px #000a;cursor:pointer;animation:atrPcP 1.2s ease-in-out 6;box-sizing:border-box;width:100%}#atr-pt .pc b{display:block;font-size:22px;letter-spacing:1px}#atr-pt .pc .m{font-size:30px;font-weight:900;line-height:1.15;margin-top:2px}#atr-pt .pc .p{font-size:18px;font-weight:700;margin-top:4px;opacity:.8}@keyframes atrPcP{50%{background:#fff3a0}}';
  document.head.append(st);c=document.createElement('div');c.id='atr-pt';const ap=document.getElementById('app');if(ap)ap.append(c);else{c.className='fx';document.body.append(c)}}
  const e=document.createElement('div');e.className='pc';e.innerHTML='<b>🚪 '+esc(String(de||'Portaria').toUpperCase())+'</b><div class="m">'+esc(mot)+'</div>'+(para?'<div class="p">Aviso para: '+esc(para)+'</div>':'');
  e.onclick=()=>e.remove();c.append(e);setTimeout(()=>e.remove(),40000);
  try{toque();setTimeout(()=>voz('supervisao'),1900)}catch(_){}}  /* só "Atenção, supervisão", sem ler o recado */
async function pollRec(){try{const L=(await (await fetch('/api/recados',{cache:'no-store'})).json()).itens||[];
  if(!rcInit){L.forEach(x=>VREC.add(x.id));rcInit=true;return}
  L.filter(x=>!VREC.has(x.id)).forEach(x=>{VREC.add(x.id);if(x.destino!=='Todos'&&x.destino!==DEST)return;
    if(x.origem==='portaria'){ /* aviso da portaria: letreiro "ATENÇÃO / PORTARIA / motivo"; na supervisão (Geral) só pisca, sem som nem voz */
      const mot=x.motivo||String(x.texto||'').replace(/^🚪\s*PORTARIA:\s*/i,''),det=x.detalhe||'',tx=x.motivo?(mot+(det?' — '+det:'')):mot;
      if(DEST==='Geral'){cantoPortaria(tx,x.para||'',x.de_setor);return}
      FILA.push({rc:true,por:true,mudo:false,linha:DEST||'Painel',cab:'ATENÇÃO — '+String(DEST).toUpperCase(),sub:'',texto:tx,rod:'',de:x.de_setor||'',vz:VZK[DEST]||'',audio:''});return}
    FILA.push({rc:true,linha:DEST||'Painel',texto:x.texto,rod:'',vz:VZK[DEST]||'',audio:x.audio||''})});prox()}catch(e){}}
if(DEST){setInterval(pollRec,10000);setTimeout(pollRec,1200)}
const nrm=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
/* quando uma campanha COMEÇA na linha (vira a atual), avisa as particularidades: regras por cliente/observação + FTP lido da observação */
async function pollPart(){if(!SO_URG)return;try{
  const cfg=await (await fetch('/api/recadoscfg',{cache:'no-store'})).json(),R=(cfg.particularidades||[]).filter(r=>r.cliente&&r.texto);
  const pj=await (await fetch('/api/pedidos',{cache:'no-store'})).json(),mine=(pj.pedidos||[]).filter(p=>!p.finalizado&&p.linha===MINHA_LINHA).sort(comp),cur=mine[0];
  if(!cur)return;
  const KEY='atrIni_'+MINHA_LINHA,vistas=lsG(KEY,null);
  if(vistas===null){lsS(KEY,[cur.pedido]);return} // primeira vez: o que já está rodando não avisa
  if(vistas.includes(cur.pedido))return;
  lsS(KEY,[...vistas,cur.pedido].slice(-80));
  const alvo=nrm((cur.cliente||'')+' '+(cur.obs||'')+' '+(cur.descricao||'')),msgs=[];
  R.forEach(r=>{if(alvo.includes(nrm(r.cliente)))msgs.push(r.texto)});
  const m=/\b(f[tp]p)[^0-9\n]{0,20}(\d+)\s*(?:min|m\b)/i.exec(cur.obs||'');
  if(msgs.some(x=>/\bf[tp]p\b/i.test(x))){/* a regra do cliente já traz o FPP */}
  else if(m)msgs.push('FPP de '+m[2]+' minutos: configure as peças no sistema para comunicar a cada '+m[2]+' minutos');
  else if(/\bf[tp]p\b/i.test(cur.obs||''))msgs.push('A observação desta campanha fala de FPP: confira o tempo de comunicação das peças');
  try{const eu=(await (await fetch('/api/estoque-saldo',{cache:'no-store'})).json()).usos||[],u=eu.find(x=>x.key===cur.key);if(u)msgs.unshift('USAR '+u.qtd+' PEÇAS JÁ PRÉ-MONTADAS DO ESTOQUE'+(u.equip?' ('+u.equip+')':'')+' — pegue com a logística')}catch(e){}
  if(!msgs.length)return;
  FILA.push({rc:true,part:true,linha:MINHA_LINHA,texto:msgs.join('  •  '),cab:'⚠ ATENÇÃO — '+MINHA_LINHA.toUpperCase(),sub:'Campanha '+n4(cur.pedido)+' · '+(cur.cliente||'')+' · '+cur.qtd+' pç',rod:'',vz:VZK[MINHA_LINHA]||''});prox()}catch(e){}}
if(SO_URG){setInterval(pollPart,20000);setTimeout(pollPart,2500)}
/* protocolo de devolução priorizado pelo gestor: avisa só o monitor do laboratório */
const VLP=new Set();let lpInit=false;
async function pollLp(){try{const L=(await (await fetch('/api/labprioridades',{cache:'no-store'})).json()).itens||[];
  if(!lpInit){L.forEach(x=>VLP.add(x.id));lpInit=true;return}
  L.filter(x=>!VLP.has(x.id)&&!x.cancelada).forEach(x=>{VLP.add(x.id);
    FILA.push({pu:true,linha:'Laboratório',num:'Protocolo '+x.protocolo,cli:x.cliente||'',qtd:x.total||'?',mod:x.modelos||'',fim:'',vb:'',fb:'',vz:'laboratorio',
      rd:'TRATAR ESTE PROTOCOLO AGORA',bn:'PRIORIDADE — protocolo '+x.protocolo+' — '+(x.cliente||'')})});prox()}catch(e){}}
if(LABM){setInterval(pollLp,15000);setTimeout(pollLp,1500)}
/* saídas da expedição (baixas): animação do veículo em todas as telas */
const VBX=new Set();let bxInit=false;
async function pollBx(){try{const j=await (await fetch('/api/despachos',{cache:'no-store'})).json(),L=j.despachadas||[];
  if(!bxInit){L.forEach(x=>VBX.add(x.id));bxInit=true;return}
  const lim=Date.now()-15*60000;
  L.filter(x=>!VBX.has(x.id)).forEach(x=>{VBX.add(x.id);const t=Date.parse((x.ts||'')+':00');if(t&&t<lim)return;
    FILA.push({sx:true,estoque:x.destino==='estoque',via:x.via,hora:(x.ts||'').slice(11,16),num:n4(x.pedido),cli:x.cliente||('Pedido '+n4(x.pedido)),qtd:x.qtd})});prox()}catch(e){}}
setInterval(pollBx,20000);setTimeout(pollBx,2500);

/* ---------- checagem ---------- */
async function carrega(){try{const r=await fetch('/api/pedidos',{cache:'no-store'});const j=await r.json();if(Array.isArray(j.pedidos)){P=j.pedidos.filter(p=>{const x=LN(p.linha);return x==='L1'||x==='L2'||x==='L3'});CAL=j.calc||{}}}catch(e){}}
function checa(){if(SO_URG)return;const ag=agoraSeg(),A=lsG(CHAVE,{}),h=Date.now();let mudou=false;
  ['L1','L2','L3'].forEach(l=>{const stn=STN[l],rows=P.filter(p=>LN(p.linha)===l).sort(comp),cur=rows[0];if(!cur)return;const fim=fimDe(l,cur);if(!fim)return;
    if(!SIM[l]&&!emExpediente(stn,ag))return;const s=restanteProd(stn,ag,fim);
    const base=(SIM[l]?'SIM|':'')+l+'|'+cur.key+'|'+fim,ida='A|'+base,idp='P|'+base;
    const novo=id=>SIM[l]?(SIM['_'+id]?false:(SIM['_'+id]=1)):!A[id];
    const marca=id=>{if(!SIM[l]){A[id]=h;mudou=true}};
    if(s<=-ATRASO_MIN*60){if(novo(ida)){marca(ida);avisa(l,{...cur,previsao:SIM[l]?fim:cur.previsao},s,false)}}
    else if(PRE&&s>0&&s<=PRE_MIN*60){if(novo(idp)){marca(idp);avisa(l,cur,s,true)}}});
  if(mudou){Object.keys(A).forEach(k=>{if(h-A[k]>3*864e5)delete A[k]});lsS(CHAVE,A)}}
if(!SO_URG){carrega();setInterval(carrega,20000);setInterval(checa,5000);setTimeout(checa,2500)}

addEventListener('keydown',ev=>{const k=ev.key;if(/^(INPUT|SELECT|TEXTAREA)$/.test((ev.target||{}).tagName)&&k!=='Escape')return;
  if(k==='Escape'){FILA.length=0;fecha();return}
  if(k==='v'||k==='V'){const L=['Correios','Motoboy','Transportadora','Entrega própria','Retirada pelo cliente','estoque'];window.__vi=((window.__vi||0)+1)%L.length;const w=L[window.__vi],hh=agoraSeg().slice(11,16);FILA.push({sx:true,estoque:w==='estoque',via:w,hora:hh,num:'4252',cli:'PRIMA FOODS S.A (TESTE)',qtd:50});prox();return}
  if((k==='u'||k==='U')&&LABM){FILA.push({pu:true,linha:'Laboratório',num:'Protocolo 754918',cli:'MINERVA (TESTE)',qtd:82,mod:'77× 410G · 5× 4410G',fim:'',vb:'',fb:'',vz:'laboratorio',rd:'TRATAR ESTE PROTOCOLO AGORA',bn:'PRIORIDADE — protocolo 754918 — MINERVA'});prox();return}
  if((k==='u'||k==='U')&&(SO_URG||LOGI)){window.__pm=!window.__pm;const ag=window.__pm,ln=MINHA_LINHA||'Linha 1',fim=addDay(agoraSeg().slice(0,10),0)+'T'+agoraSeg().slice(11,13)+':'+pad((+agoraSeg().slice(14,16)+30)%60);
    FILA.push(LOGI?{pu:true,linha:'Logística',num:'4319',cli:'Cliente Exemplo',qtd:20,mod:'Marrom Padrão',fim,vb:'COMEÇAR',fb:'SEPARAR',vz:'logistica',ex:'LINHA 1 VAI BUSCAR AS PEÇAS',rd:'SEPARAR 20 PEÇAS — MARROM PADRÃO',bn:'PRIORIDADE 4319 — separar 20 pç Marrom Padrão'}
      :{pu:true,linha:ln,num:'4319',cli:'Cliente Exemplo',qtd:20,mod:'Marrom Padrão',fim,vb:'COMEÇAR',fb:'TERMINAR',vz:/3/.test(ln)?'linha3':/2/.test(ln)?'linha2':'linha1',ex:'20 PEÇAS: VÁ À LOGÍSTICA BUSCAR (MARROM PADRÃO)',rd:ag?'⛔ PARE A ATUAL E COMECE ESTA':'✅ TERMINE A ATUAL E COMECE ESTA',bn:'PRIORIDADE 4319 — '+ln+(ag?': pare a atual':': termine a atual')});prox();return}
  if(k==='u'||k==='U'){const lh=MINHA_LINHA||'Linha 1',ag=agoraSeg().slice(0,16);FILA.push({ur:true,tag:'⚡ PRIORIDADE URGENTE',linha:lh,nmTxt:'20 PEÇAS',num:'',cli:'Reposição Vivo (TESTE)',qtd:'',mod:'',prev:'',chip2:'pronto '+dmhx(addDay(ag.slice(0,10),1)+'T09:30'),chip3:'entregar até '+dmhx(addDay(ag.slice(0,10),1)+'T17:00'),rd:'ENTRA NA FRENTE DA FILA — comece 08:00',ft:'TESTE: 7 campanha(s) seguinte(s) foram empurradas. Clique na tela para fechar.'});prox();return}
  if(SO_URG)return;
  const demo=l=>{const cur=P.filter(p=>LN(p.linha)===l).sort(comp)[0];return cur};
  if(k==='x'||k==='X'){const c=demo('L1')||demo('L2')||demo('L3');if(c)avisa(LN(c.linha),c,-ATRASO_MIN*60-60,false)}
  if(k==='y'||k==='Y'){const c=demo('L1')||demo('L2')||demo('L3');if(c)avisa(LN(c.linha),c,PRE_MIN*60-120,true)}});
function simula(l,on){if(on)SIM[l]=true;else{delete SIM[l];Object.keys(SIM).forEach(k=>{if(k.startsWith('_A|SIM|'+l)||k.startsWith('_P|SIM|'+l))delete SIM[k]})};checa()}
window.AtrasoAlerta={simula,checa,visto:id=>VISTOS.add(id),vistoBx:id=>VBX.add(id),ATRASO_MIN,PRE_MIN};
})();
