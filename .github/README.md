# Mantenimiento de Ed Studios

El sitio se edita en HTML, CSS y JavaScript. Para recorrer el menú sin conexión, abre `index.html` desde la carpeta del proyecto. YouTube y los demás proveedores externos requieren internet. Para comprobar la versión que genera GitHub Actions, usa la vista previa descrita a continuación.

En [Settings → Pages](https://github.com/EduardoDavila1/My-HTMLs/settings/pages) mantén **GitHub Actions** como fuente y **Enforce HTTPS** activado. Al enviar `main`, el flujo `static.yml` prepara una carpeta nueva y la valida antes de publicarla. La publicación directa desde la raíz de la rama puede sobrescribir el paquete, volver a exponer archivos locales y omitir las pistas FLAC. Si falla la validación, revisa el registro de Actions antes de cambiar la configuración.

## Preparar y comprobar una vista previa

Ejecuta estos comandos en PowerShell en la raíz del repositorio con Git y Python 3.10 o superior. Cada prueba usa una carpeta nueva, fuera del proyecto. Ningún comando publica cambios.

```powershell
git status --short --branch
$vista = Join-Path $env:TEMP ("ed-studios-" + [guid]::NewGuid())
python .github/prepare_site.py --output "$vista"
if ($LASTEXITCODE -ne 0) { throw "Falló la preparación" }
python .github/verify_site.py "$vista"
if ($LASTEXITCODE -ne 0) { throw "Falló la revisión" }
python -m http.server 8765 --bind 127.0.0.1 --directory "$vista"
```

Abre [la vista previa](http://127.0.0.1:8765/). Para terminar, pulsa Ctrl+C en la terminal. Si modificas el código, vuelve a preparar la copia para ver los cambios. El verificador solo lee el paquete local. Revisa enlaces y recursos, anclas, títulos, mapa, redirecciones, datos de producto, subtítulos y la coincidencia de precios. No realiza pagos ni comprueba ventas.

## Añadir páginas y actualizar contenido

- Guarda la página directamente en la carpeta de la categoría. Respeta las mayúsculas y el nombre del archivo. El menú omite `index.html` y `404.html`. Extras utiliza la raíz. Tools mantiene IX-Trezzor en primer lugar.
- Si una página debe aparecer en el mapa, añade una URL canónica HTTPS propia, título, descripción, etiquetas para redes e imagen. Para excluirla de buscadores usa `noindex`. El menú se genera con las páginas del mapa y conserva los títulos de los proyectos. El paquete excluye Games, Agentic IA, Web salvo Insta.html y los archivos de LOCAL_ONLY en prepare_site.py. Revisa esa lista antes de publicar un proyecto nuevo en esas carpetas. Los archivos de un repositorio público son accesibles para cualquiera.
- Edita los subtítulos de la historia en `gaia/historia.es.vtt` y los tiempos de sus capítulos en `gaia/Gaiaa.html`. La transcripción se obtiene de esa pista.
- Al cambiar el precio, actualiza el precio visible y los datos de producto en `tools/IX-Trezzor.html`, además de la cantidad en `tools/ix-trezzor/compra.html`. La preparación extrae los dos FLAC de `tools/ix-trezzor/demo-audio.js`. Si sustituyes la demo, renueva también `original.wav` y `procesado.wav` con las mismas muestras, duración y nivel.

Después de añadir, retirar o renombrar páginas o de modificar los subtítulos, ejecuta el siguiente comando en la raíz.

```powershell
python .github/prepare_site.py --refresh
```

Esto regenera `site/catalog.js`, los enlaces del catálogo de inicio, `sitemap.xml`, `llms.txt`, la transcripción de GAIA y `gaia/historia.local.js`. Ejecuta el comando también si cambias títulos o descripciones. Revisa los archivos sin seguimiento. Se incluyen en la vista previa si Git no los ignora, pero GitHub solo recibe archivos guardados en la revisión enviada.

Las páginas públicas requieren un enlace HTML desde el catálogo o desde otra página, una imagen propia para compartir y una ficha JSON-LD que coincida con el contenido visible. Añade un identificador único en `data-page` al cargar `site/medicion.js`. Si la página procesa archivos personales exclúyela de medición y regístrala en `FILES_WITHOUT_METRICS` de `.github/verify_discovery.py`. Evita enlaces al pago desde fuera de la ficha del producto. No incluyas invitaciones o páginas de pago en los índices.

Si sustituyes las grabaciones, ejecuta `python .github/demo_wave.py` para generar las gráficas. Revisa la duración y los picos, mide otra vez la sonoridad integrada de cada archivo con `ffmpeg -i ARCHIVO.wav -af ebur128 -f null -` y actualiza la ficha y la guía antes de regenerar los índices.

## Google Analytics 4 de Ed Studios

El sitio incluye el ID público del flujo **Ed Studios · Web** para `https://edstudiosanimation.com/`. En [Analytics](https://analytics.google.com/) selecciona la propiedad **Ed Studios · edstudiosanimation.com**. Se configuró para la hora de Monterrey y pesos mexicanos. Una visita de control con permiso a la ficha del producto registró una vista y un evento `view_item` en Tiempo real.

- En Administrar → Flujos de datos, la [medición mejorada](https://support.google.com/analytics/answer/9216061?hl=es) está desactivada. La web envía una vista manual con la URL canónica. Conserva la configuración global de `gtag('set', …)` antes de `gtag('js', …)`. En las pruebas, cambiar el orden produjo una segunda vista con la URL completa y las cookies predeterminadas.
- En Administrar → Definiciones personalizadas ya existen cinco [dimensiones de evento](https://support.google.com/analytics/answer/14239696?hl=es). Sus parámetros son `ed_pagina`, `ed_canal`, `ed_fuente`, `ed_campana` y `ed_interes`. Para analizar qué trae clientes, cruza la fuente y la página con el nombre del evento en Explorar.
- Desde la portada, `studio_click` registra el acceso a Estudio y `quote_click` el salto a la sección de cotización. Ambos requieren consentimiento.
- En Administrar → Eventos ya figuran `begin_checkout` y `contact_click` como eventos clave, cada uno una vez por sesión y sin importe predeterminado. El primero lleva el precio ofertado. El segundo distingue entre plugin, sesión musical, estudio y video. Compara la intención con los pagos y los mensajes que efectivamente llegaron.
- La etiqueta solo se carga en el dominio HTTPS exacto con el permiso de la persona. El Index respeta una elección previa y conserva su presentación. Las instrucciones de pago, invitaciones, alias, Alpha Check y Specter quedan fuera. GPC y DNT deshabilitan la medición. Retirar el permiso detiene la etiqueta y elimina sus cookies en ese navegador.

### Comprobación al publicar

1. Abre la ficha del plugin en una sesión nueva, acepta «Métricas» y revisa en **Tiempo real** una sola vista y `view_item`. Prueba OFF y ON con sonido para ver `demo_start` y `demo_compare`.
2. Abre las instrucciones de compra y comprueba `begin_checkout` sin hacer un pago. En otra visita, elige un enlace de contacto para comprobar `contact_click`. Puedes cerrar el borrador sin enviarlo.
3. En una sesión independiente rechaza la medición y comprueba que la web siga operativa y no solicite la etiqueta de Analytics. Repite al retirar el permiso en una sesión que ya lo hubiera concedido.

### Mantenimiento opcional

Para ver el estado local usa `python .github/configure_seo.py`. Solo si cambias de flujo, ejecuta `python .github/configure_seo.py --ga4 "G-REEMPLAZAR_CON_EL_ID"` con el ID de medición real. Para desactivar la integración usa `python .github/configure_seo.py --off`. Los cambios aplican al dominio en la siguiente publicación. Mantén cualquier clave, contraseña o secreto del protocolo de medición fuera del sitio.

## Verificación de buscadores y dominio

[Search Console](https://search.google.com/search-console/sitemaps?resource_id=https%3A%2F%2Fedstudiosanimation.com%2F) y [Bing Webmaster Tools](https://www.bing.com/webmasters/sitemaps?siteUrl=https%3A%2F%2Fedstudiosanimation.com%2F) verificaron `https://edstudiosanimation.com/` y procesaron el mapa de 18 páginas. Conserva ambas [etiquetas HTML](https://support.google.com/webmasters/answer/9008080?hl=es) en la portada. Solo si el propietario cambia de etiqueta, sustituye el marcador correspondiente por su valor público y vuelve a comprobar la propiedad después del despliegue.

```powershell
python .github/configure_seo.py --google "VALOR-DE-GOOGLE"
python .github/configure_seo.py --bing "VALOR-DE-BING"
```

Después de publicar, ejecuta `python .github/check_public.py`. Compara las páginas del mapa y cinco recursos con el proyecto local. También comprueba la redirección a HTTPS, dos cabeceras de audio FLAC y la ausencia de una página reservada al uso local. Si la caché aún devuelve la versión anterior, espera a que se actualice y repite la lectura. Si persiste, comprueba qué flujo terminó en último lugar.

Revisa las páginas indexadas, las consultas y los clics. El [informe de Bing sobre IA](https://www.bing.com/webmasters/aiperformance?siteUrl=https%3A%2F%2Fedstudiosanimation.com%2F) muestra citas y páginas citadas. El archivo opcional `llms.txt` describe la oferta a lectores que lo consulten. Los permisos de rastreo se definen en `robots.txt`.

## Estilos y fondos

Los archivos necesarios para visitar el sitio ya están compilados. Solo necesitas Node.js y npm para actualizar las clases de Tailwind de las páginas enumeradas en `.github/styles.cjs` o los módulos de Three.js usados por los fondos.

```powershell
npm.cmd install --prefix .github --ignore-scripts --no-save --package-lock=false --no-audit --no-fund tailwindcss@3.4.17 esbuild@0.25.12 three@0.160.0 three128@npm:three@0.128.0
node .github/node_modules/tailwindcss/lib/cli.js -c .github/styles.cjs -i .github/styles.css -o site/utilities.css --minify
node .github/three.cjs
```

Revisa los cambios de `site/utilities.css` y `site/vendor/`. Los avisos de las dependencias y tipografías se conservan en `site/licenses/`.

## Antes de publicar

Prueba el menú con teclado y con una pantalla estrecha. Comprueba la transición a Black Pearl, la comparación de audio, los capítulos de GAIA y la galería de Perla Negra. Confirma el permiso para cada pieza audiovisual y revisa qué información personal va a quedar pública.

El flujo existente en `.github/workflows/static.yml` prepara y verifica el paquete al enviar cambios a `main` o al ejecutarlo manualmente. Comprueba en la configuración de GitHub Pages qué método de publicación está activo. La publicación directa desde una rama puede usar `_config.yml` y servir los archivos originales sin ejecutar la preparación. Revisa la redirección a HTTPS y la página 404 en el dominio tras publicar.

Los archivos `subir.bat` y `subir_turbo.bat` usan la misma comprobación de rama. Si estás fuera de `main`, avisan y dejan los cambios intactos. En `main` preparan todos los archivos del proyecto que Git no ignora. El modo normal pide un comentario si hay cambios y el modo turbo usa la fecha. Ambos se detienen ante errores y comparan la revisión local con la que devuelve GitHub. Si el envío falló después de guardar los cambios, puedes volver a intentarlo sin crear otro commit.

El mensaje de confirmación indica que GitHub recibió la revisión. Revisa a continuación [el despliegue de Pages](https://github.com/EduardoDavila1/My-HTMLs/actions/workflows/static.yml) y ejecuta `python .github/check_public.py` cuando termine para confirmar qué versión está sirviendo el dominio.
