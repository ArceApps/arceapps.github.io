---
title: "RadioHub: una nueva identidad que llega hasta el código"
description: "Cómo evolucionó RadioHub con ocho idiomas, una radio de bolsillo, tres paletas, una ficha verificable y la adaptación de la interfaz a Android 15."
pubDate: 2026-12-22
lastmod: 2026-12-22
author: "ArceApps"
keywords: ["RadioHub", "Android", "Jetpack Compose", "diseño", "Google Play"]
canonical: "https://arceapps.com/es/devlog/2026-w52-radiohub-retro-launch/"
heroImage: "/images/2026-w52-radiohub-retro-launch.webp"
tags: ["RadioHub", "Android", "Kotlin", "diseño", "devlog"]
draft: false
reference_id: "7d75edeb-101e-4d18-80c3-4552abb267b5"
---

Una aplicación de radio tiene una peculiaridad frente a otras aplicaciones de entretenimiento: gran parte del tiempo que la utilizamos no estamos mirando su pantalla. La ponemos mientras cocinamos, trabajamos o seguimos un partido en televisión. Sin embargo, esos pocos segundos que pasamos buscando una emisora, ajustando el retardo o programando el despertador tienen que funcionar especialmente bien. No quiero que la interfaz reclame atención cuando lo importante es lo que está sonando.

RadioHub ha evolucionado bastante desde las primeras versiones. En noviembre incorporé emisoras propias, metadatos de reproducción y el widget. En diciembre, tras trabajar en la cancelación de peticiones del catálogo y en la conservación de datos entre actualizaciones, tocaba otro tipo de tarea: hacer que esas funciones formaran parte de una aplicación con una identidad reconocible, fácil de entender y preparada para llegar a más personas. Las versiones 1.10.0, 1.11.0 y 1.11.1 representan tres capas de ese trabajo: idiomas, diseño y compatibilidad.

## Una radio de bolsillo, no otro icono de streaming

El nombre RadioHub no había cambiado, pero el símbolo debía explicar mejor lo que hace la aplicación. La alternativa que acabó dando sentido al resto del diseño fue una pequeña radio portátil. Una caja redondeada, una antena, una onda y un dial bastan para reconocerla incluso cuando el icono se reduce al tamaño que tiene en un lanzador de Android.

El dial fue la parte que más hubo que afinar: pasó de una escala que acumulaba demasiada información a una línea horizontal con cinco muescas discretas. El cuerpo ganó altura y se redujo el margen que lo separaba del fondo. La decisión final fue crema sobre ciruela. Quería que tuviera cierta calidez de aparato familiar, sin convertir toda la interfaz en una imitación literal de una radio antigua. No hacía falta dibujar cada tornillo, ni una antena realista, ni una escala con números que nadie podría leer a 48 píxeles.

