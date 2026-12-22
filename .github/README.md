# Mantenimiento de Ed Studios

El sitio se edita en HTML, CSS y JavaScript. Para recorrer el menú sin conexión, abre `index.html` desde la carpeta del proyecto. YouTube y los demás proveedores externos requieren internet. Para comprobar la versión que genera GitHub Actions, usa la vista previa descrita a continuación.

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
- Si una página debe aparecer en el mapa, añade una URL canónica HTTPS propia, título, descripción, etiquetas para redes e imagen. Para excluirla de buscadores usa `noindex`. El menú seguirá enlazando el archivo. Los archivos de un repositorio público son accesibles para cualquiera.
- Edita los subtítulos de la historia en `gaia/historia.es.vtt` y los tiempos de sus capítulos en `gaia/Gaiaa.html`. La transcripción se obtiene de esa pista.
- Al cambiar el precio, actualiza el precio visible y los datos de producto en `tools/IX-Trezzor.html`, además de la cantidad en `tools/ix-trezzor/compra.html`. La preparación extrae los dos FLAC de `tools/ix-trezzor/demo-audio.js`. Si sustituyes la demo, renueva también `original.wav` y `procesado.wav` con las mismas muestras, duración y nivel.

Después de añadir, retirar o renombrar páginas o de modificar los subtítulos, ejecuta el siguiente comando en la raíz.

```powershell
python .github/prepare_site.py --refresh
```

Esto regenera `site/catalog.js`, los enlaces del catálogo de inicio, `sitemap.xml`, `llms.txt`, la transcripción de GAIA y `gaia/historia.local.js`. Ejecuta el comando también si cambias títulos o descripciones. Revisa los archivos sin seguimiento. Se incluyen en la vista previa si Git no los ignora, pero GitHub solo recibe archivos guardados en la revisión enviada.

Las páginas públicas requieren un enlace HTML desde el catálogo o desde otra página, una imagen propia para compartir y una ficha JSON-LD que coincida con el contenido visible. Añade un identificador único en `data-page` al cargar `site/medicion.js`. Si la página procesa archivos personales exclúyela de medición y regístrala en `FILES_WITHOUT_METRICS` de `.github/verify_discovery.py`. Evita enlaces al pago desde fuera de la ficha del producto. No incluyas invitaciones o páginas de pago en los índices.

Si sustituyes las grabaciones, ejecuta `python .github/demo_wave.py` para generar las gráficas. Revisa la duración y los picos, mide otra vez la sonoridad integrada de cada archivo con `ffmpeg -i ARCHIVO.wav -af ebur128 -f null -` y actualiza la ficha y la guía antes de regenerar los índices.

## Conectar Google Analytics 4

1. Abre [Analytics](https://analytics.google.com/) con la cuenta del estudio. Revisa en Administrar → Flujos de datos si ya existe un flujo web para `https://edstudiosanimation.com/`. Usa el identificador de medición que empieza por G-. Evita crear un duplicado. En un flujo nuevo dedicado a esta web, desactiva la [medición mejorada](https://support.google.com/analytics/answer/9216061?hl=es) para evitar parámetros automáticos de enlaces salientes, formularios, búsquedas y videos. Si el flujo se comparte, revisa antes a qué otros sitios afectaría el cambio.
2. En la raíz del repositorio, consulta el estado local o escribe el identificador público. Sustituye el ejemplo entre comillas. Nunca guardes aquí claves de API, credenciales, códigos de acceso ni secretos del protocolo de medición.

```powershell
python .github/configure_seo.py
python .github/configure_seo.py --ga4 "G-REEMPLAZAR_CON_EL_ID"
```

3. En Administrar → Definiciones personalizadas, crea cinco [dimensiones de evento](https://support.google.com/analytics/answer/14240153?hl=es). Usa como parámetros `ed_pagina`, `ed_canal`, `ed_fuente`, `ed_campana` y `ed_interes`. Las etiquetas visibles pueden ser Página, Canal, Fuente, Campaña e Interés de Ed Studios.
4. El módulo solo carga Google en el dominio HTTPS exacto después de aceptar «Métricas». La portada respeta una elección previa sin mostrar avisos. El pago, las invitaciones, los alias, Alpha Check y Specter quedan fuera. Al rechazar o retirar se detiene la medición. GPC y DNT también la deshabilitan. Las referencias conocidas se limitan a dominios, y la ubicación de cada página a su URL canónica. Para apagar la integración desde el sitio, ejecuta `python .github/configure_seo.py --off` y publica la versión actualizada.
5. Tras publicar, abre la ficha de IX-Trezzor en una sesión nueva, acepta y comprueba en **Tiempo real** una vista de página y `view_item`. Reproduce OFF y ON para ver `demo_start` y `demo_compare`. El clic de compra genera `begin_checkout`. El clic de correo genera `contact_click`. Considera ambos eventos de intención. Contrasta ventas con pagos confirmados y consultas con mensajes recibidos. Evita sumar precios de productos vistos como ingresos.

## Verificación de buscadores y dominio

Usa la propiedad de [Search Console](https://search.google.com/search-console/) con prefijo `https://edstudiosanimation.com/` para el método de [etiqueta HTML](https://support.google.com/webmasters/answer/9008080?hl=es). Para una propiedad de dominio, usa la verificación por DNS. En [Bing Webmaster Tools](https://www.bing.com/webmasters/) puedes importar una propiedad ya verificada o usar su etiqueta. Solo si eliges las etiquetas, sustituye cada marcador por el valor público del atributo `content`.

```powershell
python .github/configure_seo.py --google "VALOR-DE-GOOGLE"
python .github/configure_seo.py --bing "VALOR-DE-BING"
```

Después de publicar, ejecuta `python .github/check_public.py` para comparar los archivos del dominio con el proyecto local. Es una comprobación de lectura. Verifica la propiedad, envía `https://edstudiosanimation.com/sitemap.xml` e inspecciona el producto, la guía, el estudio y Perla Negra. Revisa después las consultas, los clics y las páginas indexadas. El archivo opcional `llms.txt` describe la oferta a lectores que lo consulten. Los permisos de rastreo se definen en `robots.txt`.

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

Los archivos `subir.bat` y `subir_turbo.bat` preparan todos los archivos y envían `main`. No los ejecutes desde una rama de revisión esperando que publiquen esa rama. Revisa la rama y los cambios antes de decidir qué integrar en `main`.
