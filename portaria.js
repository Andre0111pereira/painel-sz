/* Botão "Avisar setor" (portaria): o colaborador escolhe o setor, o motivo e, se quiser, escreve um detalhe.
   O aviso aparece com som na tela do setor escolhido e chega no celular do gestor. */
(function () {
  if (window.__portaria) return;
  window.__portaria = true;
  const SETORES = [
    ['Logística', '📦'],
    ['Supervisão', '🧭', 'Monitor Geral'],
    ['Linha 1', '1️⃣'],
    ['Linha 2', '2️⃣'],
    ['Linha 3', '3️⃣'],
    ['Laboratório', '🧪'],
    ['Expedição', '🚚']
  ];
  const MOTIVOS = [
    ['🏍', 'Motoboy aguardando'],
    ['🚛', 'Transportadora aguardando'],
    ['🧑‍🔧', 'Visita técnica'],
    ['📦', 'Cliente retirando'],
    ['🚪', 'Visitante na portaria'],
    ['📬', 'Chegou material']
  ];
  const css = document.createElement('style');
  css.textContent = `
  #pt-btn{position:fixed;right:18px;bottom:18px;z-index:2147483000;background:#f0b429;color:#1a1200;border:0;border-radius:16px;padding:14px 22px;font:800 22px/1.1 system-ui,Segoe UI,sans-serif;box-shadow:0 6px 24px #0008;cursor:pointer}
  #pt-btn:hover{filter:brightness(1.08)}
  #pt-ov{position:fixed;inset:0;z-index:2147483001;background:#000c;display:none;align-items:center;justify-content:center;font-family:system-ui,Segoe UI,sans-serif}
  #pt-ov.on{display:flex}
  #pt-box{background:#10151d;color:#e6edf3;border:2px solid #f0b429;border-radius:22px;padding:22px 26px;width:min(900px,94vw);max-height:94vh;overflow:auto;box-sizing:border-box}
  #pt-box h2{margin:0 0 4px;font-size:34px;color:#f0b429}
  #pt-box h3{margin:16px 0 8px;font-size:21px;color:#9fb0c3;font-weight:700}
  .pt-g{display:flex;flex-wrap:wrap;gap:10px}
  .pt-o{background:#1b2431;color:#e6edf3;border:2px solid #34445c;border-radius:14px;padding:14px 18px;font-size:23px;font-weight:700;cursor:pointer}
  .pt-o small{display:block;font-size:14px;font-weight:600;color:#9fb0c3}
  .pt-o.sel{background:#f0b429;color:#1a1200;border-color:#f0b429}
  .pt-o.sel small{color:#4a3600}
  #pt-det{width:100%;box-sizing:border-box;background:#0a0e14;color:#e6edf3;border:2px solid #34445c;border-radius:12px;padding:12px 14px;font-size:22px}
  .pt-ac{display:flex;gap:12px;align-items:center;margin-top:14px;flex-wrap:wrap;position:sticky;bottom:-22px;background:#10151d;padding:12px 0 6px;border-top:1px solid #243044}
  #pt-go{background:#2ea043;color:#fff;border:0;border-radius:14px;padding:16px 30px;font-size:26px;font-weight:800;cursor:pointer}
  #pt-go:disabled{background:#2b3442;color:#7d8896;cursor:not-allowed}
  #pt-x{background:transparent;color:#9fb0c3;border:2px solid #34445c;border-radius:14px;padding:14px 22px;font-size:22px;font-weight:700;cursor:pointer}
  #pt-msg{font-size:22px;font-weight:700}
  `;
  document.head.append(css);

  const btn = document.createElement('button');
  btn.id = 'pt-btn';
  btn.type = 'button';
  btn.textContent = '🛎 AVISAR SETOR';
  const ov = document.createElement('div');
  ov.id = 'pt-ov';
  document.body.append(btn, ov);

  let setores = new Set(), motivo = '';
  function desenha() {
    ov.innerHTML = '<div id="pt-box"><h2>🛎 Avisar setor</h2><div style="color:#9fb0c3;font-size:19px">O aviso toca e aparece na tela do setor escolhido.</div>' +
      '<h3>1. Para quem? <small style="font-weight:400">(pode marcar mais de um)</small></h3><div class="pt-g">' +
      SETORES.map(function (s) { return '<button type="button" class="pt-o' + (setores.has(s[0]) ? ' sel' : '') + '" data-s="' + s[0] + '">' + s[1] + ' ' + s[0] + (s[2] ? '<small>' + s[2] + '</small>' : '') + '</button>'; }).join('') +
      '</div><h3>2. O que aconteceu?</h3><div class="pt-g">' +
      MOTIVOS.map(function (m) { return '<button type="button" class="pt-o' + (motivo === m[1] ? ' sel' : '') + '" data-m="' + m[1] + '">' + m[0] + ' ' + m[1] + '</button>'; }).join('') +
      '</div><h3>3. Detalhe <small style="font-weight:400">(opcional)</small></h3><input id="pt-det" maxlength="120" placeholder="Ex.: motoboy da Overhaul, campanha 4310" autocomplete="off">' +
      '<div class="pt-ac"><button type="button" id="pt-go">📣 AVISAR</button><button type="button" id="pt-x">Cancelar</button><span id="pt-msg"></span></div></div>';
    atualiza();
  }
  function atualiza() {
    const go = document.getElementById('pt-go');
    if (go) go.disabled = !(setores.size && (motivo || (document.getElementById('pt-det').value || '').trim()));
  }
  function abre() { setores = new Set(); motivo = ''; desenha(); ov.classList.add('on'); }
  function fecha() { ov.classList.remove('on'); }
  btn.addEventListener('click', abre);
  window.abrePortaria = abre;
  ov.addEventListener('click', async function (e) {
    if (e.target === ov) { fecha(); return; }
    const s = e.target.closest('[data-s]'), m = e.target.closest('[data-m]');
    if (s) { const v = s.dataset.s; setores.has(v) ? setores.delete(v) : setores.add(v); const d = (document.getElementById('pt-det') || {}).value || ''; desenha(); document.getElementById('pt-det').value = d; return; }
    if (m) { const v = m.dataset.m; motivo = motivo === v ? '' : v; const d = (document.getElementById('pt-det') || {}).value || ''; desenha(); document.getElementById('pt-det').value = d; atualiza(); return; }
    if (e.target.id === 'pt-x') { fecha(); return; }
    if (e.target.id === 'pt-go') {
      const go = e.target, msg = document.getElementById('pt-msg'), det = document.getElementById('pt-det').value.trim();
      go.disabled = true; msg.style.color = '#9fb0c3'; msg.textContent = 'Enviando…';
      try {
        const r = await fetch('/api/portaria', { method: 'POST', body: JSON.stringify({ setores: Array.from(setores), motivo: motivo, texto: det, de: location.pathname + location.search }) });
        if (r.status === 429) { msg.style.color = '#ffb454'; msg.textContent = 'Espere 5 segundos e toque de novo.'; go.disabled = false; return; }
        if (!r.ok) throw new Error('erro ' + r.status);
        msg.style.color = '#56d364'; msg.textContent = '✔ Avisado: ' + Array.from(setores).join(', ');
        setTimeout(fecha, 2200);
      } catch (err) { msg.style.color = '#ff7b72'; msg.textContent = 'Não foi possível avisar. Tente de novo ou ligue.'; go.disabled = false; }
    }
  });
  ov.addEventListener('input', atualiza);
  addEventListener('keydown', function (e) { if (e.key === 'Escape') fecha(); });
  if (/[?&]abrir=1/.test(location.search)) abre();

  /* ===== Recebimento: Expedição e Gestor (painel principal) recebem o aviso escrito na tela + toque suave ===== */
  (function () {
    const q = new URLSearchParams(location.search), path = location.pathname.replace(/\/+$/, '');
    const SELF = path === '/expedicao' ? 'Expedição' : ((path === '' || path === '/index.html') && !q.get('monitor') && !q.get('comercial') ? 'Gestor' : '');
    if (btn && (q.get('monitor') || path === '/geral')) btn.style.opacity = '.55';
    if (!SELF) return;
    const K = 'avisoVistoV1_' + SELF; let AC = null, vistos, pronto = false;
    try { vistos = JSON.parse(localStorage.getItem(K) || '[]'); } catch (e) { vistos = []; }
    function toque() {
      try {
        AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
        const t = AC.currentTime + .05, vol = SELF === 'Gestor' ? .035 : .12;
        [[784, 0], [1047, .28]].forEach(function (n) { const o = AC.createOscillator(), g = AC.createGain(), a = t + n[1]; o.type = 'sine'; o.frequency.value = n[0]; g.gain.setValueAtTime(.0001, a); g.gain.exponentialRampToValueAtTime(vol, a + .08); g.gain.exponentialRampToValueAtTime(.0001, a + .6); o.connect(g); g.connect(AC.destination); o.start(a); o.stop(a + .65); });
      } catch (e) { }
    }
    function mostra(x) {
      const d = document.createElement('div');
      d.style.cssText = 'position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:2147483002;background:#10151d;color:#e6edf3;border:2px solid #f0b429;border-radius:16px;padding:14px 22px;font:700 24px/1.25 system-ui,Segoe UI,sans-serif;box-shadow:0 8px 30px #0009;max-width:90vw;cursor:pointer';
      d.innerHTML = '<div style="font-size:15px;color:#9fb0c3;font-weight:700">🛎 AVISO' + (x.de_setor && x.de_setor !== 'Portaria' ? ' de ' + String(x.de_setor).toUpperCase().replace(/</g, '') : '') + (x.para ? ' · para ' + String(x.para).replace(/</g, '') : '') + ' · ' + (x.ts || '').slice(11, 16) + '</div>' + String(x.texto || '').replace(/</g, '&lt;');
      d.onclick = function () { d.remove(); };
      document.body.append(d); setTimeout(function () { d.remove(); }, SELF === 'Gestor' ? 30000 : 20000); toque();
    }
    async function checa() {
      try {
        const r = await fetch('/api/recados', { cache: 'no-store' }); if (!r.ok) return;
        const itens = ((await r.json()).itens || []).filter(function (x) { return x.origem === 'portaria' && x.destino === SELF; });
        if (!pronto) { itens.forEach(function (x) { if (vistos.indexOf(x.id) < 0) vistos.push(x.id); }); pronto = true; }
        else itens.forEach(function (x) { if (vistos.indexOf(x.id) < 0) { vistos.push(x.id); mostra(x); } });
        vistos = vistos.slice(-100); try { localStorage.setItem(K, JSON.stringify(vistos)); } catch (e) { }
      } catch (e) { }
    }
    checa(); setInterval(checa, 6000);
    /* ===== Gestor: pop-up pequeno no centro (fica até clicar) — saiu da Expedição, pedido novo, campanha finalizada ===== */
    if (SELF === 'Gestor') {
      const e = function (s) { return String(s == null ? '' : s).replace(/</g, '&lt;'); };
      const TIT = { saiu: ['🚚 SAIU DA EXPEDIÇÃO', '#56d364', '#2ea043'], novo: ['🆕 PEDIDO NOVO', '#79c0ff', '#1f6feb'], fin: ['✅ CAMPANHA FINALIZADA', '#ffd866', '#d4a017'] };
      let PEND = [];
      function popG(novos) {
        PEND = PEND.concat(novos).slice(-10);
        const o = document.getElementById('gPop'); if (o) o.remove();
        const d = document.createElement('div'); d.id = 'gPop';
        const ult = PEND[PEND.length - 1], cor = TIT[ult.t][2];
        d.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2147483002;background:#10151d;color:#e6edf3;border:2px solid ' + cor + ';border-radius:14px;padding:12px 20px;font:700 21px/1.35 system-ui,Segoe UI,sans-serif;box-shadow:0 8px 28px #000a;max-width:min(480px,90vw);max-height:80vh;overflow:auto;cursor:pointer;text-align:left';
        const grupos = ['saiu', 'novo', 'fin'].filter(function (t) { return PEND.some(function (x) { return x.t === t; }); });
        d.innerHTML = grupos.map(function (t) {
          return '<div style="font-size:14px;color:' + TIT[t][1] + ';font-weight:800;margin-top:6px">' + TIT[t][0] + '</div>' + PEND.filter(function (x) { return x.t === t; }).map(function (x) { return '<div>' + x.txt + '</div>'; }).join('');
        }).join('') + '<div style="font-size:13px;color:#9fb0c3;font-weight:600;margin-top:6px">Toque para fechar</div>';
        d.onclick = function () { PEND = []; d.remove(); };
        document.body.append(d); toque();
      }
      function vistoSet(k) { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch (x) { return []; } }
      function salva(k, a) { try { localStorage.setItem(k, JSON.stringify(a.slice(-300))); } catch (x) { } }
      function mkWatch(k, buscar, intervalo) {
        let vistos = vistoSet(k), pronto = false;
        async function rod() {
          try {
            const L = await buscar(); if (!L) return;
            if (!pronto) { L.forEach(function (x) { if (vistos.indexOf(x.id) < 0) vistos.push(x.id); }); pronto = true; }
            else { const n = L.filter(function (x) { return vistos.indexOf(x.id) < 0; }); if (n.length) { n.forEach(function (x) { vistos.push(x.id); }); popG(n); } }
            salva(k, vistos);
          } catch (x) { }
        }
        rod(); setInterval(rod, intervalo);
      }
      mkWatch('gpSaiuV1', async function () {
        const r = await fetch('/api/despachos', { cache: 'no-store' }); if (!r.ok) return null;
        return ((await r.json()).despachadas || []).filter(function (b) { return b.id; }).map(function (b) { return { id: 's' + b.id, t: 'saiu', txt: e(String(b.pedido || '').slice(0, 4)) + ' · ' + e((b.cliente || '').slice(0, 28)) + ' · ' + (b.qtd || 0) + ' pç' + (b.via ? ' · ' + e(b.via) : '') + (b.destino === 'estoque' ? ' · 🏬 estoque' : '') }; });
      }, 20000);
      mkWatch('gpNovoV1', async function () {
        const h = new Date(), r = await fetch('/api/pedidos?mes=' + (h.getMonth() + 1) + '&ano=' + h.getFullYear(), { cache: 'no-store' }); if (!r.ok) return null;
        return ((await r.json()).pedidos || []).filter(function (x) { return x.pedido && !x.linha && !x.lancado; }).map(function (x) { return { id: 'n' + x.key, t: 'novo', txt: e(String(x.pedido).slice(0, 4)) + ' · ' + e((x.cliente || '').slice(0, 28)) + ' · ' + (x.qtd || 0) + ' pç' }; });
      }, 60000);
      mkWatch('gpFinV1', async function () {
        const r = await fetch('/api/finalizados', { cache: 'no-store' }); if (!r.ok) return null;
        return ((await r.json()) || []).filter(function (x) { return x.pedido && x.ts; }).map(function (x) { return { id: 'f' + x.pedido + '|' + x.ts + '|' + (x.linha || '') + '|' + (x.qtd || 0), t: 'fin', txt: e(String(x.pedido).slice(0, 4)) + ' · ' + e((x.cliente || '').slice(0, 24)) + ' · ' + (x.qtd || 0) + ' pç · ' + e(x.linha || '') }; });
      }, 30000);
    }
  })();
})();
