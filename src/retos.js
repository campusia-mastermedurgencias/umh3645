/* ══ Retos de los 8 laboratorios de umh3645: se GENERAN y se CORRIGEN por código (lógica pura, sin DOM; se prueba en Node: tests/retos_test.cjs).
   Un reto guarda DATOS, no frases: el enunciado es una referencia a LABS[lab].retos[plantilla] y sus huecos ({0}, {1}…) son números,
   textos {es,en,pt} o plantillas anidadas {t, a}. La interfaz lo traduce al pintar, en el idioma del momento.
   Misma semilla → mismo reto (el profesorado puede reproducir cualquier variante). ══ */

/* semilla a partir de un texto (FNV-1a de 32 bits) */
function hashStr(s) { let h = 0x811c9dc5; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }
const elige = (r, a) => a[Math.floor(r() * a.length)];
function mezcla(a, r) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
/* opción múltiple: la correcta y los distractores, mezclados; devuelve {opc, ok} */
function om(r, buena, malas) { const o = mezcla([buena, ...malas], r); return {opc: o, ok: o.indexOf(buena)}; }
const entre = (r, a, b, paso = 1) => a + Math.floor(r() * (Math.floor((b - a) / paso) + 1)) * paso;

/* formato de números dentro de los retos: cadenas ya con la coma o el punto de cada idioma, para que la interfaz no redondee */
const fx = (x, d = 1) => { const s = Number(x).toFixed(d); return {es: s.replace('.', ','), en: s, pt: s.replace('.', ',')}; };
const nfr = (x, d = 1) => Math.abs(x - Math.round(x)) < 1e-9 ? Math.round(x) : fx(x, d);
const num2 = x => { const s = String(+Number(x).toPrecision(6)); return {es: s.replace('.', ','), en: s, pt: s.replace('.', ',')}; };

/* plantillas de post-test de cada laboratorio (la «pre» es el reto de predicción, siempre el primero) */
const PLANTILLAS = {urg: ['clasifica', 'recurso', 'definicion', 'afirma'], cadena: ['calcula', 'compara', 'eslabon'], triaje: ['start', 'errores', 'hospital', 'afirma'],
  transporte: ['clase', 'dotacion', 'minutos', 'tipo'], calidad: ['ocupa', 'abandono', 'tipo', 'estandar'], lectura: ['rr', 'nnt', 'ic', 'sesgo', 'certeza'],
  bioetica: ['caso', 'principio', 'afirma'], seguridad: ['residual', 'tipo', 'factor', 'sbar']};
/* tema del programa que trabaja cada plantilla */
const _T = (lab, tema) => Object.fromEntries(['pre', ...PLANTILLAS[lab]].map(p => [p, tema]));
const TEMA_PL = {urg: _T('urg', 'A1'), cadena: _T('cadena', 'A2'), triaje: _T('triaje', 'A3'), transporte: _T('transporte', 'A4'), calidad: _T('calidad', 'A5'),
  lectura: {..._T('lectura', 'I1'), sesgo: 'I2', certeza: 'I2'}, bioetica: _T('bioetica', 'B1'), seguridad: _T('seguridad', 'B2')};

const tpl = (t, ...a) => ({t, a});                        // plantilla anidada: se rellena al pintar
const VF = v => v ? LABS.meta.vf.v : LABS.meta.vf.f;
/* reto de clasificación a partir de un banco [{k, txt, …}] y un diccionario de categorías; n = número de opciones */
function deBanco(r, banco, cats, n = 4, por = null) {
  const x = elige(r, banco), otras = mezcla(Object.keys(cats).filter(k => k !== x.k), r).slice(0, n - 1);
  return {tipo: 'om', ...om(r, cats[x.k], otras.map(k => cats[k])), a: [x.txt], solA: [x.txt, cats[x.k], por ? x[por] : ''], clave: [cats[x.k]], data: {i: banco.indexOf(x), k: x.k}};
}
const deAfirma = (r, lista) => { const x = elige(r, lista); return {tipo: 'vf', ok: x.v, a: [x.txt], solA: [x.txt, VF(x.v), x.por], clave: [], data: {i: lista.indexOf(x)}}; };
/* descripción de una víctima como datos (la traduce la interfaz) y motivo de su color */
function fichaVictima(v) { const G = LABS.triaje.signos;
  if (v.anda) return tpl(LABS.triaje.ficha, v.edad, G.anda, tpl(G.si, v.fr), G.pulso, G.obedece);
  return tpl(LABS.triaje.ficha, v.edad, G.noanda, v.respira === 'si' ? tpl(G.si, v.fr) : G[v.respira], v.pulso ? G.pulso : G.nopulso, v.obedece ? G.obedece : G.noobedece); }
