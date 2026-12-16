/* ══ Núcleo de umh3645: lógica pura, sin DOM. Se prueba en Node (tests/nucleo_test.cjs).
   Todo lo que la app afirma con números sale de aquí, no de la IA. Los casos son ficticios y los modelos, simplificaciones docentes. ══ */

/* PRNG reproducible (mulberry32): misma semilla → mismos datos, mismos ensayos, mismos retos */
function prng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let x = Math.imul(a ^ a >>> 15, 1 | a); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
}
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const redondea = (x, d = 2) => { const f = 10 ** d; return Math.round(x * f) / f; };

/* ── 2. Descriptiva (cuantiles como el tipo 7 de R) ── */
const suma = a => a.reduce((x, y) => x + y, 0);
const media = a => a.length ? suma(a) / a.length : NaN;
function cuantil(a, p) { const b = a.slice().sort((x, y) => x - y), h = (b.length - 1) * p, i = Math.floor(h); return b[i] + (h - i) * ((i + 1 < b.length ? b[i + 1] : b[i]) - b[i]); }

/* ══ DOMINIO DE LA ASIGNATURA ══ */

/* ── 3. Cadena de supervivencia: modelo lineal de Larsen et al. (1993), paradas en fibrilación ventricular ──
   supervivencia (%) = 67 − 2,3·min hasta RCP − 1,1·min hasta desfibrilación − 2,1·min hasta SVA */
const LARSEN = {base: 67, rcp: 2.3, desf: 1.1, sva: 2.1};
const supervivencia = ({rcp, desf, sva}) => clamp(LARSEN.base - LARSEN.rcp * rcp - LARSEN.desf * desf - LARSEN.sva * sva, 0, 100);

/* ── 4. Triaje START (variante con pulso radial, Benson 1996) y métricas ── */
const COLORES_T = ['rojo', 'amarillo', 'verde', 'negro'];
function start(v) {                                       // v = {anda, respira: 'si'|'abre'|'no', fr, pulso, obedece}
  if (v.anda) return 'verde';
  if (v.respira === 'no') return 'negro';
  if (v.respira === 'abre') return 'rojo';
  if (v.fr > 30 || !v.pulso || !v.obedece) return 'rojo';
  return 'amarillo';
}
function victima(r, color) {                              // víctima simulada del color pedido
  const u = (a, b) => a + Math.floor(r() * (b - a + 1)), edad = u(18, 82);
  if (color === 'verde') return {edad, anda: true, respira: 'si', fr: u(14, 24), pulso: true, obedece: true};
  if (color === 'negro') return {edad, anda: false, respira: 'no', fr: 0, pulso: false, obedece: false};
  if (color === 'amarillo') return {edad, anda: false, respira: 'si', fr: u(14, 30), pulso: true, obedece: true};
  const k = u(0, 3); return k === 0 ? {edad, anda: false, respira: 'abre', fr: u(8, 14), pulso: true, obedece: false}
    : k === 1 ? {edad, anda: false, respira: 'si', fr: u(32, 42), pulso: true, obedece: true}
    : k === 2 ? {edad, anda: false, respira: 'si', fr: u(20, 29), pulso: false, obedece: true} : {edad, anda: false, respira: 'si', fr: u(12, 26), pulso: true, obedece: false};
}
function accidente(seed) { const r = prng(seed), c = ['rojo', 'rojo', 'rojo', 'amarillo', 'amarillo', 'amarillo', 'amarillo', 'verde', 'verde', 'verde', 'negro', r() < 0.5 ? 'rojo' : 'verde'];
  for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; } return c.map(k => victima(r, k)); }
/* infratriaje = críticos (rojo) a los que se dio menos prioridad / críticos; sobretriaje = no críticos etiquetados en rojo / etiquetados en rojo */
function metricasTriaje(real, asig) {
  const rojos = real.filter(x => x === 'rojo').length, er = asig.filter(x => x === 'rojo').length;
  const infra = real.filter((x, i) => x === 'rojo' && asig[i] !== 'rojo').length, sobre = asig.filter((x, i) => x === 'rojo' && real[i] !== 'rojo').length;
  return {n: real.length, bien: real.filter((x, i) => x === asig[i]).length, rojos, er, nInfra: infra, nSobre: sobre, infra: rojos ? infra / rojos * 100 : 0, sobre: er ? sobre / er * 100 : 0};
}
/* Manchester: tiempo máximo hasta la atención (Soler et al., 2010) */
const MTS = {rojo: 0, naranja: 10, amarillo: 60, verde: 120, azul: 240};

