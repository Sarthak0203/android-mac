#!/bin/bash

# Android-Mac Continuity Bridge Build Script

echo "🔨 Building Android-Mac Continuity Bridge for production..."

# Build Android APK
echo "📱 Building Android APK..."
cd android-app

echo "🧹 Cleaning previous builds..."
cd android && ./gradlew clean && cd ..

echo "📦 Building release APK..."
npx react-native build-android --mode=release

if [ $? -eq 0 ]; then
    echo "✅ Android APK built successfully!"
    APK_PATH="android/app/build/outputs/apk/release/app-release.apk"
    if [ -f "$APK_PATH" ]; then
        echo "📍 APK location: $APK_PATH"
        
        # Copy APK to project root for easy access
        cp "$APK_PATH" "../android-continuity-bridge.apk"
        echo "📍 APK copied to: ../android-continuity-bridge.apk"
    fi
else
    echo "❌ Android build failed!"
    exit 1
fi

cd ..

# Build macOS App
echo "💻 Building macOS app..."
cd mac-app

echo "📦 Building React app..."
npm run build

if [ $? -ne 0 ]; then
    echo "❌ React build failed!"
    exit 1
fi

echo "📦 Building Electron app..."
npm run build:electron

if [ $? -eq 0 ]; then
    echo "✅ macOS app built successfully!"
    echo "📍 App location: dist/"
    
    # List built files
    if [ -d "dist" ]; then
        echo "📁 Built files:"
        ls -la dist/
    fi
else
    echo "❌ macOS build failed!"
    exit 1
fi

cd ..

echo ""
echo "🎉 Build complete!"
echo ""
echo "📱 Android APK: android-continuity-bridge.apk"
echo "💻 macOS App: mac-app/dist/"
echo ""
echo "🚀 You can now distribute these apps!"
