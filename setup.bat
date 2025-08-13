@echo off
echo 🚀 Setting up Android-Mac Continuity Bridge...

:: Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed. Please install Node.js 18+ first.
    echo Visit: https://nodejs.org/
    pause
    exit /b 1
)

echo ✅ Node.js detected

:: Setup Android App
echo 📱 Setting up Android app...
cd android-app

if not exist "package.json" (
    echo ❌ Android app package.json not found!
    pause
    exit /b 1
)

echo 📦 Installing Android app dependencies...
call npm install

if %errorlevel% neq 0 (
    echo ❌ Failed to install Android app dependencies
    pause
    exit /b 1
)

echo ✅ Android app dependencies installed

cd ..

:: Setup macOS App
echo 💻 Setting up macOS app...
cd mac-app

if not exist "package.json" (
    echo ❌ macOS app package.json not found!
    pause
    exit /b 1
)

echo 📦 Installing macOS app dependencies...
call npm install

if %errorlevel% neq 0 (
    echo ❌ Failed to install macOS app dependencies
    pause
    exit /b 1
)

echo ✅ macOS app dependencies installed

cd ..

echo.
echo 🎉 Setup complete!
echo.
echo Next steps:
echo 1. 📱 Build and run the Android app:
echo    cd android-app
echo    npm run android
echo.
echo 2. 💻 Run the macOS app:
echo    cd mac-app
echo    npm run dev
echo.
echo 3. 🔗 Connect your devices:
echo    - Ensure both devices are on the same WiFi network
echo    - Open both apps
echo    - Scan the QR code from Android with the Mac app
echo.
echo 📖 For detailed instructions, see README.md
pause
