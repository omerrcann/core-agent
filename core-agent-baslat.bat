@echo off
rem CORE AGENT baslatici: masaustu kisayolu bu dosyayi calistirir.
rem Ollama ve web sunucusu zaten calisiyorsa tekrar baslatmaz, sadece tarayiciyi acar.
setlocal
cd /d "%~dp0"

rem 1) Ollama yanit vermiyorsa tepsi uygulamasini baslat
powershell -NoProfile -Command "try { Invoke-WebRequest -UseBasicParsing http://127.0.0.1:11434/api/tags -TimeoutSec 2 | Out-Null; exit 0 } catch { exit 1 }"
if errorlevel 1 (
    start "" "%LOCALAPPDATA%\Programs\Ollama\ollama app.exe"
    timeout /t 4 >nul
)

rem 2) 8000 portunda sunucu yoksa arka planda (pencere acmadan) baslat.
powershell -NoProfile -Command "if (Get-NetTCPConnection -LocalPort 8000 -State Listen -ErrorAction SilentlyContinue) { exit 0 } else { exit 1 }"
if errorlevel 1 (
    start "" "%LOCALAPPDATA%\Programs\Python\Python313\pythonw.exe" "%~dp0sunucu.py"
    timeout /t 1 >nul
)

rem 3) Uygulamayi ac (sohbet gecmisi localhost:8000 adresinde saklandigi icin ayni adres)
start "" http://localhost:8000
