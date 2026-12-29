@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist node_modules (
  echo node_modules bulunamadi, once Kur.cmd calistiriliyor...
  call npm install
  if errorlevel 1 (
    pause
    exit /b 1
  )
)
echo [DirencLab] Tip kontrolu, testler ve derleme calistiriliyor...
call npm run typecheck
if errorlevel 1 goto fail
call npm run lint
if errorlevel 1 goto fail
call npm test
if errorlevel 1 goto fail
call npm run build
if errorlevel 1 goto fail
echo.
echo Tum kontroller basariyla gecti.
pause
exit /b 0
:fail
echo.
echo Bir veya daha fazla kontrol basarisiz oldu.
pause
exit /b 1
