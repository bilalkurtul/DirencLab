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
echo [DirencLab] Gelistirme sunucusu baslatiliyor...
call npm run dev -- --open
