@echo off
setlocal EnableExtensions DisableDelayedExpansion
pushd "%~dp0" || exit /b 1
echo Ed Studios - Sincronizacion con GitHub
echo.

rem No mezclar el commit de la rama abierta con el envio de otra rama.
set "rama="
for /f "delims=" %%B in ('git branch --show-current') do set "rama=%%B"
if not defined rama goto error
if not "%rama%"=="main" goto otra_rama

git pull --ff-only origin main
if errorlevel 1 goto error
git add .
if errorlevel 1 goto error
git diff --cached --quiet
if errorlevel 2 goto error
if not errorlevel 1 goto enviar

if /i "%~1"=="--turbo" goto automatico
:comentario
set "mensaje="
set /p "mensaje=Escribe tu comentario para este cambio: "
if not defined mensaje goto comentario
setlocal EnableDelayedExpansion
git commit -m "!mensaje!"
if errorlevel 1 goto error
endlocal
goto enviar

:automatico
git commit -m "Actualizacion automatica: %date% %time%"
if errorlevel 1 goto error

:enviar
set "localsha="
set "remotosha="
for /f %%H in ('git rev-parse refs/heads/main') do set "localsha=%%H"
if not defined localsha goto error
git push origin refs/heads/main:refs/heads/main
if errorlevel 1 goto error
for /f %%H in ('git ls-remote --exit-code --heads origin refs/heads/main') do set "remotosha=%%H"
if not defined remotosha goto verificar
if not "%remotosha%"=="%localsha%" goto verificar
echo.
echo Confirmado en GitHub. La rama main contiene la revision %localsha:~0,7%.
echo GitHub Pages puede tardar en servirla. Comprueba el dominio con:
echo python .github/check_public.py
set "resultado=0"
goto fin

:otra_rama
echo No se envio nada. La rama actual es "%rama%".
echo El sitio se publica desde main. Revisa e integra tus cambios en main antes de subirlos.
set "resultado=2"
goto fin

:verificar
echo Git acepto el envio pero no se pudo confirmar la revision en el servidor.
echo Revisa el historial de main y GitHub Actions antes de repetirlo.
set "resultado=3"
goto fin

:error
echo La sincronizacion se detuvo. Revisa el mensaje de Git antes de reintentar.
set "resultado=1"

:fin
popd
pause
exit /b %resultado%