/* ── 5. Recursos y destino ── */
const ORDEN_REC = ['CON', 'MED', 'SVB', 'SVA'];           // de menor a mayor capacidad
const ajusteRecurso = (nec, asig) => { const d = ORDEN_REC.indexOf(asig) - ORDEN_REC.indexOf(nec); return d === 0 ? 'bien' : d < 0 ? 'infra' : 'sobre'; };
/* minutos hasta el centro útil: directo, o pasando antes por el hospital cercano (llegada + entrada-salida + traslado) */
const rutas = ({cerca, lejos, dido, tras}) => ({directo: lejos, indirecto: cerca + dido + tras, dif: cerca + dido + tras - lejos});

/* ── 6. Cola de un servicio de urgencias: Erlang C (teoría) y simulación con abandonos ── */
const ocupacion = ({lam, srv, c}) => lam * srv / 60 / c;  // llegadas por hora, minutos por paciente, médicos
function erlangC(lam, srv, c) {
  const a = lam * srv / 60, rho = a / c; if (rho >= 1) return {rho, pEspera: 1, wq: Infinity};
  let s = 0, t = 1; for (let k = 0; k < c; k++) { if (k) t *= a / k; s += t; }
  const u = t * a / c / (1 - rho), p = u / (s + u); return {rho, pEspera: p, wq: p * srv / (c * (1 - rho))};
}
function simulaUrgencias(seed, {lam, srv, c, pac = 180, dias = 20}) {
  const r = prng(seed), ex = m => -m * Math.log(1 - r()), libre = new Array(c).fill(0), esperas = [], cola = []; let t = 0, n = 0, aban = 0; const fin = dias * 1440;
  while ((t += ex(60 / lam)) < fin) {
    n++; let j = 0; for (let k = 1; k < c; k++) if (libre[k] < libre[j]) j = k;
    const ini = Math.max(t, libre[j]), w = ini - t, p = ex(pac);
    if (w > p) { aban++; cola.push([t, t + p]); continue; }
    libre[j] = ini + ex(srv); esperas.push(w); cola.push([t, ini]);
  }
  esperas.sort((a, b) => a - b);
  const curva = []; for (let h = 0; h <= 48; h++) { const m = 1440 + h * 30; curva.push(cola.filter(([a, b]) => a <= m && m < b).length); }
  return {n, aban, pAban: aban / n * 100, media: media(esperas), p90: cuantil(esperas, 0.9), menos10: esperas.filter(x => x <= 10).length / n * 100, curva};
}

/* ── 7. Lectura crítica: tabla 2×2 con intervalo de confianza del RR (método logarítmico) ── */
function efecto({a, n1, b, n0}) {                         // a/n1 = eventos con tratamiento; b/n0 = eventos en el control
  const p1 = a / n1, p0 = b / n0, rr = p1 / p0, se = Math.sqrt(1 / a - 1 / n1 + 1 / b - 1 / n0), rar = p0 - p1;
  return {p1, p0, rr, rar, nnt: rar !== 0 ? 1 / Math.abs(rar) : Infinity, lo: rr * Math.exp(-1.959964 * se), hi: rr * Math.exp(1.959964 * se)};
}
/* factores docentes con los que cada defecto exagera el beneficio (RR observado = RR real × factores) */
const SESGOS = {ocult: 0.85, ciego: 0.88, perdidas: 0.9};
function ensayoSesgado(seed, {n, p0, rr, defectos = []}) {
  const r = prng(seed), rrObs = defectos.reduce((x, k) => x * SESGOS[k], rr), bin = p => { let k = 0; for (let i = 0; i < n; i++) if (r() < p) k++; return Math.max(1, k); };
  const b = bin(p0 / 100), a = bin(clamp(p0 / 100 * rrObs, 0, 1)); return {a, n1: n, b, n0: n, rrObs, ...efecto({a, n1: n, b, n0: n})};
}
const conclusionIC = (lo, hi) => hi < 1 ? 'beneficio' : lo > 1 ? 'dano' : 'incierto';

/* ── 8. Bioética: vía legal del consentimiento (Ley 41/2002, arts. 2, 8, 9, 11 y 21; esquema docente) ──
   c = {edad: 'adulto'|'16'|'menor', capaz, vital, rep, acepta, ip, publica}
   vital = riesgo inmediato grave; rep = hay representante o persona vinculada localizable; acepta = quien decide acepta; ip = instrucciones previas aplicables al caso */
