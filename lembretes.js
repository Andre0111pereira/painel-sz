/* Lembretes do gestor: anotar pedidos (Anderson, Wagner...) e ser lembrado até dar baixa em "Já realizado".
   Só aparece para o dono (quem pode editar o painel). No celular o servidor também manda aviso (ntfy) a cada 30 min até a baixa. */
(function () {
  if (window.__lembretes) return;
  const q = new URLSearchParams(location.search);
  if (q.get('monitor') || q.get('comercial') === '1') return; // TVs das linhas e painel comercial não mostram
  window.__lembretes = true;
  const GERAL = /^\/geral/.test(location.pathname);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const css = document.createElement('style');
  css.textContent = `
  #lb-btn{position:fixed;left:18px;bottom:18px;z-index:2147482000;background:#1d2a40;color:#fff;border:2px solid #f0b429;border-radius:16px;padding:12px 20px;font:800 22px/1.1 system-ui,Segoe UI,sans-serif;box-shadow:0 6px 24px #0008;cursor:pointer;display:none}
  #lb-btn.abs{position:absolute}
  #lb-btn .n{display:inline-block;background:#e5484d;color:#fff;border-radius:12px;padding:0 10px;margin-left:8px;font-size:20px}
  #lb-btn.pend{animation:lbP 1.4s ease-in-out infinite;background:#7a1f22;border-color:#ff7b72}
  @keyframes lbP{50%{box-shadow:0 0 0 10px #e5484d55}}
  #lb-ov{position:fixed;inset:0;z-index:2147483002;background:#000c;display:none;align-items:center;justify-content:center;font-family:system-ui,Segoe UI,sans-serif}
  #lb-ov.on{display:flex}
  #lb-box{background:#10151d;color:#e6edf3;border:2px solid #f0b429;border-radius:22px;padding:22px 26px;width:min(860px,94vw);max-height:92vh;overflow:auto;box-sizing:border-box}
  #lb-box h2{margin:0 0 6px;font-size:32px;color:#f0b429}
  #lb-box h3{margin:16px 0 8px;font-size:20px;color:#9fb0c3}
  .lb-it{display:flex;gap:12px;align-items:center;background:#1b2431;border:2px solid #34445c;border-radius:14px;padding:12px 14px;margin-bottom:8px}
  .lb-it.late{border-color:#ff7b72;background:#2a1a1c}
  .lb-it .t{flex:1;font-size:22px;font-weight:700;line-height:1.2}
  .lb-it .t small{display:block;font-size:15px;color:#9fb0c3;font-weight:600;margin-top:2px}
  .lb-ok{background:#2ea043;color:#fff;border:0;border-radius:12px;padding:12px 16px;font-size:20px;font-weight:800;cursor:pointer;white-space:nowrap}
  .lb-g{display:flex;flex-wrap:wrap;gap:8px}
  .lb-o{background:#1b2431;color:#e6edf3;border:2px solid #34445c;border-radius:12px;padding:10px 16px;font-size:20px;font-weight:700;cursor:pointer}
  .lb-o.sel{background:#f0b429;color:#1a1200;border-color:#f0b429}
  #lb-txt,#lb-prz{width:100%;box-sizing:border-box;background:#0a0e14;color:#e6edf3;border:2px solid #34445c;border-radius:12px;padding:12px 14px;font-size:21px}
  .lb-ac{display:flex;gap:12px;align-items:center;margin-top:14px;flex-wrap:wrap}
  #lb-add{background:#f0b429;color:#1a1200;border:0;border-radius:14px;padding:14px 26px;font-size:24px;font-weight:800;cursor:pointer}
  #lb-add:disabled{background:#2b3442;color:#7d8896}
  #lb-x{background:transparent;color:#9fb0c3;border:2px solid #34445c;border-radius:14px;padding:12px 20px;font-size:20px;font-weight:700;cursor:pointer}
  .lb-vz{color:#9fb0c3;font-size:18px;padding:8px 0}
  #lb-toast{position:fixed;left:18px;bottom:84px;z-index:2147482001;max-width:min(520px,92vw);background:#ffd60a;color:#1a1300;border:3px solid #7a5c00;border-radius:16px;padding:14px 18px;box-shadow:0 8px 28px #000a;font:700 22px/1.2 system-ui,Segoe UI,sans-serif;display:none}
  #lb-toast.abs{position:absolute}
  #lb-toast b{display:block;font-size:19px;letter-spacing:1px;margin-bottom:4px}
  #lb-toast button{margin-top:10px;margin-right:8px;font:800 18px system-ui;border-radius:10px;border:2px solid #1a1300;background:#1a1300;color:#ffd60a;padding:8px 14px;cursor:pointer}
  `;
  document.head.append(css);

  const btn = document.createElement('button');
  btn.id = 'lb-btn'; btn.type = 'button';
  const ov = document.createElement('div'); ov.id = 'lb-ov';
  const toast = document.createElement('div'); toast.id = 'lb-toast';
  const app = GERAL ? document.getElementById('app') : null;
  if (app) { btn.classList.add('abs'); toast.classList.add('abs'); btn.style.left = '22px'; btn.style.bottom = '16px'; toast.style.left = '22px'; toast.style.bottom = '82px'; app.append(btn, toast); }
  else document.body.append(btn, toast);
  document.body.append(ov);

  let D = { dono: false, itens: [] }, quem = '', toastTs = 0, ultToast = 0;
  const abertos = () => D.itens.filter(i => !i.feito);
  const dur = iso => { const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000)); return m < 60 ? m + ' min' : m < 1440 ? Math.floor(m / 60) + ' h' : Math.floor(m / 1440) + ' dia(s)'; };
  const fp = iso => iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + ' ' + iso.slice(11, 16) : '';
  const atrasado = i => i.prazo && Date.parse(i.prazo) < Date.now();

  async function carrega() {
    try { D = await (await fetch('/api/lembretes', { cache: 'no-store' })).json(); } catch (e) { return; }
    if (!D.dono) { btn.style.display = 'none'; return; }
    const n = abertos().length;
    btn.style.display = 'block';
    btn.className = (app ? 'abs ' : '') + (n ? 'pend' : '');
    btn.innerHTML = '🔔 LEMBRETES' + (n ? '<span class="n">' + n + '</span>' : '');
    if (ov.classList.contains('on')) desenha();
    lembraNaTela();
  }
  function lembraNaTela() {
    const ab = abertos();
    if (!ab.length) { toast.style.display = 'none'; return; }
    if (Date.now() - ultToast < 90 * 60000 && toast.style.display !== 'block') return;
    if (Date.now() - ultToast >= 90 * 60000) {
      ultToast = Date.now();
      // no Monitor Geral (TV da fábrica) o aviso não mostra o texto, só a quantidade
      toast.innerHTML = '<b>🔔 LEMBRETE</b>' + (GERAL ? 'Você tem ' + ab.length + ' lembrete(s) pendente(s).' : esc(ab[0].quem ? ab[0].quem + ': ' : '') + esc(ab[0].texto) + (ab.length > 1 ? '<br><small>+ ' + (ab.length - 1) + ' pendente(s)</small>' : '')) + '<br><button data-a="ver">Abrir</button><button data-a="dep">Depois</button>';
      toast.style.display = 'block';
    }
  }
  toast.addEventListener('click', e => {
    const a = e.target.dataset.a;
    if (a === 'ver') { toast.style.display = 'none'; abre(); }
    if (a === 'dep') toast.style.display = 'none';
  });

  function desenha() {
    const ab = abertos(), fe = D.itens.filter(i => i.feito).slice(-6).reverse();
    const sel = (v) => quem === v ? ' sel' : '';
    ov.innerHTML = '<div id="lb-box"><h2>🔔 Lembretes</h2><div style="color:#9fb0c3;font-size:18px">Fica te lembrando (tela e celular) até você marcar como realizado.</div>' +
      '<h3>Pendentes (' + ab.length + ')</h3>' +
      (ab.length ? ab.map(i => '<div class="lb-it' + (atrasado(i) ? ' late' : '') + '"><div class="t">' + esc(i.texto) + '<small>' + (i.quem ? esc(i.quem) + ' pediu · ' : '') + 'anotado há ' + dur(i.criado) + (i.prazo ? ' · prazo ' + fp(i.prazo) + (atrasado(i) ? ' (ATRASADO)' : '') : '') + '</small></div><button class="lb-ok" data-ok="' + i.id + '">✔ Já realizado</button></div>').join('') : '<div class="lb-vz">Nenhum pendente. 🎉</div>') +
      '<h3>Novo lembrete</h3><div class="lb-g"><span style="align-self:center;color:#9fb0c3;font-size:18px">Quem pediu:</span>' +
      ['Anderson', 'Wagner', 'Outro'].map(v => '<button type="button" class="lb-o' + sel(v) + '" data-q="' + v + '">' + v + '</button>').join('') + '</div>' +
      '<div style="margin-top:10px"><input id="lb-txt" maxlength="200" placeholder="O que precisa fazer? Ex.: retirar material em SP" autocomplete="off"></div>' +
      '<div style="margin-top:10px;color:#9fb0c3;font-size:17px">Prazo (opcional): <input id="lb-prz" type="datetime-local" style="width:auto"></div>' +
      '<div class="lb-ac"><button type="button" id="lb-add" disabled>＋ Anotar</button><button type="button" id="lb-x">Fechar</button><span id="lb-msg" style="font-size:19px;font-weight:700"></span></div>' +
      (fe.length ? '<h3>Já realizados (últimos)</h3>' + fe.map(i => '<div class="lb-vz">✔ ' + esc(i.texto) + ' <button class="lb-o" style="padding:4px 10px;font-size:15px" data-re="' + i.id + '">reabrir</button></div>').join('') : '') + '</div>';
    muda();
  }
  function muda() { const a = document.getElementById('lb-add'), t = document.getElementById('lb-txt'); if (a && t) a.disabled = !t.value.trim(); }
  function abre() { desenha(); ov.classList.add('on'); }
  btn.addEventListener('click', abre);
  async function envia(corpo) {
    const r = await fetch('/api/lembrete', { method: 'POST', body: JSON.stringify(corpo) });
    if (!r.ok) throw new Error(r.status);
    await carrega();
  }
  ov.addEventListener('click', async e => {
    if (e.target === ov || e.target.id === 'lb-x') { ov.classList.remove('on'); return; }
    const qq = e.target.closest('[data-q]');
    if (qq) { const t = (document.getElementById('lb-txt') || {}).value || '', p = (document.getElementById('lb-prz') || {}).value || ''; quem = quem === qq.dataset.q ? '' : qq.dataset.q; desenha(); document.getElementById('lb-txt').value = t; document.getElementById('lb-prz').value = p; muda(); return; }
    const ok = e.target.closest('[data-ok]'), re = e.target.closest('[data-re]');
    try {
      if (ok) { await envia({ acao: 'feito', id: ok.dataset.ok }); return; }
      if (re) { await envia({ acao: 'reabrir', id: re.dataset.re }); return; }
      if (e.target.id === 'lb-add') {
        const t = document.getElementById('lb-txt').value.trim(), p = document.getElementById('lb-prz').value, m = document.getElementById('lb-msg');
        if (!t) return;
        e.target.disabled = true;
        await envia({ acao: 'criar', texto: t, quem: quem, prazo: p });
        quem = ''; desenha(); document.getElementById('lb-msg').style.color = '#56d364'; document.getElementById('lb-msg').textContent = '✔ Anotado! Vou te lembrar até dar baixa.';
      }
    } catch (err) { const m = document.getElementById('lb-msg'); if (m) { m.style.color = '#ff7b72'; m.textContent = 'Não foi possível salvar. Entre como dono do painel.'; } }
  });
  ov.addEventListener('input', muda);
  addEventListener('keydown', e => { if (e.key === 'Escape') ov.classList.remove('on'); });
  carrega(); setInterval(carrega, 60000);
  window.abreLembretes = abre;
})();
