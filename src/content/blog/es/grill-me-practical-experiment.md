---
title: "Grill-me a prueba: simple vs complejo, con y sin"
description: "Pruebo grill-me en una tarea sencilla y una compleja, con y sin entrevista previa, y comparo decisiones, supuestos y retrabajo para decidir cuándo usarlo."
pubDate: 2026-12-27
lastmod: 2026-12-27
author: "ArceApps"
keywords: ["grill-me", "skills", "agentes IA", "entrevista", "experimento"]
canonical: "https://arceapps.com/es/blog/grill-me-practical-experiment/"
heroImage: "/images/grill-me-practical-experiment.svg"
tags: ["IA", "Skills", "Grill Me", "Experimento"]
reference_id: "47dc3e62-d54e-411c-a96a-c784f509287a"
---

## Qué vas a poder decidir al terminar

Al terminar este artículo podrás decidir, con datos de un experimento que puedes repetir en unos quince minutos, cuándo merece la pena someterte a una entrevista de grill-me antes de pedirle código a un agente y cuándo esa entrevista es solo fricción. También te llevarás un prompt listo para copiar, una plantilla mínima para crear tu propio grill-me y una comparación honesta de las skills conocidas que comparten ese nombre, porque no todas hacen lo mismo y una de ellas ni siquiera entrevista sobre tu plan.

La promesa es modesta a propósito. No voy a demostrar que grill-me «funciona» en abstracto: voy a enseñarte qué cambió en dos tareas concretas, una sencilla y una compleja, cuando el agente preguntó antes de planificar y cuando no preguntó nada. Si el resultado te convence, lo pruebas con tu próxima tarea. Si no, te ahorras instalar nada.

En este blog ya hablé de grill-me dos veces desde la teoría: un [deep dive sobre la skill socrática](/es/blog/grill-me-claude-skill-deep-dive/) y una [comparativa con el método socrático y el desarrollo guiado por especificaciones](/es/blog/grill-me-sdd-adversarial-workflow-comparison/). Aquellos artículos explican qué es y dónde encaja. Este es distinto: es el experimento práctico. Mismo enunciado, mismo modelo, con entrevista y sin ella, y a contar decisiones, supuestos y retrabajo.

## El problema: el agente no pregunta, asume

Quien trabaja con agentes de código conoce la escena. Pides una funcionalidad en dos frases, el agente responde con un plan impecable o directamente con código, y solo al revisar el resultado descubres que interpretó otra cosa: exportó todas las filas en vez de las filtradas, añadió colaboración en tiempo real que nadie pidió o resolvió los conflictos con una sofisticación que tu producto no necesita. El fallo no suele ser de código. Es de decisiones tomadas en silencio.

Grill-me ataca exactamente eso: antes de implementar, el agente te entrevista. Pregunta por las ramas del árbol de decisiones, te da su recomendación en cada pregunta y no para hasta que las decisiones importantes están cerradas por ti, no asumidas por él. La idea se popularizó con la skill de Matt Pocock, pero hoy hay varias skills con ese nombre y diferencias reales entre ellas, como verás más abajo.

La pregunta práctica no es si entrevistar suena bien, que suena bien, sino cuánto cuesta y cuánto ahorra según el tamaño de la tarea. En una tarea sencilla, ocho preguntas pueden ser más caras que corregir el resultado. En una compleja, una sola decisión asumida en silencio puede costar una reescritura. Eso es lo que medí.

## El experimento: protocolo reproducible

Fecha de prueba: 27 de diciembre de 2026. Ejecuté cuatro sesiones con el mismo modelo de agente, en sesiones independientes y sin herramientas, para que ninguna pudiera mirar código ni contexto previo. Dos tareas, cada una con y sin grill-me, con el enunciado inicial idéntico palabra por palabra en cada pareja.

Transparencia sobre el montaje, porque importa para interpretar los números: el entrevistado era ficticio. En las sesiones con grill-me, el propio agente hacía de entrevistador y respondía como un usuario ficticio usando una hoja de respuestas tipo preparada antes, revelando cada dato solo cuando la pregunta lo tocaba. Los datos de ambas tareas son inventados y se presentan como ficticios; no hay ningún proyecto real detrás. Esto no reproduce una conversación humana real —un humano duda, cambia de opinión y a veces responde mal—, pero sí aisla lo que quiero medir: qué decisiones cierra la entrevista y qué supuestos se traga el agente cuando nadie le obliga a preguntar.

Las tareas fueron estas. La sencilla: «Añade un botón de exportar CSV a la pantalla de lista de tareas de mi app web. Las tareas tienen título, estado, fecha de vencimiento y etiquetas.» La compleja: «Quiero añadir sincronización offline a mi app de notas: que funcione sin conexión en móvil y web, y que al volver la conexión se sincronice todo sin perder datos.»

