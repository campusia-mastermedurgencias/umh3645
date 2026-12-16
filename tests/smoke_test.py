"""Prueba de la interfaz de umh3645 con Chromium e IA simulada:  AXE=/ruta/axe.min.js python3 tests/smoke_test.py [carpeta_capturas]"""
import asyncio, json, os, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from forja_test import Harness
ROOT = pathlib.Path(__file__).resolve().parent.parent; CAP = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
AXE = pathlib.Path(os.environ.get('AXE', '/tmp/ax/node_modules/axe-core/axe.min.js')); LABS = ['urg', 'cadena', 'triaje', 'transporte', 'calidad', 'lectura', 'bioetica', 'seguridad']; ok = True
def check(n, c, x=''):
    global ok; ok &= bool(c); print('✓' if c else '✕', n, x if not c else '')
FUGA = ''
EXPL = {'transporte': 'El hospital cercano no tiene capacidad para el tratamiento definitivo y en ese primer hospital se pierde tiempo antes del segundo traslado.', 'calidad': 'Las llegadas son irregulares y sin margen de capacidad la cola crece; algunos pacientes abandonan sin ser vistos.', 'lectura': 'Un sesgo sistemático por falta de cegamiento exagera el efecto y hay que mirar el riesgo absoluto y el intervalo.'}
async def reply(prov, system, user, info): return ('t', 'Piensa en el riesgo inmediato. ' + FUGA + ' ¿Qué harías primero?')
async def axe(p, donde):
    await p.wait_for_timeout(600)                                         # fin de la transición de entrada
    if not AXE.exists(): return print('  (sin axe-core: accesibilidad no comprobada)')
    if not await p.evaluate("typeof axe!=='undefined'"): await p.evaluate(AXE.read_text())
    v = await p.evaluate("axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}).then(r=>r.violations.map(v=>v.id+': '+v.nodes.slice(0,3).map(n=>n.target.join(' ')+' '+(n.any[0]?.message||'')).join(' | ')))")
    check('accesibilidad AA: ' + donde, not v, '\n     ' + '\n     '.join(v))
