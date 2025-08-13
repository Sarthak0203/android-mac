#!/bin/bash

# Android-Mac Continuity Bridge Setup Script

echo "🚀 Setting up Android-Mac Continuity Bridge..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ first."
    echo "Visit: https://nodejs.org/"
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node --version | cut -d 'v' -f 2 | cut -d '.' -f 1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js version 18+ is required. Current version: $(node --version)"
    exit 1
fi

echo "✅ Node.js $(node --version) detected"

# Setup Android App
echo "📱 Setting up Android app..."
cd android-app

if [ ! -f "package.json" ]; then
    echo "❌ Android app package.json not found!"
    exit 1
fi

echo "📦 Installing Android app dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Failed to install Android app dependencies"
    exit 1
fi

echo "✅ Android app dependencies installed"

# Check if React Native CLI is available
if ! command -v react-native &> /dev/null; then
    echo "📦 Installing React Native CLI..."
    npm install -g react-native-cli
fi

cd ..

# Setup macOS App
echo "💻 Setting up macOS app..."
cd mac-app

if [ ! -f "package.json" ]; then
    echo "❌ macOS app package.json not found!"
    exit 1
fi

echo "📦 Installing macOS app dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Failed to install macOS app dependencies"
    exit 1
fi

echo "✅ macOS app dependencies installed"

cd ..

echo ""
echo "🎉 Setup complete!"
echo ""
echo "Next steps:"
echo "1. 📱 Build and run the Android app:"
echo "   cd android-app"
echo "   npm run android"
echo ""
echo "2. 💻 Run the macOS app:"
echo "   cd mac-app"
echo "   npm run dev"
echo ""
echo "3. 🔗 Connect your devices:"
echo "   - Ensure both devices are on the same WiFi network"
echo "   - Open both apps"
echo "   - Scan the QR code from Android with the Mac app"
echo ""
echo "📖 For detailed instructions, see README.md"
