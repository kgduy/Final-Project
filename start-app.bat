@echo off
chcp 65001 >nul
setlocal

cd /d "%~dp0"

echo ==================================================
echo   KHOI CHAY HE THONG LOP HOC TRUC TUYEN (MERN)
echo ==================================================

if not exist "backend\.env" (
    if exist "backend\.env.example" (
        echo [1/4] Tao file backend\.env tu .env.example...
        copy /Y "backend\.env.example" "backend\.env" >nul
    )
)

if not exist "backend\node_modules" (
    echo [2/4] Cai dat thu vien Backend...
    call npm install --prefix "backend"
)

if not exist "frontend\node_modules" (
    echo [3/4] Cai dat thu vien Frontend...
    call npm install --prefix "frontend"
)

echo [4/4] Dang khoi dong Backend (port 5000) va Frontend (port 5173)...
start "OnlineClassroom - Backend" /D "%~dp0backend" cmd /k "npm run dev"
timeout /t 2 /nobreak >nul
start "OnlineClassroom - Frontend" /D "%~dp0frontend" cmd /k "npm run dev"
timeout /t 3 /nobreak >nul
start "" "http://localhost:5173"

echo.
echo Da khoi dong xong! Trinh duyet se tu dong mo http://localhost:5173
echo Dong 2 cua so Backend/Frontend khi muon dung ung dung.
pause
