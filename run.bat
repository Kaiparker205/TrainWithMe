@echo off
echo ========================================
echo   TrainProject - Startup Script
echo ========================================
echo.

REM Clean .next directory to fix build cache issues
echo [0/5] Cleaning build cache...
if exist ".next" (
    rmdir /s /q .next
    echo Build cache cleaned.
) else (
    echo No build cache to clean.
)
echo.

REM Check if node_modules exists
if not exist "node_modules" (
    echo [1/5] Installing dependencies...
    call npm install
    if errorlevel 1 (
        echo ERROR: Failed to install dependencies
        pause
        exit /b 1
    )
    echo.
) else (
    echo [1/5] Dependencies already installed, skipping...
    echo.
)

REM Check if .env exists
if not exist ".env" (
    echo [2/5] WARNING: .env file not found!
    echo Please copy .env.example to .env and configure your environment variables.
    echo.
    choice /C YN /M "Do you want to continue without .env"
    if errorlevel 2 exit /b 1
) else (
    echo [2/5] .env file found.
    echo.
    echo [2/5] Checking DATABASE_URL in .env...
    findstr /C:"DATABASE_URL" .env >nul
    if errorlevel 1 (
        echo WARNING: DATABASE_URL not found in .env file!
        echo Please configure your database connection in .env
        echo.
        choice /C YN /M "Do you want to continue without database"
        if errorlevel 2 exit /b 1
    ) else (
        echo DATABASE_URL found in .env.
    )
    echo.
)

REM Run Prisma database push
echo [3/5] Setting up database...
call npx prisma db push
if errorlevel 1 (
    echo WARNING: Database setup failed. Continuing anyway...
)
echo.

REM Run Prisma seed
echo [4/5] Seeding database...
call npx prisma db seed
if errorlevel 1 (
    echo WARNING: Database seeding failed. Continuing anyway...
)
echo.

REM Seed AI prompts
echo [4/5] Seeding AI prompts...
call npm run seed:prompts
if errorlevel 1 (
    echo WARNING: AI prompt seeding failed. Continuing anyway...
)
echo.

REM Start development server
echo [5/5] Starting development server...
echo.
echo ========================================
echo   Server starting at http://localhost:3000
echo   Press Ctrl+C to stop the server
echo ========================================
echo.

call npm run dev

pause
