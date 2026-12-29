@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo [DirencLab] Bagimliliklar kuruluyor...
where node >nul 2>nul
if errorlevel 1 (
  echo Hata: Node.js bulunamadi. Lutfen Node.js LTS kurun.
  pause
  exit /b 1
)
call npm install
if errorlevel 1 (
  echo Kurulum sirasinda hata olustu.
  pause
  exit /b 1
)
echo Kurulum tamamlandi. Uygulamayi Baslat.cmd ile acabilirsiniz.
pause