async def main():
    global FUGA
    async with Harness(ROOT/'index.html', reply) as h:
        p = h.page; cap = lambda n: h.shot(str(CAP/(n + '.png'))) if CAP else asyncio.sleep(0)
        if CAP: CAP.mkdir(parents=True, exist_ok=True)
        check('CSP bloquea otros orígenes', await h.csp_bloquea()); check('español por defecto', await p.evaluate('LANG') == 'es'); check('no faltan traducciones', await h.faltan_traducciones() == [], str(await h.faltan_traducciones()))
        check('siete autores con ORCID', await p.locator('.fa-autor .fa-orcid').count() == 7); await cap('inicio'); await axe(p, 'inicio')
        await h.ctx.set_offline(True)                                   # todo lo que sigue, sin red
        for i, l in enumerate(LABS):
            await p.evaluate(f"go(hubDe('{l}'))"); check(f'{l}: simulador bloqueado hasta predecir', await p.locator(f'#sim-{l} .fa-velo').count() == 1)
            await p.locator(f'#reto-{l} [data-r]').first.click(); await p.click(f'#reto-{l} [data-conf="2"]'); await p.click(f'#reto-{l} [data-act=predice]')
            S = f'#sim-{l} '
            if l == 'urg':
                await p.evaluate("(()=>{const T=turno(hashStr(S.pid+'|turno|1'));T.forEach((c,i)=>{const s=$('uS'+i);s.value=LABS.urg.casos[c].r;s.dispatchEvent(new Event('change'))})})()"); await p.click('#uOk'); check('urg: reparto perfecto 6/6', '6/6' in await p.inner_text('#uOut'))
            elif l == 'triaje':
                await p.evaluate("(()=>{const V=accidente(hashStr(S.pid+'|acc|1'));V.forEach((v,i)=>document.querySelector(`#sim-triaje [data-v=\"${i}\"][data-c=\"${start(v)}\"]`).click())})()"); check('triaje: 12/12 siguiendo START', '12/12' in await p.inner_text('#tOut'))
            elif l == 'bioetica':
                await p.click(S + '[data-k=capaz][data-v="0"]'); await p.click(S + '[data-k=vital][data-v="1"]'); check('bioética: inconsciente en riesgo → art. 9.2.b', '9.2.b' in await p.inner_text(S + '.fa-via')); await p.click(S + '[data-k=edad][data-v="16"]'); await p.click(S + '[data-k=edad][data-v=menor]'); check('bioética: menor con riesgo y representante → art. 9.3.c', '9.3.c' in await p.inner_text(S + '.fa-via'))
            elif l == 'seguridad':
                for b in ('forzosa', 'doble', 'cartel'): await p.check(S + f'[data-b={b}]')
                check('seguridad: 100·0,1·0,7·0,95 = 6,65 y tope de tres', '6,' in await p.inner_text('#sOut .fa-read') and await p.is_disabled(S + '[data-b=lista]'))
            elif l == 'lectura': await p.check(S + '[data-def=ciego]'); await p.click('#b-lectura'); check('lectura: RR e intervalo', 'IC del 95' in await p.inner_text('#lOut') or 'IC DEL 95' in await p.inner_text('#lOut'))
            elif l == 'cadena': await p.click(S + '[data-esc="1,4,12"]'); check('cadena: 67−2,3−4,4−25,2 = 35,1 %', '35,1 %' in await p.inner_text('#cOut'))
            else: await p.locator(S + 'input[type=range]').first.press('ArrowRight')
            await cap(f'lab{i+1}_{l}'); await axe(p, l + ' (simulador)')
            await p.click(f'#reto-{l} [data-act=comprobado]'); await p.fill(f'#expl-{l}', EXPL.get(l, 'Porque hay riesgo inmediato y cada minuto de tiempo cuenta, el sistema y los recursos deben ajustarse.')); await p.click(f'#reto-{l} [data-act=guardaExpl]')
            check(f'{l}: detecta conceptos', await p.locator(f'#exc-{l} .fa-chip.ok').count() >= 1); await p.click(f'#reto-{l} [data-act=aPractica]')
            for k in range(6):                                          # acierta seis retos
                tipo, sol = await p.evaluate(f"[lab('{l}').cur.reto.tipo, lab('{l}').cur.reto.ok]")
                if tipo == 'num': await p.fill(f'#num-{l}', str(sol).replace('.', ','))
                else: await p.click(f'#reto-{l} [data-r="{str(sol).lower()}"]')
                await p.click(f'#reto-{l} [data-act=responde]')
                if not await p.locator(f'#reto-{l} .fa-fb.ok').count(): check(f'{l}: reto {k} aceptado', False)
                if k < 5: await p.click(f'#reto-{l} [data-act=siguiente]')
            await axe(p, l + ' (práctica)')
        check('48 retos acertados y laboratorios completados', await p.evaluate('hechas().length') == 8)
        # examen
        await p.evaluate('go(HEX)'); await p.click('#exIni'); await cap('examen'); await axe(p, 'examen')
        for i in range(40):
            okk = await p.evaluate("preguntaEx(S.examen.qs[S.examen.resp.length]).ok")
            if i < 20: await p.click(f'[data-ex="{okk}"]'); await p.click('#exOk')
            elif i < 30: await p.click(f'[data-ex="{(okk+1)%4}"]'); await p.click('#exOk')
            else: await p.click('#exBl')
            if i == 10: await p.reload(); await p.wait_for_timeout(500); await p.evaluate('go(HEX)'); check('el examen continúa tras recargar', await p.evaluate('S.examen.resp.length') == 11)
        check('nota: 20 bien, 10 mal, 10 en blanco = 4,375', '4,38' in await p.inner_text('#exNota') or '4,37' in await p.inner_text('#exNota'), await p.inner_text('#exNota')); await cap('nota'); await axe(p, 'nota')
        for n, i in (('ruta', 1), ('progreso', 2), ('profesorado', 'HPROF')): await p.evaluate(f'go({i})'); await cap(n); await axe(p, n)
        await h.ctx.set_offline(False)
        # tutor: la IA intenta revelar la respuesta
        await p.evaluate("localStorage.setItem('ia_openai_key','sk-test');localStorage.setItem(APP+'_prov','openai');const L0=lab('urg');L0.cur={reto:nuevoReto('urg','recurso',77),motivo:'nueva',shown:Date.now(),pistas:0,resp:null,res:null};go(hubDe('urg'))")
        FUGA = 'La respuesta es ' + await p.evaluate("okTxt(lab('urg').cur.reto)") + '.'
        await p.fill('#tin-urg', 'No sé, mi correo es ana@umh.es'); await p.click('#tutor-urg [data-tut=envia]'); await p.wait_for_selector('#mEnvio.on'); await p.check('#envioOk'); await p.click('#envioSi'); await h.esp("S.tutor.urg&&S.tutor.urg.msgs.length===2")
        tx = await p.inner_text('#tmsgs-urg'); check('el código quita la frase que revela la respuesta', 'La respuesta es' not in tx and 'riesgo inmediato' in tx, tx); check('el correo sale enmascarado', 'ana@umh.es' not in h.seen[-1]['user']); check('el tutor tiene prohibido orientar casos reales', 'paciente real' in h.seen[-1]['system'])
        # idiomas: todas las pantallas
        for l in ('en', 'pt', 'es'):
            await h.idioma(l); mal = []
            for i in range(await p.evaluate('HPROF') + 1):
                await p.evaluate(f'go({i})'); tx = await p.evaluate("document.querySelector('.screen.on').innerText")
                if 'undefined' in tx or '[object' in tx or 'NaN' in tx: mal.append(i)
                if l == 'en' and any(w in tx for w in (' paciente', ' víctima', 'Laboratorio', 'Siguiente')): mal.append((i, [w for w in (' paciente', ' víctima', 'Laboratorio', 'Siguiente') if w in tx]))
            check(f'todas las pantallas en {l}', not mal, str(mal)); check(f'sin huecos de traducción ({l})', await h.faltan_traducciones() == [])
        await h.idioma('en'); await p.evaluate("go(hubDe('bioetica'))"); await cap('en_bioetica'); await h.idioma('es')
        # móvil
        await p.set_viewport_size({'width': 375, 'height': 800}); mal = []
        for i in range(await p.evaluate('HPROF') + 1):
            await p.evaluate(f'go({i})'); w = await p.evaluate('document.documentElement.scrollWidth')
            if w > 376: mal.append((i, w))
            if i in (0, 3, 5, 9): await cap(f'movil_{i}')
        check('sin desborde en móvil (375 px)', not mal, str(mal))
        await p.evaluate("S.labs={};guarda();go(0)"); await p.click('#btnEjemplo'); await p.wait_for_timeout(500); check('ejemplo de demostración', await p.evaluate('MODO_DEMO'))
        check('sin errores de página', not h.errors, str(h.errors[:5]))
        cdp = await h.ctx.new_cdp_session(p); await cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4}); await p.reload(); t = await p.evaluate("performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd"); check(f'gama baja (CPU ×4): lista en {t/1000:.1f} s', t < 3000)
    print('TODO CORRECTO' if ok else 'HAY FALLOS'); sys.exit(0 if ok else 1)
asyncio.run(main())
