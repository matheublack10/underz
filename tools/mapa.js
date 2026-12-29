/* UNDERZ — gera js/data/mapa.js com o formato real do município de São Paulo.
 * Fonte: GeoSampa (Prefeitura de São Paulo), camadas distrito_municipal, represa_nivel_maximo e massa_d_agua, em EPSG:31983.
 * uso: node tools/mapa.js <pasta com dist.json, rep.json e massa.json>
 * As cinco zonas são a soma oficial dos distritos (nm_regiao_05). O contorno da cidade é o real;
 * só o miolo é ampliado (lente em volta do Centro) para os lugares não ficarem uns sobre os outros.
 */
const fs = require('fs'), path = require('path');
const dir = process.argv[2], le = (f) => JSON.parse(fs.readFileSync(path.join(dir, f + '.json'), 'utf8')).features;
const E0 = 313386, N1 = 7416134, LARG = 47233, ALT = 72397, M = 20, ESC = (1000 - 2 * M) / LARG, A = Math.round(ALT * ESC + 2 * M);

// graus -> UTM 23S
function utm(lon, lat) {
  const a = 6378137, f = 1 / 298.257222101, e2 = f * (2 - f), ep = e2 / (1 - e2), r = Math.PI / 180, p = lat * r, l = (lon + 45) * r;
  const N = a / Math.sqrt(1 - e2 * Math.sin(p) ** 2), T = Math.tan(p) ** 2, C = ep * Math.cos(p) ** 2, X = Math.cos(p) * l;
  const m = a * ((1 - e2 / 4 - 3 * e2 * e2 / 64) * p - (3 * e2 / 8 + 3 * e2 * e2 / 32) * Math.sin(2 * p) + (15 * e2 * e2 / 256) * Math.sin(4 * p));
  return [500000 + .9996 * N * (X + (1 - T + C) * X ** 3 / 6), 1e7 + .9996 * (m + N * Math.tan(p) * (X * X / 2 + (5 - T + 9 * C + 4 * C * C) * X ** 4 / 24))];
}
const CEN = utm(-46.6395, -23.5475), R = 11000, FORCA = 1.2;
function tela([e, n]) { // metros -> unidades do mapa, com a lente do Centro
  const dx = e - CEN[0], dy = n - CEN[1], t = Math.min(1, Math.hypot(dx, dy) / R), q = 1 + FORCA * (1 - t) ** 2;
  return [M + (CEN[0] + dx * q - E0) * ESC, M + (N1 - CEN[1] - dy * q) * ESC];
}
const geo = (lon, lat) => tela(utm(lon, lat));