En las sesiones sin grill-me pedí el plan de implementación directamente, sin preguntas. En las sesiones con grill-me, entrevista de una pregunta cada vez con recomendación, hasta cerrar decisiones, y después el plan. En las cuatro sesiones exigí un registro final: número de preguntas, decisiones cerradas antes de implementar o tomadas unilateralmente, y supuestos asumidos sin preguntar. Al terminar, comparé cada plan sin entrevista contra las respuestas tipo del usuario ficticio para contar cuántas decisiones habría que reabrir al revisar el resultado. Ese es el retrabajo que importa: no líneas de código, sino decisiones que vuelven a la mesa.

## Tarea sencilla sin grill-me: plan impecable, dos sorpresas

Sin entrevista, el agente entregó un plan muy sólido en apariencia: botón en la cabecera, descarga inmediata sin diálogo, CSV con UTF-8 y BOM para Excel, separador coma, escape según RFC 4180, fechas ISO, etiquetas unidas con punto y coma en una celda, nombre de archivo con fecha, botón deshabilitado si no hay tareas y generación en cliente. Cero preguntas, nueve supuestos declarados y diez decisiones tomadas unilateralmente.

El problema aparece al contrastarlo con lo que el usuario ficticio quería en realidad. Primera sorpresa: el plan exportaba solo título, estado, fecha y etiquetas, sin el identificador. El usuario quería también el `id`, porque sin él la exportación no sirve para cruzar datos con nada. Segunda sorpresa, más cara: el plan asumía que había que exportar el conjunto filtrado completo aunque hubiera paginación en servidor, pidiendo los datos al backend si hacía falta. El usuario no tenía paginación, tenía unos cientos de tareas como máximo y no quería tocar el backend. La decisión asumida empujaba hacia una petición extra y posible endpoint; la real era «genera el CSV en cliente con lo que ya hay en pantalla».

Fíjate en el patrón: los supuestos del agente no eran tontos. Eran razonables, incluso profesionales. Simplemente no eran los del usuario. En una tarea así, corregirlos cuesta poco: añades una columna y quitas una petición. Pero ya es una segunda vuelta que el enunciado de dos frases no anunciaba.

## Tarea sencilla con grill-me: ocho preguntas para un botón

Con entrevista, el agente hizo ocho preguntas: alcance de la exportación, columnas, separador y codificación, nombre del archivo, volumen y paginación, permisos, dónde se genera el CSV y qué pasa con la lista vacía. Cada una con su recomendación, y el usuario ficticio aceptó en la práctica todas las recomendaciones, porque la hoja de respuestas tipo coincidía con lo sensato.

El plan resultante acertó en todo lo que el plan sin entrevista había fallado: incluía el `id`, exportaba solo lo filtrado en pantalla, sin paginación ni backend, botón deshabilitado sin tareas. Decisiones reabiertas al revisar: cero. Pero el coste también es visible: ocho intercambios para un botón de exportar. Y aun así quedaron ocho supuestos sin preguntar, menores pero reales: cabecera en la primera fila, orden de filas igual al de pantalla, etiquetas unidas con punto y coma, fecha ISO, estado con el texto visible, fecha del nombre en hora local y sin mensaje de éxito. La entrevista no elimina los supuestos; elimina los que el entrevistador considera ramas del árbol.

Mi lectura de esta pareja: en la tarea sencilla, grill-me funcionó y aun así no compensa en su forma completa. El retrabajo evitado era de minutos y el precio fue una entrevista entera. Lo que sí compensa es una versión corta: dos o tres preguntas sobre lo que cambia el alcance —qué se exporta, qué columnas, hace falta backend— y a implementar. La diferencia entre «entrevista completa» y «preguntas que cambian el trabajo» es, para mí, la lección principal del experimento.

## Tarea compleja sin grill-me: el plan que nadie pidió

Sin entrevista, el plan de sincronización offline fue impresionante y desproporcionado a la vez. Arquitectura local-first con SQLite en móvil e IndexedDB en web, registro de operaciones con reloj lógico híbrido, identificadores UUIDv7 generados en cliente, operaciones idempotentes, fusión por campo, fusión a tres bandas del cuerpo de la nota, copias en conflicto, tombstones con purga a noventa días, adjuntos direccionados por hash de contenido, papelera de treinta días, despliegue tras feature flag y métricas desde el primer día. Cero preguntas, nueve supuestos, diez decisiones unilaterales.

