# G.A.I.A. Universe

## Abrir la biblioteca

Abre [Gaiaa.html](Gaiaa.html) directamente o usa la ruta `/gaia/Gaiaa.html` en el servidor. [INTEGRACION.html](INTEGRACION.html) incluye enlaces a las secciones y un ejemplo de marco. El acceso `/gaia/` redirige a la biblioteca.

## Mantener la versión actual

- El contenido, los estilos y los controles de la biblioteca están en `Gaiaa.html`. Los datos de los personajes y la cronología se editan allí.
- La música de fondo usa `gaia.mp3`. El reproductor muestra `historia.webp` y reproduce `GAIA__Historia_Completa.mp4`.
- Los subtítulos se editan en `historia.es.vtt`. La transcripción de `lectura.js` toma los textos de esa misma pista. Los seis botones de capítulo usan segundos en `data-start` dentro de `Gaiaa.html`.
- Después de modificar los subtítulos, ejecuta `python .github/prepare_site.py --refresh` desde la raíz del repositorio. Esto actualiza el archivo generado `historia.local.js` para la lectura desde disco, además del catálogo del sitio y el mapa de páginas.
- Comprueba en el reproductor el inicio, el salto al primer y al último capítulo, los subtítulos y la pausa de la música de fondo. Para comprobar los enlaces desde otra web, sirve la carpeta del sitio por HTTP.

## Archivos históricos

- La exportación en `assets/` y `__manus__/` corresponde a otra aplicación. La biblioteca actual funciona sin ese servidor y sin `data.json`. El código de la antigua portada de la exportación sigue en el historial de Git.
- `GAIA_Check_Social.mp4` y `subs.srt` pertenecen a otra grabación. No sustituyen la narración de 7 min 51 s.

## Decisión editorial pendiente

El relato escrito y la narración siguen líneas temporales distintas. La biblioteca sitúa el nacimiento de Eustaquio en 1960 y el tsunami en 1990. El video menciona 1995 y 2025, respectivamente. Los subtítulos siguen la narración del video. Conserva ambas versiones mientras el autor decide si forman parte de la misma continuidad.
