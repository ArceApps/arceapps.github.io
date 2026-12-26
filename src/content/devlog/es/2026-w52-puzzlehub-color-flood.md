---
title: "PuzzleHub: construir Inundación de colores"
description: "Cómo diseño un puzle rectangular, una solución verificable y un historial compartido para integrar Inundación de colores en PuzzleHub."
pubDate: 2026-12-26
lastmod: 2026-12-26
author: "ArceApps"
keywords: ["PuzzleHub", "Color Flood", "Kotlin", "Android", "algoritmos"]
canonical: "https://arceapps.com/es/devlog/2026-w52-puzzlehub-color-flood/"
heroImage: "/images/devlog/puzzlehub-color-flood/cover-es.webp"
tags: ["PuzzleHub", "Android", "Kotlin", "devlog"]
draft: true
reference_id: "d3dd7a9b-0d8a-4efb-9258-382e8cec4b52"
---

<!-- Borrador: capturas de emulador verificadas; no publicar todavía. -->

Cuando incorporé [Numberlink al catálogo de PuzzleHub](/es/devlog/2026-w36-puzzlehub-numberlink-game-fifteen/), aprendí que la parte más delicada de un juego nuevo no siempre es su algoritmo. Es conseguir que el juego encaje con todo lo que ya funciona. Inundación de colores vuelve a plantear esa pregunta, esta vez con una mecánica que se explica en dos frases y que, precisamente por eso, merece que el resto de la experiencia sea igual de limpia.

Este es un diario de desarrollo, no un anuncio de lanzamiento. El motor y la integración inicial están en una versión de pruebas; las pruebas locales de dispositivo y estadísticas han pasado, y quedan la sincronización con cuenta y las validaciones de publicación. Si lo que buscas es entender cómo se juega, he preparado también una [guía de estrategia de Inundación de colores](/es/blog/color-flood-puzzlehub-strategy/).

## La decisión importante: empezar desde un rectángulo

En un móvil, una cuadrícula cuadrada pequeña deja demasiado espacio sin utilizar. La primera prueba partía de ocho columnas por diez filas, pero se quedaba pequeña. Por eso el nuevo mínimo es **10×12**, y el selector ofrece exactamente cuatro tamaños: 10×12, 12×15, 14×18 y 16×20. El tamaño retirado ya no aparece al iniciar una partida. La dificultad no debería confundirse con el tamaño. Un tablero grande de cuatro colores puede resultar más fácil que uno menor de seis colores con menos movimientos disponibles.

Para el núcleo era tentador reutilizar el motor de cuadrículas existente. Sin embargo, ese modelo representa puzles cuadrados con celdas que se editan de forma individual. Aquí cada turno es una única acción sobre una región entera. Añadir excepciones para forzar el encaje habría complicado las reglas de todos los juegos que ya usan ese componente.

Por eso la nueva lógica tiene su propio modelo rectangular. El catálogo, los menús, las estadísticas y el almacenamiento siguen siendo los componentes compartidos. La separación no consiste en duplicarlo todo, sino en aislar solo aquello que realmente cambia.

## El algoritmo: una componente conexa

El tablero es una lista de colores ordenada por filas. La primera celda, la esquina superior izquierda, marca la componente que el jugador controla. En cada turno recorremos vecinos ortogonales que tengan el mismo color. Recoloreamos ese conjunto con el color elegido; desde ese momento, las celdas contiguas del nuevo color pasan a formar parte de la misma componente.

Un caso diminuto permite comprobar el contrato sin capturas ni suposiciones:

```text
Inicio         Elegir 1       Elegir 2
0 1 2          1 1 2          2 2 2
0 1 2    →     1 1 2    →     2 2 2
2 2 2          2 2 2          2 2 2
```