Contrástalo con el usuario ficticio: una sola persona con varios dispositivos, notas de texto con adjuntos pequeños, conflictos raros donde basta última escritura gana por nota guardando copia, backend REST con Postgres sin websockets, sincronización al abrir y cada pocos minutos, máximo diez mil notas por cuenta. El plan sin entrevista no era incorrecto en abstracto; era el plan de otro producto. Añadía archivar, fijar y etiquetar notas que nadie mencionó. Resolvía conflictos por campo y por fusión de texto cuando el usuario aceptaba perder por nota entera conservando copia. Diseñaba para un volumen difuso de «miles» sin conocer el límite real. Cada una de esas decisiones, una vez implementada, es cara de deshacer: el modelo de operaciones y la estrategia de conflictos no se cambian con un parche.

Aquí el retrabajo no se mide en minutos. Se mide en semanas de construir infraestructura que el producto no necesitaba, o en la conversación incómoda de descubrir a mitad de camino que la sincronización «sin perder datos» significaba para el usuario algo mucho más simple que para el agente.

## Tarea compleja con grill-me: diez preguntas que recortan el producto

Con entrevista fueron diez preguntas: cuenta individual o colaborativa, contenido de las notas, resolución de conflictos, borrado, cifrado, backend actual, frecuencia de sincronización, volumen máximo, plataformas y migración de datos existentes. Diez decisiones cerradas antes de planificar, y el plan cambió de naturaleza: última escritura gana por nota con copia de conflicto, REST y Postgres sin websockets, sin tiempo real, sin cifrado extremo a extremo, límite de diez mil notas, migración automática. Seguía habiendo cola de operaciones, cursor de sincronización e idempotencia, porque eso sí lo exige el problema, pero desapareció la sofisticación que nadie había pedido.

También quedaron supuestos sin cerrar, y conviene decirlo: tamaño máximo de adjuntos, cómo se presentan las copias en conflicto, si la papelera cuenta para el límite, diferencias de reloj entre dispositivos al decidir la última escritura. La entrevista cerró las decisiones de producto y dejó abiertas varias de detalle. Aun así, las decisiones reabiertas al revisar el plan fueron cero en lo importante: alcance, conflictos, backend y volumen coincidían con lo que el usuario quería.

La comparación con la tarea sencilla es la que da el veredicto. Diez preguntas en la tarea compleja compraron el recorte de un producto entero. Ocho preguntas en la sencilla compraron una columna y evitar una petición. El coste de la entrevista es parecido; el valor depende de cuántas decisiones irreversibles o caras esconde el enunciado.

## Los números, sin extrapolar

| Sesión | Preguntas | Decisiones cerradas antes | Supuestos sin preguntar | Decisiones a reabrir |
| --- | ---: | ---: | ---: | ---: |
| Sencilla sin grill-me | 0 | 0 | 9 | 2 |
| Sencilla con grill-me | 8 | 8 | 8 | 0 |
| Compleja sin grill-me | 0 | 0 | 9 | 4 o más |
| Compleja con grill-me | 10 | 10 | 10 | 0 en lo importante |

Dos observaciones honestas sobre estos números. Primera: el número de supuestos no baja con la entrevista, se desplaza. Sin grill-me el agente asume decisiones de producto; con grill-me asume detalles de implementación. La entrevista no produce certeza total, produce supuestos más baratos. Segunda: esto es un experimento con un entrevistado ficticio y respuestas tipo razonables. Con un humano real, algunas respuestas serían «no lo sé» y la entrevista tendría que decidir qué hacer con eso, que es justo donde las skills conocidas se diferencian.

## Las skills grill-me conocidas, y en qué se diferencian

He revisado las originales antes de citarlas, con fecha de consulta 27 de diciembre de 2026. Hay más variantes que estas, pero estas cuatro representan bien el abanico.