// ---- grade ----
const CEL = 60, W = Math.ceil(LARG / CEL) + 4, H = Math.ceil(ALT / CEL) + 4, X0 = E0 - 2 * CEL, Y0 = N1 + 2 * CEL;
function pinta(g, geom, v) {
  (geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates).forEach((aneis) => {
    let a = 1e12, b = -1e12; aneis[0].forEach((p) => { a = Math.min(a, p[1]); b = Math.max(b, p[1]); });
    for (let j = Math.max(0, Math.floor((Y0 - b) / CEL)); j <= Math.min(H - 1, Math.ceil((Y0 - a) / CEL)); j++) {
      const y = Y0 - (j + .5) * CEL, xs = [];
      aneis.forEach((an) => { for (let i = 0; i < an.length - 1; i++) { const p = an[i], q = an[i + 1]; if ((p[1] > y) !== (q[1] > y)) xs.push(p[0] + (y - p[1]) / (q[1] - p[1]) * (q[0] - p[0])); } });
      xs.sort((m, n) => m - n);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let i = Math.max(0, Math.ceil((xs[k] - X0) / CEL - .5)); i < W && X0 + (i + .5) * CEL <= xs[k + 1]; i++) g[j * W + i] = v;
    }
  });
}
/** maior contorno (ou todos acima de um tamanho) da região v, em vértices da grade */
function contornos(g, v, min) {
  const em = (i, j) => i >= 0 && j >= 0 && i < W && j < H && g[j * W + i] === v, sai = new Map(), poe = (a, b, c, d) => { const k = a + ',' + b; if (!sai.has(k)) sai.set(k, []); sai.get(k).push([c, d]); };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (em(i, j)) {
    if (!em(i, j - 1)) poe(i, j, i + 1, j); if (!em(i + 1, j)) poe(i + 1, j, i + 1, j + 1);
    if (!em(i, j + 1)) poe(i + 1, j + 1, i, j + 1); if (!em(i - 1, j)) poe(i, j + 1, i, j);
  }
  const l = [];
  for (const [k0] of sai) while (sai.get(k0).length) {
    const an = []; let k = k0;
    do { an.push(k.split(',').map(Number)); k = sai.get(k).pop().join(','); } while (k !== k0 && sai.get(k).length);
    let ar = 0; an.forEach((p, i) => { const q = an[(i + 1) % an.length]; ar += p[0] * q[1] - q[0] * p[1]; }); if (ar / 2 > min) l.push([ar / 2, an]);
  }
  return l.sort((a, b) => b[0] - a[0]).map((x) => x[1]);
}
function dp(p, tol) {
  if (p.length < 3) return p;
  const [a, b] = [p[0], p[p.length - 1]], m = Math.hypot(b[0] - a[0], b[1] - a[1]); let d = 0, n = 0;
  for (let i = 1; i < p.length - 1; i++) { const q = m ? Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / m : Math.hypot(p[i][0] - a[0], p[i][1] - a[1]); if (q > d) { d = q; n = i; } }
  return d <= tol ? [a, b] : dp(p.slice(0, n + 1), tol).slice(0, -1).concat(dp(p.slice(n), tol));
}
const un = ([i, j]) => tela([X0 + i * CEL, Y0 - j * CEL]), txt = (l) => l.map((p) => p.map((v) => +v.toFixed(1)).join(',')).join(' ');

const NOMES = { Norte: 'norte', Oeste: 'oeste', Centro: 'centro', Leste: 'leste', Sul: 'sul' }, IDS = Object.values(NOMES);
const grade = new Uint8Array(W * H);
le('dist').forEach((f) => pinta(grade, f.geometry, IDS.indexOf(NOMES[f.properties.nm_regiao_05]) + 1));
// frestas de uma célula entre distritos: herdam o vizinho
for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const c = j * W + i; if (!grade[c]) { const e = grade[c - 1], d = grade[c + 1], a = grade[c - W], b = grade[c + W]; if (e && d) grade[c] = e; else if (a && b) grade[c] = a; } }
const no = ([i, j]) => new Set([grade[(j - 1) * W + i - 1], grade[(j - 1) * W + i], grade[j * W + i - 1], grade[j * W + i]]).size > 2;
/** simplifica entre os encontros de três regiões, sempre no mesmo sentido: a divisa sai idêntica dos dois lados */
function divisa(an, tol) {
  const s = an.findIndex(no); an = an.slice(s).concat(an.slice(0, s + 1));
  const out = []; let t = [an[0]];
  for (let i = 1; i < an.length; i++) {
    t.push(an[i]);
    if (no(an[i]) || i === an.length - 1) {
      const a = t[0], b = t[t.length - 1], vira = a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]);
      let q = (vira ? t.slice().reverse() : t).map(un); q = dp(q, tol); if (vira) q.reverse(); out.push(...q.slice(0, -1)); t = [an[i]];
    }
  }
  return out;
}
const zonas = {}; IDS.forEach((z, i) => { zonas[z] = divisa(contornos(grade, i + 1, 500)[0], 1.6); });

const agua = new Uint8Array(W * H); le('rep').forEach((f) => pinta(agua, f.geometry, 1));
for (let c = 0; c < agua.length; c++) if (!grade[c]) agua[c] = 0;
const represas = contornos(agua, 1, 400).map((an) => { const m = an.length >> 1; return dp(an.slice(0, m + 1).map(un), 3.2).slice(0, -1).concat(dp(an.slice(m).concat([an[0]]).map(un), 3.2).slice(0, -1)); });