const motivoVictima = v => { const P = LABS.triaje.por, c = start(v); return c !== 'rojo' ? P[c] : v.respira === 'abre' ? P.abre : v.fr > 30 ? P.fr : !v.pulso ? P.pulso : P.obedece; };
/* tabla que acompaña a un reto: cabecera y filas con textos traducibles o números */
const tabla2 = (cab, filas) => ({cab, filas});

/* generadores: cada uno recibe el PRNG de su semilla y devuelve el reto como datos. Las cifras salen de src/nucleo.js.
   «clave» y «numeros» son lo que el tutor no puede decir. */
const GEN = {
  urg: {
    pre: r => { const C = LABS.urg.casos, e = elige(r, C.filter(x => x.n === 'e' && x.r)), u = elige(r, C.filter(x => x.n === 'u')), d = elige(r, C.filter(x => x.n === 'd'));
      return {tipo: 'om', ...om(r, e.txt, [u.txt, d.txt]), a: [], solA: [e.por], clave: [e.txt], data: {i: C.indexOf(e)}}; },
    clasifica: r => { const N = LABS.urg.nivel, n = elige(r, ['e', 'u', 'd']), x = elige(r, LABS.urg.casos.filter(y => y.n === n));
      return {tipo: 'om', ...om(r, N[n], Object.keys(N).filter(k => k !== n).map(k => N[k])), a: [x.txt], solA: [N[n], x.por], clave: [N[n]], data: {i: LABS.urg.casos.indexOf(x)}}; },
    recurso: r => { const R = LABS.urg.recursos, x = elige(r, LABS.urg.casos.filter(y => y.r));
      return {tipo: 'om', ...om(r, R[x.r], Object.keys(R).filter(k => k !== x.r).map(k => R[k])), a: [x.txt], solA: [R[x.r], x.por], clave: [R[x.r]], data: {i: LABS.urg.casos.indexOf(x)}}; },
    definicion: r => { const D = LABS.urg.def, k = elige(r, ['e', 'u', 'd']); return {tipo: 'om', ...om(r, D[k], Object.keys(D).filter(x => x !== k).map(x => D[x])), a: [LABS.urg.nivel[k]], solA: [LABS.urg.nivel[k], D[k]], clave: [D[k]]}; },
    afirma: r => deAfirma(r, LABS.urg.afirma)
  },
  cadena: (() => {
    const K = {rcp: LARSEN.rcp, desf: LARSEN.desf, sva: LARSEN.sva}, I = () => LABS.cadena.interv;
    return {
      pre: r => ({tipo: 'om', ...om(r, I().rcp, [I().desf, I().sva, LABS.cadena.igual]), clave: [I().rcp], numeros: [9.2, 2.3]}),
      calcula: r => { const rcp = entre(r, 0, 7), desf = rcp + entre(r, 1, 7), sva = Math.max(desf, entre(r, 8, 14)), v = supervivencia({rcp, desf, sva}); 
        return {tipo: 'num', ok: redondea(v, 1), tolAbs: 0.6, unidad: '%', a: [rcp, desf, sva], solA: [rcp, desf, sva, nfr(v)], numeros: [v], data: {rcp, desf, sva}}; },
      compara: r => { let o; do { o = []; const u = new Set(); while (o.length < 4) { const k = elige(r, ['rcp', 'desf', 'sva']), m = entre(r, 1, 9); if (!u.has(k + m)) { u.add(k + m); o.push({k, m, g: K[k] * m}); } } o.sort((a, b) => b.g - a.g); } while (o[0].g - o[1].g < 1 || new Set(o.map(x => x.k)).size < 2 || o[0].m === Math.max(...o.map(x => x.m)) && r() < 0.6);
        const f = x => tpl(LABS.cadena.adelanta, x.m, I()[x.k]); return {tipo: 'om', ...om(r, f(o[0]), o.slice(1).map(f)), solA: [f(o[0]), nfr(o[0].g)], clave: [f(o[0])], numeros: [o[0].g], data: {o}}; },
      eslabon: r => { const E = LABS.cadena.eslabones, x = elige(r, E); return {tipo: 'om', ...om(r, x.a, E.filter(y => y !== x).map(y => y.a)), a: [x.n], solA: [x.n, x.a], clave: [x.a]}; }
    };
  })(),
  triaje: {
    pre: r => { const C = LABS.triaje.colores; return {tipo: 'om', ...om(r, C.rojo, [C.amarillo, C.verde, C.negro]), clave: [C.rojo, _('rojo', 'red', 'vermelho')]}; },
    start: r => { const c = elige(r, ['rojo', 'rojo', 'amarillo', 'amarillo', 'verde', 'negro']), v = victima(r, c), C = LABS.triaje.colores;
      return {tipo: 'om', ...om(r, C[c], COLORES_T.filter(k => k !== c).map(k => C[k])), a: [fichaVictima(v)], solA: [motivoVictima(v)], clave: [C[c]], data: {v, c}}; },
    errores: r => { const T = LABS.triaje, k = elige(r, ['infra', 'sobre']), a = entre(r, 6, 18), b = entre(r, 1, 5), c = entre(r, 4, 20), d = entre(r, 30, 70), num = k === 'infra' ? b : c, den = k === 'infra' ? a + b : a + c, v = num / den * 100;
      return {tipo: 'num', ok: redondea(v, 1), tolAbs: 0.6, unidad: '%', a: [T.tipos[k]], solA: [T.tipos[k], num, den, nfr(v)], numeros: [v], data: {k, a, b, c, d, tabla: tabla2([T.tabla.c, T.tabla.r, T.tabla.o], [[T.tabla.si, a, b], [T.tabla.no, c, d]])}}; },
    hospital: r => { const M = LABS.triaje, k = elige(r, Object.keys(MTS)), o = mezcla(Object.keys(MTS).filter(x => x !== k), r).slice(0, 3), f = x => tpl(M.minutos, MTS[x]);
      return {tipo: 'om', ...om(r, f(k), o.map(f)), a: [M.mts[k]], solA: [M.mts[k], MTS[k]], clave: [], numeros: [MTS[k]], data: {k}}; },
    afirma: r => deAfirma(r, LABS.triaje.afirma)
  },
  transporte: {
    pre: r => { const cerca = entre(r, 8, 15), lejos = cerca + entre(r, 15, 30), dido = entre(r, 40, 80, 5), tras = entre(r, 20, 40), R = rutas({cerca, lejos, dido, tras}), O = LABS.transporte.op;
      return {tipo: 'om', ...om(r, O.dir, [O.ind, O.igual]), a: [cerca, lejos, dido, tras], solA: [cerca, lejos, dido, tras, R.indirecto], clave: [O.dir], numeros: [R.indirecto], data: {cerca, lejos, dido, tras}}; },
    clase: r => deBanco(r, LABS.transporte.casos.map(x => x), LABS.transporte.clases),
    dotacion: r => { const D = LABS.transporte.dota, k = elige(r, ['A1', 'B', 'C']); return {tipo: 'om', ...om(r, D[k], Object.keys(D).filter(x => x !== k).map(x => D[x])), a: [LABS.transporte.clases[k]], solA: [LABS.transporte.clases[k], D[k]], clave: [D[k]], data: {k}}; },
    minutos: r => { const cerca = entre(r, 6, 20), lejos = cerca + entre(r, 10, 30), dido = entre(r, 30, 90, 5), tras = entre(r, 15, 45), v = rutas({cerca, lejos, dido, tras}).dif; return {tipo: 'num', ok: v, tolAbs: 0.5, unidad: 'min', a: [cerca, dido, tras, lejos], solA: [cerca, dido, tras, lejos, v], numeros: [v], data: {cerca, lejos, dido, tras}}; },
    tipo: r => { const x = deBanco(r, LABS.transporte.tipoCasos, LABS.transporte.tipos); return {...x, solA: [x.solA[1]]}; }
  },
  calidad: {
    pre: r => { const c = entre(r, 3, 6), srv = entre(r, 20, 30, 5), w = rho => erlangC(rho * c * 60 / srv, srv, c).wq, w80 = w(0.8), w95 = w(0.95), x = Math.round(w95 / w80), f = v => tpl(LABS.calidad.veces, v);
      return {tipo: 'om', ...om(r, f(x), [f(fx(1.2)), f(2), f(3)]), a: [c, srv], solA: [c, srv, nfr(redondea(w80, 0)), nfr(redondea(w95, 0)), x], clave: [], numeros: [x, w95], data: {c, srv, x}}; },
    ocupa: r => { let lam, srv, c, v; do { lam = entre(r, 5, 24); srv = entre(r, 15, 40, 5); c = entre(r, 2, 8); v = ocupacion({lam, srv, c}) * 100; } while (v < 50 || v > 98); return {tipo: 'num', ok: redondea(v, 1), tolAbs: 0.6, unidad: '%', a: [lam, srv, c], solA: [lam, srv, c, nfr(v)], numeros: [v], data: {lam, srv, c}}; },
    abandono: r => { const n = entre(r, 120, 420, 10), k = entre(r, 1, Math.round(n * 0.07)), v = k / n * 100; return {tipo: 'num', ok: redondea(v, 1), tolAbs: 0.11, unidad: '%', a: [n, k], solA: [n, k, nfr(redondea(v, 1))], numeros: [v], data: {n, k}}; },
    tipo: r => deBanco(r, LABS.calidad.ind, LABS.calidad.tipos),
    estandar: r => { const E = LABS.calidad.estandar, k = elige(r, ['aban', 'clas']), ok = r() < 0.5, x = k === 'aban' ? (ok ? entre(r, 5, 19) : entre(r, 23, 80)) / 10 : ok ? entre(r, 3, 9) : entre(r, 11, 28), tx = tpl(E[k], nfr(x)); return {tipo: 'vf', ok, a: [tx], solA: [tx, VF(ok)], clave: [], data: {k, x}}; }
  },
  lectura: {
    pre: r => { const p0 = elige(r, [1, 2, 4]), p1 = p0 / 2, d = p0 - p1, n = Math.round(100 / d), f = v => tpl(LABS.lectura.nnt, v); return {tipo: 'om', ...om(r, f(n), [f(2), f(Math.round(n / 5)), f(n * 10)]), a: [nfr(p0), nfr(p1)], solA: [nfr(p0), nfr(p1), nfr(d), n], clave: [], numeros: [n], data: {p0, n}}; },
    rr: r => { const n1 = entre(r, 100, 400, 50), n0 = entre(r, 100, 400, 50), b = entre(r, Math.round(n0 * 0.1), Math.round(n0 * 0.3)), a = entre(r, Math.round(n1 * 0.04), Math.round(n1 * 0.3)), v = efecto({a, n1, b, n0}).rr, T = LABS.lectura.tabla;
      return {tipo: 'num', ok: redondea(v, 2), tolAbs: 0.02, unidad: 'RR', a: [], solA: [a, n1, b, n0, fx(v, 2)], numeros: [v], data: {a, n1, b, n0, tabla: tabla2([T.g, T.e, T.n], [[T.t, a, n1], [T.c, b, n0]])}}; },
    nnt: r => { const d = elige(r, [1, 2, 2.5, 4, 5, 8, 10]), p1 = entre(r, 2, 25), p0 = p1 + d, v = 100 / d; return {tipo: 'num', ok: redondea(v, 1), tolAbs: 0.6, unidad: 'NNT', a: [nfr(p0), p1], solA: [nfr(p0), p1, nfr(v)], numeros: [v], data: {p0, p1}}; },
    ic: r => { const C = LABS.lectura.concl, k = elige(r, ['beneficio', 'dano', 'incierto', 'incierto']); let e, c; do { const n = entre(r, 100, 900, 50), b = entre(r, Math.round(n * 0.08), Math.round(n * 0.3)), a = entre(r, Math.round(n * 0.04), Math.round(n * 0.4)); e = efecto({a, n1: n, b, n0: n}); c = conclusionIC(e.lo, e.hi); } while (c !== k || Math.abs(e.lo - 1) < 0.03 || Math.abs(e.hi - 1) < 0.03);
      return {tipo: 'om', ...om(r, C[k], Object.keys(C).filter(x => x !== k).map(x => C[x])), a: [fx(e.rr, 2), fx(e.lo, 2), fx(e.hi, 2)], solA: [fx(e.rr, 2), fx(e.lo, 2), fx(e.hi, 2), C[k]], clave: [C[k]], data: {k, lo: e.lo, hi: e.hi}}; },
    sesgo: r => deBanco(r, LABS.lectura.sesgoCasos, LABS.lectura.sesgos),
    certeza: r => deBanco(r, LABS.lectura.certCasos, LABS.lectura.cert, 4, 'por')
  },
  bioetica: (() => {
    /* pares que podrían discutirse como respuesta: no se ofrecen juntos */
    const ROCE = {actuar: ['representante', 'juez'], juez: ['actuar'], representante: ['actuar'], ip: ['negativa']};
    const distr = (r, via, n = 3) => mezcla(Object.keys(LABS.bioetica.vias).filter(k => k !== via && k !== 'publica' && !(ROCE[via] || []).includes(k)), r).slice(0, n).map(k => LABS.bioetica.vias[k]);
    return {
      pre: r => { const V = LABS.bioetica.vias; return {tipo: 'om', ...om(r, V.negativa, [V.actuar, V.representante, V.juez]), solA: [V.negativa], clave: [V.negativa]}; },
      caso: r => { const x = elige(r, LABS.bioetica.casos), L = viaLegal(x.c), V = LABS.bioetica.vias; return {tipo: 'om', ...om(r, V[L.via], distr(r, L.via)), a: [x.txt], solA: [x.txt, V[L.via], L.art], clave: [V[L.via]], data: {i: LABS.bioetica.casos.indexOf(x), via: L.via}}; },
      principio: r => deBanco(r, LABS.bioetica.princCasos, LABS.bioetica.principios),
      afirma: r => deAfirma(r, LABS.bioetica.afirma)
    };
  })(),
  seguridad: {
    pre: r => { const B = LABS.seguridad.barreras; return {tipo: 'om', ...om(r, B.forzosa, [B.lista, B.forma, B.cartel]), solA: [B.forzosa], clave: [B.forzosa]}; },
    residual: r => { const n = entre(r, 1000, 9000, 1000), e = entre(r, 40, 200, 20), p = elige(r, [40, 50, 60, 80, 90]), q = elige(r, [20, 25, 50, 70, 75]), v = residual(e, [p / 100, q / 100]); return {tipo: 'num', ok: redondea(v, 1), tolAbs: Math.max(0.6, v * 0.02), unidad: '', a: [n, e, p, q], solA: [n, e, p, q, num2(1 - p / 100), num2(1 - q / 100), nfr(v)], numeros: [v], data: {e, p, q}}; },
    tipo: r => deBanco(r, LABS.seguridad.tipoCasos, LABS.seguridad.tipos),
    factor: r => deBanco(r, LABS.seguridad.facCasos, LABS.seguridad.factores),
    sbar: r => deBanco(r, LABS.seguridad.sbarCasos, LABS.seguridad.sbar)
  }
};

