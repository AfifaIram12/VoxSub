@echo off
setlocal
title VoxSub Launcher
cd /d "%~dp0"

echo ========================================
echo   Starting VoxSub...
echo ========================================
echo.

:: Check prerequisites
where python >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python is not installed or not in PATH.
    pause
    exit /b 1
)

where npm >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js / npm is not installed or not in PATH.
    pause
    exit /b 1
)

:: First-time Python venv setup
if not exist "venv\Scripts\python.exe" (
    echo [Setup] Creating Python virtual environment...
    python -m venv venv
    if errorlevel 1 (
        echo [ERROR] Failed to create virtual environment.
        pause
        exit /b 1
    )
    call venv\Scripts\activate.bat
    python -m pip install --upgrade pip
    if exist "backend\requirements.txt" (
        echo [Setup] Installing backend dependencies...
        pip install -r backend\requirements.txt
    )
)

:: Ensure .env exists
if not exist ".env" (
    if exist ".env.example" (
        copy /Y ".env.example" ".env" >nul
        echo [Setup] Created .env from .env.example
    )
)

:: First-time Frontend setup
if not exist "node_modules\" (
    echo [Setup] Installing frontend dependencies...
    call npm install
    if errorlevel 1 (
        echo [ERROR] npm install failed.
        pause
        exit /b 1
    )
)

:: Start Backend and Frontend in separate windows
echo [1/3] Starting Backend  (http://127.0.0.1:8000)...
start "VoxSub Backend" cmd /k "call venv\Scripts\activate.bat && python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000"

echo [2/3] Starting Frontend (http://localhost:3000)...
start "VoxSub Frontend" cmd /k "npm run dev"

:: Wait until Frontend (3000) and Backend (8000) are listening (max 25s)
echo [3/3] Waiting for servers to be ready...
powershell -NoProfile -Command "$deadline = (Get-Date).AddSeconds(25); function Test-Port($p) { try { $c = [System.Net.Sockets.TcpClient]::new(); $ar = $c.BeginConnect('127.0.0.1', $p, $null, $null); $ok = $ar.AsyncWaitHandle.WaitOne(200); if ($ok -and $c.Connected) { $c.Close(); return $true }; $c.Close(); return $false } catch { return $false } }; while ((Get-Date) -lt $deadline) { if ((Test-Port 3000) -and (Test-Port 8000)) { exit 0 }; Start-Sleep -Milliseconds 300 }; exit 0"

:: Open default browser
echo Opening http://localhost:3000 in your browser...
start "" "http://localhost:3000"

echo.
echo VoxSub is running!
echo   Frontend: http://localhost:3000
echo   Backend:  http://127.0.0.1:8000
echo.
timeout /t 2 /nobreak >nul
endlocal
exit /b 0
