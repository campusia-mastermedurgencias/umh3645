# umh3645 · Ámbitos, bases bioéticas y seguridad del paciente en Medicina de Urgencias-Emergencias

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25466118.svg)](https://doi.org/10.5281/zenodo.25466118)

Ocho laboratorios interactivos y un simulacro de examen para la asignatura 3645 del Máster Universitario en Medicina de Urgencias-Emergencias (UMH). Un solo fichero (`index.html`) que funciona en el navegador, sin cuenta y sin clave de IA. En español, inglés y portugués.

**Usar la app:** https://campusia-mastermedurgencias.github.io/umh3645/

> **Para aprender, no para atender.** Los casos son ficticios y los modelos, simplificaciones docentes. No sirve para decidir sobre pacientes reales ni debe contener datos de pacientes. Es una iniciativa de innovación docente, no una web oficial del máster.

## Qué hace

Cada laboratorio sigue el mismo ciclo: **predice**, **experimenta**, **explica** y **practica** con retos que genera y corrige el código.

| Laboratorio | Simulador | Fuente |
|---|---|---|
| Urgencia o emergencia | Reparto de recursos entre seis avisos | Propuesta docente |
| Cadena de supervivencia | Minutos hasta cada intervención | Larsen et al., 1993; ERC 2025 |
| Triaje | Doce víctimas con START; infratriaje y sobretriaje | Benson 1996; Kahn 2009; Manchester en Soler 2010 |
| Transporte sanitario | Directo o con parada; clases y dotación | Real Decreto 836/2012, modificado en 2024 |
| Calidad del servicio | Cola de urgencias y sus indicadores | Erlang C; Donabedian 1988; Soler 2010 |
| Lectura crítica | Ensayo simulado con sesgos | RoB 2; GRADE; Cook y Sackett 1995 |
| Bioética y ley | Camino legal del consentimiento | Ley 41/2002 (consultada en diciembre de 2026) |
| Seguridad del paciente | Barreras frente a un error de medicación | Reason 2000; Vincent 2000; OMS; RCA2 |

El **simulacro** sigue las reglas de la guía: 40 preguntas de cuatro opciones, −0,25 por fallo, en orden y sin volver atrás. No es el examen oficial ni usa sus preguntas.

## Contenido y revisión

Los tres resultados de aprendizaje son los literales de la guía de la UMH (curso 2026-27). **Temas, casos, retos, pistas y textos son propuestas pendientes de revisión por el profesorado.** El panel del profesorado permite descargar `labs.json`, corregirlo y volver a cargarlo.

## IA y privacidad

La IA es opcional. Con la clave del estudiante se activa un tutor socrático inspirado en Kestin et al. (2025, doi:10.1038/s41598-025-97652-6); el código elimina las frases que revelan la respuesta. Todo se guarda en el navegador. Solo con el tutor sale hacia el proveedor el reto y lo que se escribe, con los datos personales enmascarados y tras un aviso.

## Límites

- El modelo de Larsen es de 1993 y solo vale para paradas en fibrilación ventricular.
- Las eficacias de las barreras y los factores de sesgo son valores docentes, no medidos.
- El esquema legal resume la Ley 41/2002 y no sustituye al asesoramiento jurídico.
- No se ha probado con estudiantes ni con claves de IA reales.

## Desarrollo

```bash
python3 build.py
node tests/nucleo_test.cjs && node tests/retos_test.cjs
python3 tests/smoke_test.py      # necesita Playwright; axe-core opcional
```

## Autoría

- Fernando Borrás Rocher ([0000-0002-5519-4573](https://orcid.org/0000-0002-5519-4573)), Universidad Miguel Hernández de Elche
- Pedro Zapater Hernández ([0000-0001-7927-858X](https://orcid.org/0000-0001-7927-858X)), Universidad Miguel Hernández de Elche
- Cecilia Magdalena Egoavil Rojas ([0000-0003-0166-4901](https://orcid.org/0000-0003-0166-4901)), Universidad Miguel Hernández de Elche
- Ana Carolina Londoño Ramírez ([0000-0002-3702-3789](https://orcid.org/0000-0002-3702-3789)), Universidad Miguel Hernández de Elche
- Aarón Gutiérrez Pastor ([0000-0002-0246-8710](https://orcid.org/0000-0002-0246-8710)), Universidad Miguel Hernández de Elche
- Concepción Carratalá-Munuera ([0000-0002-1303-6294](https://orcid.org/0000-0002-1303-6294)), Universidad Miguel Hernández de Elche
- Isidro Aguado Sempere ([0000-0003-4625-122X](https://orcid.org/0000-0003-4625-122X)), Universidad Miguel Hernández de Elche (profesorado externo)

## Investigación

La app no produce por sí sola evidencia publicable. Para publicar resultados hacen falta la aprobación del OEP de la UMH, consentimiento informado y, idealmente, un prerregistro en OSF.

## Licencia

MIT. Véase `LICENSE`.