/* turno del centro coordinador: seis avisos que caben en los recursos disponibles (2 SVA, 1 SVB, 1 equipo de primaria; el consejo no se agota) */
const DOTACION = {SVA: 2, SVB: 1, MED: 1, CON: 6};
function turno(seed) { const r = prng(seed), C = LABS.urg.casos, saca = (k, n) => mezcla(C.filter(x => x.r === k), r).slice(0, n); return mezcla([...saca('SVA', 2), ...saca('SVB', 1), ...saca('MED', 1), ...saca('CON', 2)], r).map(x => C.indexOf(x)); }

/* ── Simulacro con el formato de la guía: n preguntas de 4 opciones, todas distintas y repartidas entre los temas ── */
const PL_EXAMEN = () => Object.keys(PLANTILLAS).flatMap(l => PLANTILLAS[l].map(p => [l, p])).filter(([l, p]) => { const g = nuevoReto(l, p, 1); return g.tipo === 'om' && g.opc.length === 4; });
function generaExamen(seed, n = 40) {
  const r = prng(seed), pls = PL_EXAMEN(), labs = [...new Set(pls.map(x => x[0]))], vistos = new Set(), out = []; let i = 0, fallos = 0;
  while (out.length < n && fallos < 4000) {
    const l = labs[i % labs.length], mias = pls.filter(x => x[0] === l), [, p] = elige(r, mias), q = nuevoReto(l, p, Math.floor(r() * 4294967295)), k = l + p + JSON.stringify(q.a) + (q.a.length ? '' : JSON.stringify(q.opc[q.ok]));
    if (vistos.has(k)) { fallos++; if (fallos % 25 === 0) i++; continue; } vistos.add(k); out.push({lab: l, pl: p, seed: q.seed}); i++;
  }
  return mezcla(out, r);
}