Ese ejemplo contiene dos decisiones distintas. El jugador puede elegir un color diferente y no ampliar la región; es un movimiento válido, pero puede comprometer sus opciones. Tocar el color que ya controla, en cambio, no gasta turno. La victoria se decide antes de declarar agotado el presupuesto: si el último movimiento unifica el tablero, se gana.

Mantener esas reglas en funciones del dominio las hace independientes de Compose, del cronómetro y de las animaciones.

## Cómo acreditar que el tablero tiene solución

Generar un tablero multicolor es sencillo; dar al jugador un número razonable de movimientos no lo es. Un límite arbitrario puede producir partidas imposibles. Para evitarlo, cada tablero de la implementación inicial lleva una secuencia constructiva de colores que termina unificando la cuadrícula.

El algoritmo constructivo de referencia elige, en cada iteración, la alternativa que produce la mayor expansión inmediata. Existe al menos un color frontera si todavía quedan celdas sin incorporar. Por tanto, si elegimos una alternativa que expande, el proceso termina: nunca retrocede en número de celdas conectadas.

La longitud de esa secuencia es una **cota superior**, no la solución óptima. El límite añade un margen calibrado según dificultad y tamaño. Para las dificultades altas, también probamos una estrategia de dos pasos y una búsqueda de haz de anchura limitada, conservando el testigo más corto encontrado. La pista intenta certificar un recorrido que quepa en los movimientos restantes; si la estrategia constructiva no basta, explora una búsqueda de haz limitada. Que esa búsqueda no encuentre una ruta no demuestra que la partida esté perdida. No quiero que una heurística se convierta en una afirmación que el algoritmo no puede sostener.

Para reproducir un caso concreto, el generador recibe semilla, tamaño y dificultad. El núcleo utiliza un flujo xorshift32 explícito, sin depender de un estado aleatorio implícito de la interfaz. Ese contrato también permite comparar resultados contra una implementación de referencia.

## Calibrar no es adivinar

Volví a probar 150 semillas para cada una de las dieciséis combinaciones activas de tamaño y nivel: **2.400 tableros**. El primer corpus tenía 3.000, de los que 600 pertenecían al tamaño retirado. Las métricas no temporales de los dieciséis perfiles retenidos coinciden exactamente. La ejecución independiente comparó una política que selecciona un color de frontera al azar, una que maximiza la expansión inmediata y otra que evalúa la segunda jugada. En todos los tableros se comprobó el testigo celda a celda. La versión de prueba usa cuatro, cinco, seis y siete colores; la holgura aumenta con el tamaño solo cuando la simulación muestra que hace falta.

En el nuevo tablero inicial de 10×12, los límites medianos de la muestra fueron 21, 22, 19 y 20 movimientos. Un límite similar no implica una dificultad equivalente: cambia el número de colores y la calidad de la secuencia necesaria. Los márgenes respectivos fueron +8, +5, +2 y +0 sobre el certificado. El resultado depende del tablero, no de una tabla que imponga un número fijo de movimientos.

No son estadísticas de personas jugando ni tiempos de un móvil: son mediciones de políticas artificiales en un simulador de referencia. Sirven para detectar perfiles demasiado laxos o demasiado exigentes antes de empezar la prueba real, no para sustituirla.

## Guardado, estadísticas y deshacer

Ya hay un sistema de historial y estadísticas en PuzzleHub; crear otro solo para Inundación de colores sería una deuda innecesaria. La implementación de prueba usa el registro compartido de partidas y su almacenamiento de estado. El tablero inicial y la secuencia de movimientos permiten reconstruir fielmente la partida tras cerrar y volver a entrar. El récord se compara por tamaño con el mismo historial. También se conserva la rama de movimientos deshechos.

Esto tiene una consecuencia interesante: el cronómetro y las pistas no se deben deducir únicamente de los colores actuales. El tablero representa el estado físico; el historial contiene cómo se llegó hasta él. La ayuda consumida y el tiempo empleado siguen formando parte de la partida aunque se deshaga un turno.

