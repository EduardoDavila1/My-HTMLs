@echo off
setlocal EnableExtensions DisableDelayedExpansion
echo MODO TURBO
call "%~dp0subir.bat" --turbo
exit /b %errorlevel%