function viaLegal(c) {
  if (c.publica) return {via: 'publica', art: '9.2.a'};
  const decide = c.capaz && (c.edad === 'adulto' || (c.edad === '16' && !c.vital));
  if (decide) return c.acepta ? {via: 'paciente', art: '8'} : {via: 'negativa', art: '2.4'};
  if (c.edad === 'adulto' && c.ip) return {via: 'ip', art: '11'};
  if (c.edad === 'adulto' && c.vital && !(c.rep && !c.acepta)) return {via: 'actuar', art: '9.2.b'};   // consultando a los allegados si las circunstancias lo permiten
  if (!c.rep) return c.vital ? {via: 'actuar', art: '9.2.b'} : {via: 'buscar', art: '9.3'};
  if (!c.acepta) return {via: 'juez', art: '9.6'};
  return {via: 'representante', art: c.edad === 'adulto' ? '9.3.a' : c.edad === '16' ? '9.4' : '9.3.c'};
}

/* ── 9. Seguridad: barreras independientes (queso suizo simplificado; fuerza según la jerarquía RCA2, eficacias docentes) ── */
const BARRERAS = {forzosa: {e: 0.9, f: 'fuerte'}, bomba: {e: 0.7, f: 'fuerte'}, lista: {e: 0.5, f: 'media'}, doble: {e: 0.3, f: 'debil'}, forma: {e: 0.15, f: 'debil'}, cartel: {e: 0.05, f: 'debil'}};
const residual = (n, efs) => efs.reduce((x, e) => x * (1 - e), n);

/* ── 10. Examen con las reglas de la guía: +1 acierto, −penal fallo, 0 en blanco; nota sobre 10 (mínimo 0) ── */
function notaExamen(oks, penal = 0.25) {                  // oks: true, false o null (en blanco)
  const bien = oks.filter(x => x === true).length, mal = oks.filter(x => x === false).length, puntos = bien - penal * mal;
  return {bien, mal, blanco: oks.length - bien - mal, puntos, nota: oks.length ? Math.max(0, puntos / oks.length * 10) : 0};
}

/* ── 11. Puntuación de los retos ──
   V/F: +1 acierto, −1 error, 0 sin responder. Opción múltiple con n opciones: +1, −1/(n−1), 0 (como los exámenes de opción múltiple con penalización).
   Emparejar: +1 / 0. «num» (respuesta numérica con tolerancia): +1 / 0. «pos»: +1 / 0. */
const nOpc = item => Array.isArray(item.opc) ? item.opc.length : item.opc && item.opc.es ? item.opc.es.length : 0;
function numOk(item, resp) {
  const v = typeof resp === 'number' ? resp : parseFloat(String(resp).replace(',', '.'));
  if (!isFinite(v)) return false;
  const tol = item.tolAbs !== undefined ? item.tolAbs : Math.abs(item.ok) * (item.tolRel !== undefined ? item.tolRel : 0.05);
  return Math.abs(v - item.ok) <= tol + 1e-9;
}
function puntuaItem(item, resp) {
  if (resp === null || resp === undefined || resp === '') return 0;
  if (item.tipo === 'vf') return resp === item.ok ? 1 : -1;
  if (item.tipo === 'om') return resp === item.ok ? 1 : -1 / (nOpc(item) - 1);
  if (item.tipo === 'emp') { const tot = item.pares.length, bien = item.pares.filter((p, i) => resp[i] === i).length; return bien === tot ? 1 : 0; }
  if (item.tipo === 'comp' || item.tipo === 'pos') return resp === item.ok ? 1 : 0;
  if (item.tipo === 'num') return numOk(item, resp) ? 1 : 0;
  return 0;
}
const esCorrecta = (item, resp) => puntuaItem(item, resp) === 1;

/* ── 12. Modelo de dominio por tema: BKT simplificado con olvido ──
   p = probabilidad de dominio. Acierto/fallo actualizan con deslizamiento (S) y adivinanza (G) del tipo de ítem; luego aprendizaje (T).
   Olvido: con el paso de los días p decae hacia el valor inicial (semivida de 14 días). */
