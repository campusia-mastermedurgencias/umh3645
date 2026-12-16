/* Pruebas del núcleo contra valores conocidos:  node tests/nucleo_test.cjs */
const N = require('../src/nucleo.js'); let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? '✓' : '✕', m); }, cerca = (a, b, t = 1e-6) => Math.abs(a - b) <= t;
ok(N.supervivencia({rcp: 0, desf: 0, sva: 0}) === 67 && cerca(67 - N.supervivencia({rcp: 1, desf: 1, sva: 1}), 5.5), 'Larsen: 67 % inicial y −5,5 puntos por minuto sin tratamiento (valor del artículo)');
ok(N.start({anda: true, respira: 'si', fr: 40}) === 'verde' && N.start({anda: false, respira: 'no'}) === 'negro' && N.start({anda: false, respira: 'abre', fr: 10}) === 'rojo', 'START: camina, no respira, respira al abrir');
ok(N.start({anda: false, respira: 'si', fr: 30, pulso: true, obedece: true}) === 'amarillo' && N.start({anda: false, respira: 'si', fr: 31, pulso: true, obedece: true}) === 'rojo', 'START: el límite es más de 30 por minuto');
ok(N.start({anda: false, respira: 'si', fr: 20, pulso: false, obedece: true}) === 'rojo' && N.start({anda: false, respira: 'si', fr: 20, pulso: true, obedece: false}) === 'rojo', 'START: sin pulso radial o sin obedecer');
let bien = true; for (let s = 1; s < 400; s++) { const r = N.prng(s); for (const c of N.COLORES_T) if (N.start(N.victima(r, c)) !== c) bien = false; } ok(bien, '1600 víctimas simuladas: su color coincide con el pedido');
const m = N.metricasTriaje(['rojo', 'rojo', 'amarillo', 'verde'], ['rojo', 'amarillo', 'rojo', 'verde']); ok(m.infra === 50 && m.sobre === 50 && m.bien === 2, 'infratriaje y sobretriaje');
/* Erlang C: con un servidor, Wq = ρ·s/(1−ρ) (M/M/1); con c = 2 y ρ = 0,5, P(espera) = 1/3 */
ok(cerca(N.erlangC(3, 10, 1).wq, 10) && cerca(N.erlangC(6, 10, 2).pEspera, 1 / 3), 'Erlang C frente a soluciones cerradas');
const sim = N.simulaUrgencias(5, {lam: 8, srv: 24, c: 4, pac: 1e9, dias: 1500}), t = N.erlangC(8, 24, 4).wq; ok(Math.abs(sim.media - t) / t < 0.1, `la simulación sin abandonos converge a Erlang C (${sim.media.toFixed(1)} frente a ${t.toFixed(1)} min)`);
ok(N.erlangC(12, 24, 4).wq === Infinity, 'ocupación ≥ 100 %: la espera no se estabiliza');
const e = N.efecto({a: 12, n1: 200, b: 24, n0: 200}); ok(cerca(e.rr, 0.5) && cerca(e.nnt, 16.6667, 1e-3) && cerca(e.lo, 0.2572, 1e-3) && cerca(e.hi, 0.9719, 1e-3), 'RR, NNT e IC del 95 % (método logarítmico)');
ok(N.rutas({cerca: 10, lejos: 35, dido: 60, tras: 30}).dif === 65, 'minutos ganados al ir directo'); ok(cerca(N.residual(100, [0.5, 0.2]), 40), 'barreras independientes');
const b = {edad: 'adulto', capaz: true, vital: false, rep: true, acepta: true, ip: false, publica: false}, v = x => N.viaLegal({...b, ...x}).via;
ok(v({}) === 'paciente' && v({vital: true, acepta: false}) === 'negativa' && v({capaz: false, vital: true, rep: false}) === 'actuar' && v({capaz: false, vital: true, ip: true}) === 'ip', 'Ley 41/2002: adulto');
ok(v({edad: '16', vital: true}) === 'representante' && v({edad: '16'}) === 'paciente' && v({edad: 'menor', capaz: false, vital: true, acepta: false}) === 'juez' && v({publica: true}) === 'publica', 'Ley 41/2002: menores, juez y salud pública');
ok(v({edad: 'menor', capaz: false, vital: true, rep: false}) === 'actuar' && v({capaz: false, rep: false}) === 'buscar', 'sin representante: actuar solo si hay riesgo inmediato');
const ev = N.bkt(0.2, true, 0.25); ok(ev > 0.2 && N.bkt(0.2, false, 0.25) < ev && N.conOlvido(0.9, 14) < 0.9, 'dominio: sube al acertar y baja con el tiempo');
const fi = N.filtraChivatazo('Piensa en el riesgo. La respuesta es soporte vital avanzado. ¿Qué harías tú?', ['Soporte vital avanzado']); ok(fi.quitadas === 1 && !/avanzado/.test(fi.texto), 'el filtro quita la frase que revela la respuesta');
console.log(f ? f + ' FALLOS' : 'Todo correcto'); process.exit(f ? 1 : 0);