/* reto completo a partir de laboratorio, plantilla y semilla */
function nuevoReto(lab, pl, seed) {
  const s = seed >>> 0, g = GEN[lab][pl](prng(s), s);
  return {id: `${lab}.${pl}#${s}`, lab, pl, seed: s, pre: pl === 'pre', tema: g.tema || TEMA_PL[lab][pl], tipo: g.tipo, a: g.a || [], opc: g.opc, ok: g.ok,
    tolAbs: g.tolAbs, tolRel: g.tolRel, unidad: g.unidad || '', pares: g.pares, orden: g.orden, pistaA: g.pistaA || g.a || [], solA: g.solA || g.a || [],
    clave: g.clave || [], numeros: g.numeros || [], data: g.data || {}};
}
/* corrección: el código decide; devuelve si es correcta y la puntuación con la penalización del programa (para el simulacro) */
function corrige(reto, resp) { const p = puntuaItem(reto, resp); return {ok: p === 1, p}; }

/* siguiente plantilla dentro de un laboratorio: primero las que tocan repaso (Leitner), luego la caja más baja y la más antigua;
   nunca la misma dos veces seguidas (práctica intercalada). Devuelve también el motivo, para enseñarlo. */
function eligePlantilla(lab, cajas, ultima, ahora = Date.now()) {
  const pls = PLANTILLAS[lab], est = pls.map((pl, i) => { const c = cajas[lab + '.' + pl]; return {pl, i, nueva: !c, toca: tocaRepasar(c, ahora), caja: c ? c.caja : 0, ts: c ? c.ts : 0}; });
  const cand = est.filter(e => e.pl !== ultima || pls.length === 1);
  cand.sort((a, b) => (b.toca - a.toca) || (a.caja - b.caja) || (a.ts - b.ts) || (a.i - b.i));
  const e = cand[0]; return {pl: e.pl, motivo: e.nueva ? 'nueva' : e.toca ? 'toca_repaso' : 'menor_caja'};
}
/* repasos pendientes en todos los laboratorios (plantillas ya vistas a las que les toca según su caja) */
const pendientesRepaso = (cajas, ahora = Date.now()) => Object.keys(cajas).filter(k => tocaRepasar(cajas[k], ahora)).sort((a, b) => cajas[a].caja - cajas[b].caja || cajas[a].ts - cajas[b].ts);