/** eixo do rio: média dos vértices dos canais em faixas de `passo` metros */
function eixo(nomes, eixoY, passo) {
  const f = new Map(); const w = (c) => typeof c[0] === 'number' ? (() => { const k = Math.floor(c[eixoY ? 1 : 0] / passo), o = f.get(k) || [0, 0, 0]; o[0] += c[0]; o[1] += c[1]; o[2]++; f.set(k, o); })() : c.forEach(w);
  le('massa').filter((x) => nomes.includes(x.properties.nm_acidente)).forEach((x) => w(x.geometry.coordinates));
  return [...f].sort((a, b) => a[0] - b[0]).map(([, o]) => tela([o[0] / o[2], o[1] / o[2]]));
}
const arr = (l) => l.map((p) => p.map((v) => Math.round(v)));
const rios = [arr(eixo(['CANAL DO RIO TIETE', 'RIO TIETE'], false, 1100)), arr(eixo(['CANAL DO RIO PINHEIROS', 'CANAL DO RIO JURUBATUBA'], true, 1000))];

const SE = [-46.633, -23.55];
const vias = [
  [SE, [-46.68, -23.525], [-46.74, -23.49], [-46.775, -23.44], [-46.80, -23.39]], [SE, [-46.627, -23.50], [-46.615, -23.46], [-46.57, -23.43]],
  [SE, [-46.60, -23.545], [-46.54, -23.53], [-46.47, -23.54], [-46.41, -23.54], [-46.36, -23.545]], [SE, [-46.585, -23.575], [-46.51, -23.60], [-46.44, -23.62]],
  [SE, [-46.645, -23.58], [-46.665, -23.63], [-46.70, -23.68], [-46.69, -23.74], [-46.70, -23.80], [-46.73, -23.85], [-46.70, -23.95]],
  [SE, [-46.66, -23.558], [-46.70, -23.57], [-46.74, -23.585], [-46.82, -23.61]], [[-46.70, -23.65], [-46.75, -23.68], [-46.79, -23.74]],
].map((l) => 'M' + arr(l.map((p) => geo(...p))).map((p) => p.join(' ')).join('L')).join('');