Cuando se termina una partida, el resultado se registra mediante el mismo mecanismo que alimenta las estadísticas de los otros puzles. La protección contra registrar un resultado dos veces es especialmente importante si la aplicación se cierra durante la celebración de una victoria.

## Que el color no sea el único lenguaje

Una interfaz basada solo en colores excluye a quienes tienen dificultad para distinguirlos. La vista de desarrollo combina hasta siete colores con símbolos diferentes y etiquetas accesibles. Cada símbolo acompaña tanto a la celda como a su control; al crecer la región, se animan los cambios de color.

El objetivo en un móvil es que las celdas mantengan sus proporciones, los botones sean grandes y quede claro cuántos movimientos quedan. En una tablet se debe comprobar el mismo contrato sin estirar la retícula ni desperdiciar el espacio útil.

## Lo que mostró la prueba de Android

El primer APK de desarrollo compiló y pasó una partida instrumentada, pero una captura reveló un problema: en el móvil los botones de colores quedaban debajo del tablero y exigían desplazarse. Cambiamos la distribución para que el tablero ocupe únicamente la altura restante, con una fila de controles para cuatro o cinco colores y dos para seis o siete.

![Tablero real de Inundación de colores 10×12, experto y siete colores](/images/devlog/puzzlehub-color-flood/es-expert-10x12.webp)

*Captura de la validación previa en emulador Android 37 (1080×1920). Este tamaño y su geometría no han cambiado.*

La compilación anterior pasó nueve pruebas del motor y el ensayo instrumentado completo en móvil vertical y tablet horizontal simulada. Tras retirar el menor tamaño, compilamos el APK revisado y superamos diez pruebas Kotlin. Pasaron tres pruebas instrumentadas en móvil, dos en tablet horizontal simulada y un recorrido adicional en español con perfil nuevo. Comprobamos la navegación real al catálogo, los cuatro tamaños seleccionables, el 10×12 predeterminado y la visibilidad completa del tablero y los controles en Experto. La prueba juega una secuencia válida, deshace, recrea el modelo de partida, recupera el movimiento pendiente de rehacer y termina sin pistas. El resultado se incorpora una sola vez al registro común y aparece el aviso de nuevo récord.


Los cuatro tamaños retenidos también se ejecutaron en dificultad Experto, con los siete colores, tanto en móvil como en la tablet simulada. La prueba comprueba que el tablero completo y cada botón caben sin desplazarse, respetando las proporciones. Las celdas del tablero máximo revelaron una limitación de los símbolos tipográficos: se recortaban al reducir el tamaño. Los sustituimos por formas vectoriales centradas, conservando las descripciones accesibles.

![Tablero de 16 por 20 celdas en Experto, con los siete controles visibles](/images/devlog/puzzlehub-color-flood/es-expert-16x20.webp)

## Lo que queda por demostrar

Antes de anunciar el juego quedan las pruebas con jugadores para afinar la dificultad, la navegación integral, la comprobación de accesibilidad y la sincronización con una cuenta de prueba. Los emuladores no sustituyen las pruebas en dispositivos físicos. El juego todavía no está disponible en la tienda.

El catálogo de desarrollo mantiene el nuevo juego separado de los juegos ya publicados y no altera la rotación diaria existente. Esa separación permite validar el juego sin convertir una propuesta de desarrollo en una promesa de disponibilidad.

## Referencias

- [Flood: reglas de la colección de puzles de Simon Tatham](https://www.chiark.greenend.org.uk/~sgtatham/puzzles/doc/flood.html).
- [Numberlink: cómo encajó el juego 15 en el catálogo](/es/devlog/2026-w36-puzzlehub-numberlink-game-fifteen/).
- [PuzzleHub: la colección de puzles](/es/apps/puzzlehub/).
- [Guía de Inundación de colores: cómo elegir cada movimiento](/es/blog/color-flood-puzzlehub-strategy/).