/* pre/post por laboratorio: pre = reto de predicción; post = primeros 3 retos de práctica. Solo cuentan los laboratorios con los dos. */
function prePost(labs) {
  const pares = Object.keys(labs || {}).map(k => labs[k]).filter(l => l && l.pre && l.post && l.post.length).map(l => ({pre: l.pre.ok ? 1 : 0, post: media(l.post.slice(0, 3).map(x => x.ok ? 1 : 0))}));
  if (!pares.length) return {n: 0, pre: null, post: null, g: null};
  const pre = media(pares.map(x => x.pre)), post = media(pares.map(x => x.post));
  return {n: pares.length, pre: redondea(pre * 100, 0), post: redondea(post * 100, 0), g: gananciaNorm(pre * 100, post * 100, 100)};
}

/* ── registro exportado y panel del profesorado ── */
const ESQUEMA = 'umh3645-registro';
const DICCIONARIO = [
  ['esquema', 'texto', 'Siempre «umh3645-registro»'], ['version', 'entero', 'Versión del formato'], ['app', 'texto', 'Identificador de la app (umh3645)'],
  ['pid', 'texto', 'Seudónimo aleatorio creado en el navegador; no identifica a la persona'], ['dia', 'fecha', 'Día de la exportación (AAAA-MM-DD), sin hora'], ['idioma', 'texto', 'Idioma de la interfaz (es, en, pt)'],
  ['eventos[].t', 'entero', 'Segundos desde el primer evento registrado'], ['eventos[].v', 'texto', 'Tipo: respuesta, pista, solucion, tutor, explicacion, experimento, examen'],
  ['eventos[].lab', 'texto', 'Laboratorio (urg, cadena, triaje, transporte, calidad, lectura, bioetica, seguridad)'], ['eventos[].pl', 'texto', 'Plantilla del reto (pre = predicción)'],
  ['eventos[].tema', 'texto', 'Tema del programa (A1–A5, I1–I2, B1–B2)'], ['eventos[].ok', 'lógico', 'Respuesta correcta (solo en «respuesta»)'], ['eventos[].pre', 'lógico', 'Es el reto de predicción (pre-test)'],
  ['eventos[].ms', 'entero', 'Milisegundos desde que se mostró el reto hasta la respuesta'], ['eventos[].pistas', 'entero', 'Pistas vistas antes de responder'],
  ['eventos[].conf', 'entero', 'Confianza declarada en la predicción (1 = poca, 3 = mucha)'], ['eventos[].conceptos', 'entero', 'Conceptos clave detectados en la explicación (no se exporta el texto salvo que la persona lo marque)'],
  ['eventos[].texto', 'texto', 'Solo si la persona lo autoriza: texto de su explicación'], ['eventos[].nota', 'número', 'Nota del simulacro sobre 10 (solo en «examen»)'], ['eventos[].n', 'entero', 'Preguntas del simulacro'], ['resumen.pre', 'número', '% de acierto en las predicciones (laboratorios con pre y post)'],
  ['resumen.post', 'número', '% de acierto en los 3 primeros retos de práctica de esos laboratorios'], ['resumen.g', 'número', 'Ganancia normalizada de Hake: (post − pre) / (100 − pre)'],
  ['resumen.dominio', 'objeto', 'Probabilidad de dominio (BKT con olvido) por tema al exportar']
];
function validaRegistro(j) { return !!(j && j.esquema === ESQUEMA && Array.isArray(j.eventos) && typeof j.pid === 'string'); }
const pearson = (x, y) => { const n = x.length; if (n < 3) return null; const mx = media(x), my = media(y); let sxy = 0, sx = 0, sy = 0; for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sx += (x[i] - mx) ** 2; sy += (y[i] - my) ** 2; } return sx && sy ? redondea(sxy / Math.sqrt(sx * sy), 2) : null; };
/* agrega los registros de varios estudiantes: dificultad (p) y discriminación (correlación ítem-resto) por plantilla, dominio por tema y propuestas */
function agrega(regs) {
  const ok = regs.filter(validaRegistro), por = {}, est = [];
  ok.forEach(j => { const resp = j.eventos.filter(e => e.v === 'respuesta'), m = {}; resp.forEach(e => { const k = e.lab + '.' + e.pl; (m[k] = m[k] || []).push(e.ok ? 1 : 0); }); est.push({m, todos: resp.map(e => e.ok ? 1 : 0)}); });
  const claves = [...new Set(est.flatMap(e => Object.keys(e.m)))].sort();
  claves.forEach(k => {
    const con = est.filter(e => e.m[k]), it = con.map(e => media(e.m[k])), resto = con.map(e => { const o = Object.keys(e.m).filter(x => x !== k).flatMap(x => e.m[x]); return o.length ? media(o) : null; });
    const v = it.map((x, i) => [x, resto[i]]).filter(x => x[1] !== null);
    por[k] = {n: con.length, intentos: con.reduce((s, e) => s + e.m[k].length, 0), p: con.length ? redondea(media(it), 2) : null, disc: pearson(v.map(x => x[0]), v.map(x => x[1]))};
  });
  const res = ok.map(j => j.resumen || {}), num = a => a.filter(x => typeof x === 'number');
  const dom = {}; ok.forEach(j => Object.entries((j.resumen || {}).dominio || {}).forEach(([t, p]) => (dom[t] = dom[t] || []).push(p)));
  const domM = {}; Object.keys(dom).sort().forEach(t => domM[t] = redondea(media(dom[t]), 2));
  const propuestas = [];
  Object.entries(por).forEach(([k, x]) => {
    if (x.n >= 3 && x.p !== null && x.p < 0.3) propuestas.push({tipo: 'dificil', k, v: x.p});
    if (x.n >= 5 && x.p !== null && x.p > 0.95) propuestas.push({tipo: 'facil', k, v: x.p});
    if (x.n >= 5 && x.disc !== null && x.disc < 0.1) propuestas.push({tipo: 'discrimina', k, v: x.disc});
  });
  Object.entries(domM).forEach(([t, p]) => { if (dom[t].length >= 3 && p < 0.4) propuestas.push({tipo: 'tema', k: t, v: p}); });
  const pre = num(res.map(x => x.pre)), post = num(res.map(x => x.post)), g = num(res.map(x => x.g));
  return {n: ok.length, descartados: regs.length - ok.length, pre: pre.length ? redondea(media(pre), 1) : null, post: post.length ? redondea(media(post), 1) : null,
    g: g.length ? redondea(media(g), 2) : null, nG: g.length, items: por, dominio: domM, propuestas};
}