En Android, renovar esta imagen no consiste en reemplazar un único PNG. Hay iconos adaptativos, redondos y monocromos; el sistema puede aplicar máscaras diferentes, y el icono de notificación necesita funcionar como una silueta. También están el arranque, la marca de Ajustes y el widget de la pantalla de inicio. Si se rediseña solo la ficha de Google Play, el usuario instala una aplicación que sigue pareciendo otra. El cambio de identidad de la [PR #74](https://github.com/ArceApps/RadioHub/pull/74) cubre todas esas superficies y genera un icono de tienda de 512 × 512 píxeles sin redondeo o sombra exterior añadidos.

## El color como arquitectura, no como una capa de pintura

Era tentador sustituir el color principal y dar el trabajo por terminado. Pero en una aplicación con controles de audio, estados de reproducción y pantallas claras y oscuras, el color tiene responsabilidades distintas. Un tono puede identificar la marca mientras otro comunica que una banda del ecualizador está activa o que una grabación está en curso. Cambiar indiscriminadamente ambos significados puede empeorar una interfaz que antes resultaba familiar.

Por eso la identidad Retro cálida no elimina la estética funcional del estudio de audio. El tema general utiliza crema y ciruela; el reproductor y el ecualizador conservan el cian de señal y las acciones coral de su propio tema. La diferencia se aprecia al pasar de Explorar al control de sonido. En lugar de imponer el mismo aspecto a todos los componentes, cada grupo conserva una función visual reconocible.

Después vino una pregunta: ¿por qué tendría que gustarle a todo el mundo mi combinación de colores? La [PR #75](https://github.com/ArceApps/RadioHub/pull/75) añadió otras dos variantes, Verde salvia y Azul petróleo, manteniendo el tema claro, oscuro y del sistema. Esto genera seis combinaciones efectivas. No son seis copias de cada pantalla: el código selecciona un esquema de Material 3 a partir de dos ejes independientes, la paleta y el modo de apariencia.

```kotlin
internal fun paletteColorScheme(
    palette: RadioPalette,
    darkTheme: Boolean
): ColorScheme = when (palette) {
    RadioPalette.CREAM_PLUM -> if (darkTheme) DarkColorScheme else LightColorScheme
    RadioPalette.SAGE_GREEN -> if (darkTheme) SageDark else SageLight
    RadioPalette.PETROL_BLUE -> if (darkTheme) PetrolDark else PetrolLight
}
```

Ese fragmento de [Theme.kt](https://github.com/ArceApps/RadioHub/blob/main/app/src/main/java/com/arceapps/radiohub/ui/theme/Theme.kt) muestra el punto importante: la pantalla no tiene que decidir si el verde es suficientemente oscuro en cada momento. Recibe roles semánticos del esquema de Material. La opción de color se guarda en DataStore separadamente del modo claro u oscuro. Si alguien prefiere que la aplicación siga al sistema, puede seguir haciéndolo con su paleta favorita. Y si cierra la aplicación y vuelve a entrar, ambas preferencias deben mantenerse.

La adaptación no consiste en evaluar únicamente si la pantalla es agradable en una captura. Hay que comprobar contraste y estados de selección; también evitar que los controles de reproducción cambien de significado. Ejecuté las seis combinaciones en el emulador y verifiqué la persistencia de Azul petróleo con modo oscuro tras cerrar y abrir. Además de esa comprobación visual, las pruebas de resolución de preferencias cubren el modo del sistema. La validación local de la candidata completó 649 pruebas, con 14 omitidas y sin fallos. Las omitidas no cuentan como pruebas aprobadas.

## Ocho idiomas, un catálogo común

El rediseño coincidió con la ampliación de idiomas de la versión 1.10.0: chino simplificado, hindi, ruso, portugués de Brasil, alemán y francés, además de español e inglés. La traducción de una aplicación Android tiene un problema menos visible que el texto: algunas cadenas son contratos con Código Kotlin o con los servicios a los que consulta la aplicación.

Por ejemplo, un formato que espera un número y un nombre no puede perder ese marcador al localizarlo. Los plurales necesitan estructuras válidas para el idioma y las abreviaturas de los días deben seguir teniendo siete entradas. La primera revisión de la [PR #70](https://github.com/ArceApps/RadioHub/pull/70) comprobó 335 claves por idioma nuevo incluido en esa etapa. Otro detalle importante: una etiqueta visible de género musical puede traducirse, pero el identificador que se envía al directorio Radio Browser tiene que conservar su significado. Localizar la UI no equivale a traducir arbitrariamente los datos del proveedor.

La palabra «favoritas» ocupa un espacio diferente al equivalente alemán o ruso. En chino, el texto puede ser mucho más corto; en hindi, cambiar la tipografía incide en la altura de una fila. Por eso la paridad de recursos es necesaria, pero no suficiente. El enfoque complementario combina compilación, navegación y capturas de la aplicación real. Los ocho idiomas de la interfaz y los dos idiomas de la galería actual de Google Play son inventarios separados. No se puede considerar localizada una ficha porque el APK tenga los recursos de traducción.

También diferencio las solicitudes al catálogo de la reproducción. El directorio comunitario, [Radio Browser](https://www.radio-browser.info/), facilita encontrar miles de emisoras y la app puede probar direcciones alternativas cuando están disponibles. No significa que controle los horarios, la conexión o el contenido de cada señal. El gancho de más de 30.000 emisoras es un umbral conservador del catálogo, no una promesa de que cada entrada vaya a emitir continuamente.

## Capturas reales con diseño, pero sin deformar la aplicación

La ficha anterior enseñaba una versión de la interfaz que ya no representaba el producto. Para renovarla, partí de ocho prestaciones: el catálogo, retardo de audio, ecualizador, grabaciones, temporizador y despertador, exploración por países, favoritas y emisoras propias, y el widget. El titular de cada pieza debía corresponder a lo que se veía en la pantalla, no sustituirlo.

Hay una diferencia entre diseñar una composición promocional y dibujar una interfaz imaginaria. Las capturas de origen fueron imágenes reales de un emulador con resolución 1080 × 2400. El resultado debía encajar en una galería de 1080 × 1920. Si se reescala una captura a ojo por los dos ejes, los círculos se vuelven óvalos y el teléfono parece de otro formato. Si se recorta indiscriminadamente, se pierde precisamente el botón que queremos demostrar. El renderizador de las imágenes exige que los factores de escala horizontal y vertical sean iguales. Las piezas dobles tienen dos teléfonos más pequeños con sus proporciones conservadas. En la del widget, se utiliza un recorte delimitado de la pantalla de inicio y otra captura de Ajustes.

La imagen española que explica cómo dormir y despertar con la radio necesitó una revisión adicional de legibilidad: el titular pasó de 95 a 128 píxeles y el resto de las imágenes de la galería se mantuvo exactamente igual. Esa modificación puntual en vez de rehacer toda la serie es el comportamiento que buscaba para futuras actualizaciones.

Otro detalle de esa sesión fue que las emisoras y grabaciones utilizadas en las capturas eran datos de demostración. En el reproductor se verificó un retardo de 3,0 segundos sobre audio de prueba. En el widget se comprobó la pausa de reproducción; en el despertador se programó y canceló una alarma. Son resultados concretos y reproducibles, pero no acreditan el funcionamiento de todas las señales reales, ni demuestran que la alarma de esa captura llegara a dispararse. No quiero que la publicidad atribuya a una imagen un resultado que no ha ocurrido.

La banda sonora del nuevo tráiler se preparó sin recurrir a una retransmisión de una emisora ni a muestras de una canción comercial. Se trata de un instrumental propio para acompañar una composición de HyperFrames de treinta segundos. Las imágenes del gráfico de funciones tienen 1024 × 500 píxeles, mientras que los vídeos se prepararon a 1920 × 1080, en español e inglés. El contraste y la proporción son distintos de los de la ficha vertical: se puede contar la misma historia sin reutilizar a ciegas el mismo lienzo.

Los dos vídeos ya se pueden ver en el canal de ArceApps: [tráiler en español](https://www.youtube.com/watch?v=9V2Zzz68cjE) y [tráiler en inglés](https://www.youtube.com/watch?v=bJ5G59LYyHM). El 22 de diciembre comprobé que ambos se reproducían sin iniciar sesión. Los enlaces y los dos nuevos gráficos de funciones quedaron guardados en las fichas correspondientes de Play Console, con las ocho capturas de cada idioma intactas. En ese momento todavía eran cambios en borrador: preferí no enviar una nueva revisión de la ficha mientras la corrección 1.11.1 estaba siendo analizada.

## Una ficha que también se pueda revisar en Git

Las galerías y las notas de publicación ya no deberían vivir exclusivamente en una carpeta de Descargas de un ordenador. Si en unos meses cambia el reproductor, el problema no tendría que ser reconstruir todas las imágenes de la tienda. Quiero poder sustituir su captura, mantener el fondo y los textos que siguen siendo correctos y saber exactamente qué piezas han cambiado.

La [PR #76](https://github.com/ArceApps/RadioHub/pull/76) y la integración [#77](https://github.com/ArceApps/RadioHub/pull/77) añadieron una vista previa de la ficha separada de la publicación de Android. Los manifiestos conservan el idioma, el origen de la captura, las dimensiones y la huella SHA-256 de cada PNG. Un script prepara un paquete que contiene las imágenes en orden, el icono, los textos y las novedades localizadas. Comprueba los límites de los campos y genera un plan sin usar las credenciales de Play ni confirmar una edición.

Esto también permite estudiar un problema de la API de imágenes de Google Play: el orden de la galería es relevante y no existe una operación directa para cambiar la quinta posición conservando las demás posiciones a voluntad. En la simulación de esta entrega, se conservó el prefijo no modificado y se planificó reanexar únicamente el sufijo administrado. Los bytes de las piezas no modificadas seguían siendo los originales. Queda una distinción importante: una simulación offline no comprueba permisos reales de la cuenta ni modifica la tienda. La publicación del APK/AAB y la aplicación de la ficha siguen siendo operaciones independientes.

## Una etiqueta no es una sugerencia de publicación

En RadioHub, el flujo de release se acotó a una etiqueta nueva con el formato de versión semántica, situada en el extremo vigente de main. Un commit normal debe poder fusionarse y validarse sin enviar nada a producción. Una etiqueta antigua, movida, eliminada o creada sobre código desactualizado tampoco debe permitirlo.

El flujo vuelve a comprobar el origen antes de firmar y antes del envío. También prepara las notas de lanzamiento localizadas, verifica los metadatos y ejecuta las pruebas unitarias, compilación y Roborazzi antes de generar el AAB. Esta repetición es intencionada: una comprobación aprobada sobre otro commit no es una garantía del artefacto que se firma. Las trece pruebas del contrato de origen y las catorce pruebas del flujo de vista previa cubren propiedades diferentes.

La versión 1.11.0 llegó a Google Play el 21 de diciembre. Pero tener una firma correcta, un AAB aceptado y un resultado verde en CI son hitos diferentes de ver una actualización disponible para el público. Esto se hizo especialmente relevante con la corrección que vino justo después.

## Android 15: cuando la barra del sistema deja de ser un margen

Google Play detectó en 1.11.0 avisos relacionados con la vista de extremo a extremo y con servicios en primer plano durante el arranque. Android 15 impone el dibujo de extremo a extremo para las aplicaciones que apuntan a SDK 35 o superior. El área disponible para dibujar deja de coincidir necesariamente con la superficie segura para colocar un botón, especialmente con la barra de navegación de tres botones o un recorte físico de la pantalla.

Antes de tocar la interfaz, el trabajo consistió en asociar los símbolos ofuscados que mostraba Play con el mapa de una compilación minificada del commit exacto de 1.11.0. Las referencias a los colores de las barras y al antiguo modo de recorte se encontraban en el helper de compatibilidad de AndroidX Activity. No bastaba con buscar esas palabras en el código escrito para RadioHub: una biblioteca también puede introducir llamadas en el artefacto final.

La [PR #80](https://github.com/ArceApps/RadioHub/pull/80) elimina el helper antiguo de la actividad. Para Android anterior a 15 se mantiene la configuración compatible. El aspecto claro u oscuro de los iconos de sistema se decide mediante el controlador de insets en función de la apariencia elegida por el usuario. En Compose, las barras y el recorte se protegen al colocar controles, y el contenido de Scaffold consume sus insets una sola vez. Así se evitan dos problemas opuestos: que la navegación tape botones y que el contenido pierda espacio por sumar dos veces el mismo margen.

El aviso de inicio de servicios era distinto. El mapa identificó el símbolo indicado por Play como una llamada sintética al publicar la notificación de reproducción. El receptor de arranque reprograma alarmas futuras mediante AlarmManager; no es una instrucción para comenzar a reproducir radio en el arranque. No he inferido que el aviso sea falso solo por leer el mapa. En un emulador de API 37 se probó un reinicio sin alarma y otro con una alarma futura, comprobando que no se iniciaba el servicio de audio. También se verificó el disparo posterior de la alarma y la acción de posponer. Las pruebas en otros dispositivos y la reevaluación de Play siguen siendo comprobaciones diferentes.

El 22 de diciembre se envió 1.11.1 (111001) a producción. El 22 de diciembre Play Console mostraba expresamente la 1.11.1 en revisión de producción; el escaparate aún ofrecía la 1.11.0 en la última comprobación pública. No voy a contar una compilación como una verificación de disponibilidad ni dar por eliminados los diagnósticos de Play hasta que esa versión sea analizada.

## Lo que viene después

Las tres capas de esta semana muestran que el producto no se acaba cuando el diseño se ve bonito. La identidad tiene que trasladarse al código, los idiomas a los recursos reales, los recursos de marketing a archivos versionados y las nuevas versiones a un flujo que solo las publique desde el código correcto.

Quedan mejoras: completar el historial de versiones dentro de Ajustes y localizar las descripciones de la tienda en más idiomas. También estoy investigando cómo ofrecer programación por emisora donde existan fuentes fiables. El directorio actual no proporciona por sí solo esa parrilla. No es una función anunciada como disponible.

El objetivo sigue siendo el mismo que al principio: que RadioHub sea la aplicación que abres cuando quieres escuchar la radio, que encuentres lo que buscas y que puedas dejar de mirar la pantalla.

## Referencias

- [RadioHub en ArceApps](/es/apps/radiohub/)
- [RadioHub en Google Play](https://play.google.com/store/apps/details?id=com.arceapps.radiohub)
- [La cancelación de peticiones del catálogo](/es/devlog/2026-12-03-radiohub-catalog-request-cancellation/)
- [Material Design 3 en Compose](https://developer.android.com/develop/ui/compose/designsystems/material3)
- [Insets de ventana en Compose](https://developer.android.com/develop/ui/compose/system/insets)
- [Cambios de comportamiento de Android 15](https://developer.android.com/about/versions/15/behavior-changes-15)
- [Recursos gráficos y vídeos de Google Play](https://support.google.com/googleplay/android-developer/answer/9866151)
- [Envío de RadioHub 1.11.1](https://github.com/ArceApps/RadioHub/actions/runs/50921844675)
