---
title: "RadioHub 1.9.1: cuando sales del catálogo antes de que cargue"
description: "Cómo RadioHub corrigió un cierre al salir de Explorar en Android 16: cambié el motor HTTP del catálogo a OkHttp y añadí una prueba de cancelación."
pubDate: 2026-12-03
lastmod: 2026-12-03
author: "ArceApps"
keywords: ["RadioHub", "Android 16", "Ktor", "OkHttp", "cancelación HTTP"]
heroImage: "/images/devlog/radiohub-catalog-request-cancellation.webp"
tags: ["RadioHub", "Android", "Kotlin", "testing", "devlog"]
draft: false
reference_id: "radiohub-catalog-request-cancellation-2026-12-03"
---

Con una conexión lenta, es fácil salir de Explorar antes de que aparezcan las emisoras. La app tiene que cancelar esa petición: el resultado ya no sirve si estás en otra pantalla. En RadioHub 1.9.0, ese gesto podía cerrar la app en Android 16. La traza apuntaba al momento en que el motor HTTP cerraba una respuesta que aún se estaba leyendo.

## Cambiar una pieza, no rehacer el catálogo

Mantuve Ktor como cliente y sustituí su motor HTTP de Android por OkHttp. Conservé los tiempos de espera y el paso automático a otro servidor del catálogo cuando falla el primero. El cambio afecta a cómo se obtienen las emisoras, no a cómo suenan: de la reproducción se sigue encargando Media3.

## Cancelar no basta: la siguiente petición tiene que funcionar

Para que el fallo no quedara como un simple «ya no me pasa», preparé una prueba con un servidor local que responde despacio y por fragmentos. La prueba espera a que la petición llegue al servidor y la cancela mientras todavía está en curso. Repite la operación seis veces y, al final, hace otra petición con el mismo cliente para comprobar que sigue respondiendo.

Esa última comprobación es la que más me interesa. Si puedo salir de una pantalla, pero al volver la app no consigue cargar nada, para mí el arreglo sigue a medias.

El 6 de noviembre, el flujo de release validó RadioHub 1.9.1 y envió la compilación al canal de producción de Google Play. No hay un botón nuevo que enseñar. Lo que cambia es algo más cotidiano: si una carga va lenta, puedes seguir usando la app sin esperarla.

## Referencias

- [RadioHub en ArceApps](/es/apps/radiohub/)
- [RadioHub en Google Play](https://play.google.com/store/apps/details?id=com.arceapps.radiohub)
- [Motores HTTP de Ktor](https://ktor.io/docs/client-engines.html)
- [Cómo se verifica el commit antes de publicarlo](/es/devlog/2026-w38-radiohub-release-gate/)
- [Read in English](/devlog/2026-12-03-radiohub-catalog-request-cancellation/)
