# Background Limitations in Expo Go

## Current Issue
The clipboard sync works perfectly when the app is in the foreground, but breaks when you leave the app because:

1. **Expo Go suspends WebSocket connections** when the app goes to background
2. **Limited background processing** in Expo Go
3. **No persistent background services** in Expo Go

## Workarounds for Testing

### Method 1: Split Screen (Recommended for Testing)
1. Enable split-screen mode on your Android device
2. Have the clipboard app in one half of the screen
3. Use another app in the other half
4. Copy text in the other app - clipboard should sync immediately

### Method 2: Quick App Switching
1. Copy something in another app
2. Immediately switch back to the clipboard app
3. The clipboard sync should trigger when app becomes active

### Method 3: Manual Clipboard Check
- The app now checks clipboard when returning from background
- Any changes made while away should sync when you return

## Production Solution: Development Build

To get true background clipboard sync, create a development build:

```bash
# Install EAS CLI
npm install -g @expo/eas-cli

# Build development version
eas build --profile development --platform android

# Install the APK on your device for full background support
```

## Current Status
✅ Clipboard sync works perfectly in foreground
✅ App detects clipboard changes when returning from background  
⚠️ Real-time background sync requires development build (not Expo Go)
