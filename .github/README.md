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

Esto regenera `site/catalog.js`, `sitemap.xml` y `gaia/historia.local.js` para el uso local. Revisa también los archivos sin seguimiento. Se incluyen en la vista previa si Git no los ignora, pero GitHub solo recibe archivos guardados en la revisión enviada.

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
