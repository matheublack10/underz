/* Fotografa e testa o jogo num Chrome headless próprio (não mexe no navegador de ninguém).
 * uso: node tools/shot.js <url|caminho> <saida.png> [--w 1440] [--h 810] [--mobile] [--js "código async"] [--wait 600] [--full]
 *  - caminho relativo é servido em http://localhost:5177/
 *  - --js pode repetir; roda em ordem, cada um seguido de uma foto (saida-1.png, saida-2.png...). O valor retornado é impresso.
 *  - imprime erros de console/exceções no fim.
 */
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const a = process.argv.slice(2), pos = [], js = []; const o = { w: 1440, h: 810, wait: 700 };
for (let i = 0; i < a.length; i++) {
  if (a[i] === '--js') js.push(a[++i]); else if (a[i] === '--jsfile') js.push(fs.readFileSync(a[++i], 'utf8'));
  else if (a[i] === '--mobile') { o.mobile = true; o.w = 390; o.h = 844; } else if (a[i] === '--full') o.full = true;
  else if (a[i].startsWith('--')) o[a[i].slice(2)] = +a[++i]; else pos.push(a[i]);
}
const url = /^(https?|file):/.test(pos[0]) ? pos[0] : 'http://localhost:5177/' + pos[0].replace(/^\//, '');
const out = path.resolve(pos[1] || 'shot.png');
const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((x) => fs.existsSync(x));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'uzshot-'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// no máximo 4 navegadores ao mesmo tempo na máquina
let vaga;
async function pegarVaga() {
  for (;;) for (let i = 0; i < 4; i++) {
    const d = path.join(os.tmpdir(), 'uzvaga-' + i);
    try { fs.mkdirSync(d); vaga = d; return; } catch (e) { try { if (Date.now() - fs.statSync(d).mtimeMs > 100000) fs.rmdirSync(d); } catch (x) { /* ok */ } }
    if (i === 3) await sleep(300);
  }
}
process.on('exit', () => { try { if (vaga) fs.rmdirSync(vaga); } catch (e) { /* ok */ } });
(async () => {
  await pegarVaga();
  const p = spawn(exe, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + dir, '--no-first-run', '--hide-scrollbars', '--mute-audio', '--force-device-scale-factor=1', `--window-size=${o.w},${o.h}`, 'about:blank'], { stdio: 'ignore' });
  const errs = [];
  // encerra o Chrome (e os processos filhos dele) e só então apaga o perfil temporário
  const limpar = async () => {
    if (process.platform === 'win32') require('child_process').spawnSync('taskkill', ['/pid', String(p.pid), '/t', '/f'], { stdio: 'ignore' }); else p.kill();
    for (let i = 0; i < 12; i++) { await sleep(300); try { fs.rmSync(dir, { recursive: true, force: true }); return; } catch (e) { /* ainda em uso */ } }
    console.error('perfil temporário não apagado: ' + dir);
  };
  const guard = setTimeout(async () => { console.error('TEMPO ESGOTADO'); await limpar(); process.exit(2); }, (o.max || 90) * 1000);
  try {
    let port; for (let i = 0; i < 100 && !port; i++) { await sleep(100); try { port = fs.readFileSync(path.join(dir, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch (e) { /* espera */ } }
    const t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === 'page');
    const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
    let id = 0; const cb = {};
    ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && cb[d.id]) cb[d.id](d);
      if (d.method === 'Runtime.exceptionThrown') errs.push('EXC ' + ((d.params.exceptionDetails.exception || {}).description || d.params.exceptionDetails.text));
      if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errs.push('ERR ' + d.params.args.map((x) => x.description || x.value).join(' '));
      if (d.method === 'Network.responseReceived' && d.params.response.status >= 400 && !/favicon/.test(d.params.response.url)) errs.push('HTTP ' + d.params.response.status + ' ' + d.params.response.url); };
    const send = (method, params = {}) => new Promise((r) => { const n = ++id; cb[n] = r; ws.send(JSON.stringify({ id: n, method, params })); });
    await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: o.w, height: o.h, deviceScaleFactor: o.mobile ? 2 : 1, mobile: !!o.mobile });
    if (o.mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true });
    await send('Page.navigate', { url });
    for (let i = 0; i < 60; i++) { await sleep(150); const r = await send('Runtime.evaluate', { expression: "document.readyState==='complete' && !!document.body && document.body.children.length>0" }); if (r.result.result.value) break; }
    await sleep(o.wait + 500);
    const shot = async (f) => { const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!o.full }); fs.writeFileSync(f, Buffer.from(r.result.data, 'base64')); console.log('foto', f); };
    if (!js.length) await shot(out);
    for (let i = 0; i < js.length; i++) {
      const r = await send('Runtime.evaluate', { expression: `(async()=>{${js[i]}\n})()`, awaitPromise: true, returnByValue: true, userGesture: true });
      if (r.result.exceptionDetails) errs.push('JS#' + (i + 1) + ' ' + (r.result.exceptionDetails.exception || {}).description);
      else if (r.result.result.value !== undefined) console.log('valor#' + (i + 1), typeof r.result.result.value === 'string' ? r.result.result.value.slice(0, 20000) : JSON.stringify(r.result.result.value));
      await sleep(o.wait); await shot(js.length > 1 ? out.replace(/\.png$/, `-${i + 1}.png`) : out);
    }
  } catch (e) { console.error(e); }
  console.log(errs.length ? 'ERROS:\n' + [...new Set(errs)].join('\n') : 'sem erros de console');
  clearTimeout(guard); await limpar(); process.exit(0);
})();