// ---- lugares: bairro aproximado de cada um; depois se afastam até ter espaço ----
const LUG = {
  centro: { casa: [-46.6525, -23.5445], p_se: SE, p_galeria: [-46.641, -23.543], p_viaduto: [-46.625, -23.557], p_teatrao: [-46.645, -23.561], p_biblio: [-46.642, -23.551], p_cat: [-46.634, -23.533], p_casarao: [-46.654, -23.535], p_boate: [-46.656, -23.553],
    p_vale: [-46.6367, -23.5455], p_joia: [-46.6359, -23.5533], p_rock: [-46.6391, -23.5443], p_roosevelt: [-46.6468, -23.5487], p_augusta: [-46.6515, -23.5515], p_ccsp: [-46.6402, -23.5706] },
  sul: { casa: [-46.775, -23.675], s_praca: [-46.70, -23.655], s_estudio: [-46.755, -23.69], s_bar: [-46.655, -23.65], s_galpao: [-46.73, -23.835], s_parque: [-46.70, -23.735], s_cultural: [-46.755, -23.64], s_contato: [-46.665, -23.775],
    s_vibra: [-46.7243, -23.6482], s_tokio: [-46.7206, -23.6388], s_interlagos: [-46.6969, -23.7018], s_santacruz: [-46.637, -23.598], s_anarosa: [-46.638, -23.5815], s_ibira: [-46.6585, -23.5877], s_mboi: [-46.7424, -23.6731] },
  leste: { casa: [-46.405, -23.585], l_praca: [-46.455, -23.54], l_praca2: [-46.525, -23.52], l_festival: [-46.43, -23.50], l_estudio: [-46.48, -23.61], l_galpao: [-46.59, -23.56], l_academia: [-46.555, -23.55], l_parque: [-46.475, -23.572],
    l_quimica: [-46.4743, -23.5453], l_penha: [-46.5485, -23.5258], l_tiradentes: [-46.3899, -23.5802] },
  norte: { casa: [-46.69, -23.465], n_praca: [-46.62, -23.485], n_bar: [-46.735, -23.475], n_cultural: [-46.66, -23.475], n_casa: [-46.66, -23.502], n_parque: [-46.63, -23.445], n_estudio: [-46.585, -23.505], n_ccj: [-46.6704, -23.4759], n_anhembi: [-46.6452, -23.5165] },
  oeste: { casa: [-46.76, -23.572], o_estudio: [-46.70, -23.565], o_estudio2: [-46.735, -23.59], o_casa: [-46.69, -23.53], o_escola: [-46.70, -23.548], o_escrit: [-46.678, -23.59], o_shopping: [-46.67, -23.568], o_club: [-46.665, -23.522], o_parque: [-46.72, -23.545], o_estadio: [-46.785, -23.595],
    o_meretriz: [-46.6925, -23.567], o_natura: [-46.6908, -23.568], o_carioca: [-46.6948, -23.5693], o_audio: [-46.6696, -23.5284], o_unimed: [-46.668, -23.528], o_dedge: [-46.6622, -23.5281], o_sesc: [-46.6833, -23.5272] },
};
const dentro = (p, l) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i][1] > p[1]) !== (l[j][1] > p[1]) && p[0] < (l[j][0] - l[i][0]) * (p[1] - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) c = !c; return c; };
const borda = (p, l) => Math.min(...l.map((a, i) => { const b = l[(i + 1) % l.length], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); }));
const pts = []; for (const z in LUG) for (const id in LUG[z]) pts.push({ z, id, p: geo(...LUG[z][id]) });
const ok = (o, p) => dentro(p, zonas[o.z]) && borda(p, zonas[o.z]) > 15 && !represas.some((r) => dentro(p, r) || borda(p, r) < 12);
const MIN = 42;
for (let v = 0; v < 600; v++) for (const a of pts) {
  let mx = 0, my = 0; for (const b of pts) if (a !== b) { const dx = a.p[0] - b.p[0], dy = a.p[1] - b.p[1], d = Math.hypot(dx, dy) || 1; if (d < MIN) { mx += dx / d * (MIN - d) * .3; my += dy / d * (MIN - d) * .3; } }
  const n = [a.p[0] + mx, a.p[1] + my]; if (ok(a, n)) a.p = n; else if (!ok(a, a.p)) { let m = null, dm = 1e9; for (let r = 4; r < 160 && !m; r += 4) for (let g = 0; g < 24; g++) { const q = [a.p[0] + r * Math.cos(g * .2618), a.p[1] + r * Math.sin(g * .2618)]; if (ok(a, q) && r < dm) { m = q; dm = r; } } if (m) a.p = m; else console.log('fora', a.id); }
}
let menor = 1e9; pts.forEach((a, i) => pts.slice(i + 1).forEach((b) => { menor = Math.min(menor, Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1])); }));
console.log('altura', A, 'menor distância', menor.toFixed(1), Object.entries(zonas).map(([k, l]) => k + ':' + l.length).join(' '), 'represas', represas.map((r) => r.length).join(' '), 'todos na zona:', pts.every((o) => ok(o, o.p)));

const casa = {}, lugares = {}; pts.forEach((o) => { (o.id === 'casa' ? casa : lugares)[o.id === 'casa' ? o.z : o.id] = arr([o.p])[0]; });
fs.writeFileSync(path.join(__dirname, '..', 'js', 'data', 'mapa.js'), `/* UNDERZ — formato real do município de São Paulo. Gerado por tools/mapa.js; não editar à mão.
 * Dados: GeoSampa, Prefeitura de São Paulo. O Centro aparece ampliado para caberem os lugares.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  UZ.DATA = UZ.DATA || {};
  UZ.DATA.mapa = {
    L: 1000, A: ${A},
    zonas: {
${IDS.map((z) => `      ${z}: '${txt(zonas[z])}',`).join('\n')}
    },
    represas: [
${represas.map((r) => `      '${txt(r)}',`).join('\n')}
    ],
    rios: ${JSON.stringify(rios)},
    vias: '${vias}',
    casa: ${JSON.stringify(casa)},
    lugares: ${JSON.stringify(lugares)},
  };
})(typeof window !== 'undefined' ? window : globalThis);
`);
