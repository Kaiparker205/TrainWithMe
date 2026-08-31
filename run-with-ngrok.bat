@echo off
echo ========================================================
echo   Starting Next.js Dev Server with Ngrok Tunnel
echo ========================================================
echo.

REM Free up port 3000 if it is already in use
echo [0/3] Checking if port 3000 is in use...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":3000" ^| findstr "LISTENING"') do (
    echo Port 3000 is occupied by PID %%a. Freeing port...
    taskkill /F /PID %%a >nul 2>&1
)

REM Start Next.js dev server in background
echo [1/3] Starting Next.js development server...
start "Next.js Dev Server" cmd /k "npm run dev"

REM Wait 5 seconds for server to start (using ping to avoid the Windows timeout command overflow bug)
echo Waiting for server to start...
ping 127.0.0.1 -n 6 >nul

REM Start ngrok on port 3000 in background (using npx to automatically install/run if not in PATH)
echo [2/3] Starting ngrok tunnel...
start "Ngrok Tunnel" cmd /k "npx -y ngrok http 3000"

REM Wait for ngrok to initialize and retrieve the tunnel URL
echo [3/3] Waiting for ngrok tunnel to be established...
powershell -NoProfile -Command "$url = ''; for ($i = 0; $i -lt 15; $i++) { Write-Host -NoNewline '.'; try { $t = Invoke-RestMethod -Uri 'http://127.0.0.1:4040/api/tunnels' -ErrorAction Stop; $url = ($t.tunnels | Where-Object { $_.proto -eq 'https' } | Select-Object -First 1).public_url; if (-not $url -and $t.tunnels.Count -gt 0) { $url = $t.tunnels[0].public_url }; if ($url) { break } } catch {} Start-Sleep -Seconds 1 }; Write-Host ''; if ($url) { Write-Host '========================================================'; Write-Host '  Ngrok Tunnel Established Successfully!'; Write-Host ('  Public URL: ' + $url); Write-Host '========================================================'; Write-Host ''; $choice = Read-Host 'Do you want to open this link in your browser? (Y/N)'; if ($choice -match '^[yY]') { Write-Host 'Opening browser...'; Start-Process $url } } else { Write-Host 'WARNING: Failed to retrieve ngrok public URL.'; Write-Host 'Please check the newly opened \"Ngrok Tunnel\" command prompt window for errors.'; Write-Host 'Common causes:'; Write-Host '  1. ngrok is not installed or not in your system PATH.'; Write-Host '  2. You need to sign up at ngrok.com and add your authtoken:'; Write-Host '     ngrok config add-authtoken <your-token>'; Write-Host '  3. Port 3000 is already in use by another process.'; Write-Host ''; Read-Host 'Press Enter to continue...' }"