/* ¿un labs.json cargado por el profesorado tiene la misma forma que el original? (mismas claves y textos en los tres idiomas) */
function validaLabs(nuevo, base = LABS) {
  const errores = [];
  const recorre = (a, b, ruta) => {
    if (errores.length > 20) return;
    if (b && typeof b === 'object' && !Array.isArray(b) && 'es' in b && typeof b.es === 'string') {
      ['es', 'en', 'pt'].forEach(l => { if (!a || typeof a[l] !== 'string' || !a[l].trim()) errores.push(ruta + '.' + l); });
      const hu = s => [...new Set(String(s).match(/\{\d+\}/g) || [])].sort().join();
      if (a && ['es', 'en', 'pt'].some(l => typeof a[l] === 'string' && a[l].trim() && hu(a[l]) !== hu(b.es))) errores.push(ruta + ' {n}'); return;
    }
    if (Array.isArray(b)) { if (!Array.isArray(a) || a.length !== b.length) { errores.push(ruta + '[]'); return; } b.forEach((x, i) => recorre(a[i], x, ruta + '[' + i + ']')); return; }
    if (b && typeof b === 'object') { if (!a || typeof a !== 'object') { errores.push(ruta); return; } Object.keys(b).forEach(k => recorre(a[k], b[k], ruta ? ruta + '.' + k : k)); return; }
    if (typeof a !== typeof b) errores.push(ruta);
  };
  recorre(nuevo, base, ''); return errores;
}

if (typeof module !== 'undefined') module.exports = {hashStr, mezcla, om, turno, DOTACION, generaExamen, PL_EXAMEN, PLANTILLAS, TEMA_PL, GEN, nuevoReto, corrige, eligePlantilla, pendientesRepaso, prePost, ESQUEMA, DICCIONARIO, validaRegistro, agrega, validaLabs, pearson};