const BKT = {p0: 0.2, T: 0.15, S: 0.1, semivida: 14};
const adivina = item => item.tipo === 'vf' ? 0.5 : item.tipo === 'om' ? 1 / nOpc(item) : item.tipo === 'pos' ? 1 / 8 : item.tipo === 'num' ? 0.02 : 0.1;
function bkt(p, ok, G) {
  const S = BKT.S, post = ok ? p * (1 - S) / (p * (1 - S) + (1 - p) * G) : p * S / (p * S + (1 - p) * (1 - G));
  return clamp(post + (1 - post) * BKT.T, 0.01, 0.99);
}
function conOlvido(p, dias) { if (!(dias > 0)) return p; const f = 0.5 ** (dias / BKT.semivida); return BKT.p0 + (p - BKT.p0) * f; }
/* dominio actual de cada tema a partir del historial de respuestas [{tema, ok, G, ts}] (ordenado por ts) */
function dominios(hist, temas, ahora = Date.now()) {
  const d = {}; temas.forEach(t => d[t] = {p: BKT.p0, n: 0, ultimo: 0});
  for (const h of hist) { const x = d[h.tema]; if (!x) continue; if (x.ultimo) x.p = conOlvido(x.p, (h.ts - x.ultimo) / 864e5); x.p = bkt(x.p, h.ok, h.G); x.n++; x.ultimo = h.ts; }
  for (const k in d) if (d[k].ultimo) d[k].p = conOlvido(d[k].p, (ahora - d[k].ultimo) / 864e5);
  return d;
}
/* siguiente misión: la del tema con menos dominio entre las no completadas; si todas están hechas, la de dominio más bajo (repaso espaciado).
   Devuelve el motivo para enseñárselo al estudiante. */
function siguienteMision(misiones, dom, hechas) {
  const pend = misiones.filter(m => !hechas.includes(m.id)), base = pend.length ? pend : misiones;
  const conP = base.map(m => ({m, p: Math.min(...m.temas.map(t => dom[t] ? dom[t].p : BKT.p0))})).sort((a, b) => a.p - b.p || misiones.indexOf(a.m) - misiones.indexOf(b.m));
  if (!conP.length) return null;
  return {id: conP[0].m.id, p: conP[0].p, motivo: pend.length ? 'pendiente_menor_dominio' : 'repaso_menor_dominio'};
}
/* reparto Leitner para el entrenador: caja 1..5, intervalos en días */
const LEITNER = [0, 1, 2, 4, 8, 16];
function cajaNueva(caja, ok) { return ok ? Math.min(5, (caja || 1) + 1) : 1; }
function tocaRepasar(c, ahora = Date.now()) { return !c || (ahora - c.ts) / 864e5 >= LEITNER[c.caja]; }

/* ── 13. Tutor: filtro de chivatazos. Se eliminan las frases que contengan la respuesta (término o cifra) ── */
const _n = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
function filtraChivatazo(texto, prohibidos = [], numeros = []) {
  const frases = String(texto || '').split(/(?<=[.!?¿¡\n])\s+/);
  let quitadas = 0;
  const ok = frases.filter(f => {
    const nf = _n(f);
    const malT = prohibidos.some(p => p && _n(p).length > 2 && nf.includes(_n(p)));
    const malN = numeros.some(x => { const v = Number(x); if (!isFinite(v) || v === 0) return false; return (f.match(/\d+(?:[.,]\d+)?/g) || []).some(m => Math.abs(parseFloat(m.replace(',', '.')) - v) / Math.abs(v) < 0.02); });
    const malO = /\b(opci[oó]n|option|op[cç][aã]o)\s*[a-e1-5]\b|\b(la|the|a)\s+respuesta\s+(correcta\s+)?es\b|\bthe\s+(correct\s+)?answer\s+is\b|\ba\s+resposta\s+(correta\s+)?[eé]\b/i.test(f);
    if (malT || malN || malO) { quitadas++; return false; } return true;
  });
  return {texto: ok.join(' ').trim(), quitadas};
}

/* ── 14. Ganancia de aprendizaje normalizada (Hake): g = (post − pre) / (máx − pre) ── */
function gananciaNorm(pre, post, max) { if (max - pre <= 0) return null; return redondea((post - pre) / (max - pre), 2); }

if (typeof module !== 'undefined') module.exports = {prng, clamp, redondea, suma, media, cuantil, LARSEN, supervivencia, COLORES_T, start, victima, accidente, metricasTriaje, MTS, ORDEN_REC, ajusteRecurso, rutas, ocupacion, erlangC, simulaUrgencias, efecto, SESGOS, ensayoSesgado, conclusionIC, viaLegal, BARRERAS, residual, notaExamen, nOpc, numOk, puntuaItem, esCorrecta, BKT, adivina, bkt, conOlvido, dominios, siguienteMision, LEITNER, cajaNueva, tocaRepasar, filtraChivatazo, gananciaNorm};
