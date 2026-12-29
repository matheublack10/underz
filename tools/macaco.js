/* Testador automático: roda DENTRO da página (tools/shot.js --jsfile). Clica em tudo ao acaso e aponta texto quebrado,
 * largura estourada e telas sem saída. window.SEM = semente, window.SEG = segundos. */
let s = window.SEM || 1; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const zz = (ms) => new Promise((r) => setTimeout(r, ms)), achados = {}, cont = {}; let n = 0, preso = 0, ult = '';
const nota = (t) => { achados[t] = (achados[t] || 0) + 1; };
window.addEventListener('error', (e) => nota('EXC ' + e.message + ' depois de: ' + ult));
const oe = console.error; console.error = (...a) => { nota('ERR ' + a.map((x) => (x && x.stack) || x).join(' ').slice(0, 300) + ' depois de: ' + ult); oe(...a); };
const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth && !e.closest('[inert], .saindo') && getComputedStyle(e).visibility !== 'hidden'; };
const topo = () => { const u = (q) => [...document.querySelectorAll(q)].filter((e) => !e.classList.contains('saindo')).pop(); return u('.modal-bg') || u('.mg') || (UZ.Phone.aberto && rnd() < 0.8 ? document.querySelector('.hud-fone') : null) || u('.overlay') || document.querySelector('#app'); };
const nome = (t) => (t.className || t.id || '').toString().split(' ').slice(0, 3).join('.');
const fim = Date.now() + (window.SEG || 45) * 1000;
while (Date.now() < fim) {
  const t = topo(); if (!t) { nota('sem raiz: ' + ult); break; }
  const rol = [...t.querySelectorAll('.pbody, .abody, .modal')].pop() || t; if (rnd() < 0.5) rol.scrollTop = rnd() * rol.scrollHeight;
  await zz(20);
  const b = [...t.querySelectorAll('button, [role=button], .modal-bg, select, input')].filter((e) => vis(e) && !/voltar ao menu|menu inicial|copiar|exportar|sair e salvar/i.test(e.textContent + (e.getAttribute('aria-label') || '')));
  if (!b.length) { if (++preso > 80) { nota('PRESO em ' + nome(t) + ' depois de: ' + ult); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); preso = 0; } await zz(60); continue; }
  preso = 0;
  const e = b[Math.floor(rnd() * b.length)]; ult = nome(t) + ' > ' + (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 50); n++; cont[nome(t)] = (cont[nome(t)] || 0) + 1;
  if (e.tagName === 'INPUT' && /text|search|number/.test(e.type)) { e.value = e.type === 'number' ? '50' : 'Teste'; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }
  else if (e.tagName === 'SELECT') { e.selectedIndex = Math.floor(rnd() * e.options.length); e.dispatchEvent(new Event('change', { bubbles: true })); }
  else { try { e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true })); e.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1, isPrimary: true })); } catch (x) { /* ok */ } e.click(); }
  await zz(90);
  const q = topo(); if (!q) continue; const tx = q.innerText || '';
  const m = tx.match(/.{0,40}(\bundefined\b|\bNaN\b|\[object|Erro ao desenhar|Erro:|\bnull\b).{0,40}/); if (m) nota('TEXTO "' + m[0].replace(/\n/g, ' ') + '" depois de: ' + ult);
  if (rnd() < 0.3) { await zz(450); [...document.querySelectorAll('.pbody, .abody, .modal')].filter(vis).forEach((x) => { if (x.scrollWidth > x.clientWidth + 3) { const lim = x.getBoundingClientRect().right; const c = [...x.querySelectorAll('*')].find((y) => y.getBoundingClientRect().right > lim + 3); nota('LARGURA ' + nome(x.closest('.overlay, .modal, .hud-fone') || x) + ' +' + (x.scrollWidth - x.clientWidth) + ' por ' + (c ? nome(c) : '?') + ' [' + (x.innerText || '').slice(0, 40).replace(/\n/g, ' ') + ']'); } }); }
}
return JSON.stringify({ cliques: n, dia: UZ.S().time.day, telas: cont, achados }, null, 1);