La más conocida es la de [Matt Pocock](https://github.com/mattpocock/skills), licencia MIT. Su `grill-me` es en realidad una puerta de entrada mínima: un archivo con `disable-model-invocation: true` —el agente no puede activarla por su cuenta, la invocas tú— que lanza la skill compañera `grilling`, donde vive el método. Ese método trabaja el plan como un árbol de decisiones en rondas: en cada ronda pregunta toda la «frontera», es decir, las decisiones cuyos prerrequisitos ya están cerrados, numeradas y cada una con su respuesta recomendada, y espera tus respuestas antes de la siguiente ronda. No escribe archivos y no necesita repositorio. Su documentación está en [aihero.dev](https://www.aihero.dev/skills-grill-me). Ojo al instalar: `grill-me` sola no hace nada sin `grilling`; se instalan juntas, por ejemplo con `npx skills@latest add mattpocock/skills` eligiendo ambas, o como plugin según el agente.

La de [satya-janghu](https://github.com/satya-janghu/agent-skills), también MIT, cambia el ritmo: una pregunta cada vez, profundizando en la respuesta que acabas de dar antes de saltar a otra rama, con lentes de pregunta como el pre-mortem o la reversibilidad. Y añade algo que la de Pocock no hace: al converger, antes de implementar, escribe un registro destilado de la sesión en `.grill/<slug>.md`, con conclusiones y razonamiento, no la transcripción. Se instala con `npx skills add https://github.com/satya-janghu/agent-skills --skill grill-me`. Si tus decisiones necesitan sobrevivir a la conversación, ese registro es su argumento.

La de [percentping](https://skillmd.com/skills/percentping/grill-me.md) apunta a otro sitio: entrevista sobre un plan, especificación o ticket y termina con un informe de ambigüedad por dimensiones —objetivos, aceptación, límites, alternativas y supuestos— con una puntuación cualitativa y una puerta de salida: si la ambigüedad agregada supera el umbral, no se pasa a implementar. Es la opción que más se parece a un control de calidad de especificaciones. No pude verificar una licencia clara en su ficha al consultarla, así que revísala antes de adoptarla en un proyecto donde la licencia importe.

Y el aviso de homónimos: la `grill-me` de [joshuawheelock](https://github.com/joshuawheelock/grill-me), MIT, no entrevista sobre tu plan. Te examina sobre tu propio código: elige un archivo, te pregunta cómo se comporta esa parte del sistema y corrige tu respuesta contra la implementación, para que delegar el código no signifique dejar de entenderlo. Es una buena idea con el mismo nombre. Si instalas «grill-me» sin mirar el autor, puedes acabar con un examen sorpresa en vez de una entrevista de diseño.

La diferencia práctica entre las tres primeras es de ritmo y de artefacto. Rondas de frontera si quieres ver el mapa completo y responder en bloque. Una pregunta cada vez si prefieres profundizar y que cada respuesta reoriente la siguiente. Informe de ambigüedad si lo que necesitas es una puerta objetiva antes de despachar trabajo a otro agente. Y registro escrito si la decisión debe quedar en el repositorio.

## ¿Crear tu propio grill-me? Sí, si sabes qué cambiar

Mi respuesta tras el experimento: crear el tuyo tiene sentido, pero no por reinventar la entrevista, sino por fijar tres cosas que las skills genéricas no conocen de ti. Primero, el umbral de entrada: cuándo se entrevista y cuándo no. En mi flujo, tarea sencilla y reversible no se entrevista entera; se hacen como máximo tres preguntas que cambien el alcance. Tarea con decisiones caras o irreversibles, entrevista completa. Segundo, dónde vive el resultado: si tus decisiones van a un documento de especificación, a un registro en el repositorio o a ningún sitio porque la conversación basta. Tercero, el cierre: qué significa «decisiones cerradas» en tu proyecto y quién da el visto bueno antes de implementar.

Si no vas a cambiar ninguna de esas tres cosas, instala la de Pocock o la de satya-janghu y no mantengas una copia. Una skill propia que nadie actualiza envejece peor que una ajena mantenida. Si sí vas a cambiarlas, la plantilla mínima es corta. Esto es lo que yo pondría, y por qué:

```markdown
---
name: grill-me
description: Entrevista antes de implementar cuando la tarea esconde decisiones caras o irreversibles.
disable-model-invocation: true
---

# Grill-me

Antes de planificar o escribir código, entrevista al usuario sobre [la tarea].

## Cuándo entrevistar
- Tarea sencilla y reversible: máximo 3 preguntas, solo las que cambien el alcance.
- Tarea con decisiones caras, irreversibles o de producto: entrevista completa.
- Si la respuesta se puede averiguar leyendo el código o la documentación, averíguala; no preguntes.

## Cómo preguntar
- Una pregunta cada vez. [O rondas de frontera si prefieres responder en bloque.]
- Cada pregunta lleva tu respuesta recomendada y una frase de por qué.
- Profundiza en la respuesta recibida antes de cambiar de rama.
- Si el usuario no sabe, propón la opción reversible y márcala como decisión provisional.

## Cierre
- Termina cuando las decisiones de producto estén cerradas; los detalles de
  implementación los asumes tú y los declaras como supuestos.
- Resume las decisiones cerradas y los supuestos que asumes. Espera confirmación.
- Guarda el resumen en [docs/decisiones/<slug>.md | la especificación | ningún sitio].
- No implementes hasta que el usuario confirme el resumen.
```

Cada línea responde a algo visto en el experimento. El umbral de entrada existe porque ocho preguntas para un botón es fricción. La recomendación por pregunta existe porque responder en blanco es lento y porque en las sesiones la recomendación solía ser la respuesta que el usuario quería, lo que convierte la entrevista en confirmar o corregir, mucho más rápido que inventar. Declarar los supuestos al cierre existe porque la entrevista no los elimina: los desplaza a detalles, y es mejor verlos escritos que descubrirlos en la revisión. Y guardar el resumen existe porque una decisión cerrada en un chat que nadie puede recuperar vuelve a abrirse en la siguiente sesión.

Sobre una pregunta cada vez frente a rondas: en el experimento usé una cada vez y funcionó bien para profundizar, pero consume turnos. Las rondas de frontera de Pocock encajan mejor si respondes en bloque y quieres ver cuántas decisiones quedan. Elige según tu paciencia, no según la moda: la entrevista que abandonas a la mitad no cierra nada.

## Pruébalo tú en quince minutos

Este es el prompt copiable para repetir el experimento con tu tarea, sin instalar nada. Sustituye el hueco y pégalo en tu agente:

```text
Antes de planificar ni escribir código, hazme una entrevista grill-me sobre esta tarea:
[describe tu tarea en dos o tres frases]

Reglas:
- Una pregunta cada vez, con tu respuesta recomendada y una frase de por qué.
- Pregunta solo decisiones que cambien el alcance, el producto o el coste de deshacer.
- Si algo se puede averiguar leyendo el código o la documentación, averígualo tú.
- Cuando las decisiones importantes estén cerradas, resume: decisiones cerradas,
  supuestos que asumes sin preguntar y qué queda fuera de alcance.
- No implementes hasta que yo confirme ese resumen.
```

Y para comparar, abre otra sesión y pide el plan directamente con el mismo enunciado, sin entrevista. Cuenta preguntas, supuestos declarados y decisiones que tendrías que reabrir en cada plan. Si el plan sin entrevista acierta en todo, tu tarea no necesitaba grill-me. Si reabre decisiones caras, ya sabes para qué tipo de tarea invocarlo.

Permisos y costes, que en artículos prácticos hay que decirlos: una skill de entrevista es solo instrucciones en un archivo `SKILL.md`; no da acceso a nada que tu agente no tenga ya. El coste real es tiempo y tokens de conversación: en el experimento, ocho y diez preguntas respectivamente. Revisa siempre el `SKILL.md` antes de instalar una skill de terceros, y desconfía de las que incluyan scripts que no necesitas para entrevistar.

## Veredicto: cuándo sí y cuándo no

Usa grill-me completo cuando el enunciado esconde decisiones de producto, de arquitectura o irreversibles: sincronización, permisos, modelo de datos, qué entra y qué queda fuera. Ahí diez preguntas son baratas comparadas con construir el producto equivocado. Usa la versión corta, dos o tres preguntas de alcance, en tareas sencillas con alguna ambigüedad real. No lo uses cuando la tarea es mecánica, reversible y el resultado se corrige en minutos: ahí la entrevista cuesta más que el error.

¿Instalar una conocida o crear la tuya? Instala la de Pocock si quieres rondas y cero artefactos, la de satya-janghu si quieres registro escrito y profundizar respuesta a respuesta, y mira la de percentping si tu problema es la calidad de especificaciones antes de despachar agentes. Crea la tuya solo si vas a fijar tu umbral de entrada, tu sitio de registro y tu criterio de cierre; en ese caso la plantilla de arriba te basta para empezar y la irás ajustando con cada sesión que te sobre o te falte.

La frase que me llevo del experimento es esta: el agente sin entrevista no hace malos planes, hace planes de otro producto con total confianza. Grill-me no lo vuelve más listo; lo obliga a que las decisiones sean tuyas antes de que sean código.

## Referencias

- Matt Pocock, skills `grill-me` y `grilling` (MIT): https://github.com/mattpocock/skills y documentación en https://www.aihero.dev/skills-grill-me
- satya-janghu, skill `grill-me` con registro en `.grill/` (MIT): https://github.com/satya-janghu/agent-skills
- percentping, skill `grill-me` con informe de ambigüedad por dimensiones: https://skillmd.com/skills/percentping/grill-me.md
- joshuawheelock, skill `grill-me` de examen sobre tu código (MIT): https://github.com/joshuawheelock/grill-me
- En este blog: [deep dive sobre grill-me](/es/blog/grill-me-claude-skill-deep-dive/) y [grill-me frente a SDD](/es/blog/grill-me-sdd-adversarial-workflow-comparison/)
