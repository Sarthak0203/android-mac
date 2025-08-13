# Android-Mac Continuity Bridge - Development Guide

This guide provides detailed instructions for setting up, developing, and building the Android-Mac Continuity Bridge.

## 🏗️ Project Structure

```
android-mac/
├── android-app/                 # Expo React Native Android application
│   ├── src/
│   │   ├── services/           # WebSocket, file transfer, encryption services
│   │   └── components/         # React Native UI components
│   ├── app.json               # Expo configuration
│   └── package.json
├── mac-app/                    # Electron macOS application
│   ├── src/
│   │   ├── main/              # Electron main process
│   │   ├── backend/           # Express server, WebSocket server
│   │   ├── components/        # React UI components
│   │   └── services/          # Backend services
│   ├── public/                # Static assets
│   └── package.json
├── setup.sh / setup.bat       # Setup scripts
├── build.sh                   # Build script
└── README.md                  # Main documentation
```

## 🛠️ Prerequisites

### Required Software

1. **Node.js 18+**
   - Download from [nodejs.org](https://nodejs.org/)
   - Verify installation: `node --version`

2. **Expo Development Environment**
   - Install Expo CLI: `npm install -g @expo/cli`
   - Install Expo Go app on your Android device
   - Follow [Expo Installation Guide](https://docs.expo.dev/get-started/installation/)

3. **For macOS Development**
   - Xcode Command Line Tools: `xcode-select --install`
   - Electron: Installed via npm

4. **Git** (for version control)
   - Download from [git-scm.com](https://git-scm.com/)

### System Requirements

- **Android Device**: Android 6.0+ (API level 23+)
- **macOS**: macOS 10.14+
- **RAM**: 8GB+ recommended
- **Storage**: 5GB+ free space

## 🚀 Quick Setup

### Automated Setup

Run the setup script for your platform:

**macOS/Linux:**
```bash
./setup.sh
```

**Windows:**
```batch
setup.bat
```

### Manual Setup

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd android-mac
   ```

2. **Setup Android app:**
   ```bash
   cd android-app
   npm install --legacy-peer-deps
   cd ..
   ```

3. **Setup macOS app:**
   ```bash
   cd mac-app
   npm install
   cd ..
   ```

## 🏃‍♂️ Running in Development

### Start the macOS App

```bash
cd mac-app
npm run dev
```

This will:
- Start the React development server (port 3000)
- Launch the Electron app
- Start the WebSocket server (port 8080)
- Start the file transfer server (port 3001)

### Start the Android App

1. **Install Expo CLI globally** (if not already installed):
   ```bash
   npm install -g @expo/cli
   ```

2. **Connect your Android device** or start an emulator

3. **Run the app with Expo:**
   ```bash
   cd android-app
   npm start
   ```
   Then scan the QR code with Expo Go app on your device.

4. **Alternative - Run directly on Android:**
   ```bash
   npm run android
   ```

For detailed setup instructions, see [android-app/EXPO_SETUP.md](android-app/EXPO_SETUP.md)

## 🔧 Development Workflow

### Android App Development

1. **React Native Code**: Edit files in `android-app/src/`
2. **Expo Configuration**: Edit `android-app/app.json` for permissions and settings
3. **Hot Reload**: Automatically enabled with Expo development server
4. **Debug Menu**: Shake device or press `Cmd+D` in Expo Go app
5. **Expo DevTools**: Available at `http://localhost:19002` when running `npm start`

### macOS App Development

1. **Frontend**: Edit React components in `mac-app/src/`
2. **Backend**: Edit services in `mac-app/src/backend/`
3. **Electron Main**: Edit `mac-app/src/main/main.js`
4. **Hot Reload**: Automatically enabled in development

### Common Development Tasks

#### Adding New Features

1. **Android Side:**
   - Add React Native component in `android-app/src/components/`
   - Add service logic in `android-app/src/services/`
   - Update Expo configuration in `android-app/app.json` if new permissions needed

2. **macOS Side:**
   - Add React component in `mac-app/src/components/`
   - Add backend service in `mac-app/src/backend/`
   - Update IPC handlers in `mac-app/src/main/main.js`

#### Debugging

1. **Android Debug:**
   - Use Expo DevTools: Open `http://localhost:19002` in browser
   - React Native Debugger: Shake device and select "Debug"
   - View logs: Check terminal where `npm start` is running
   - Expo logs: Use `npx expo logs` for device logs

2. **macOS Debug:**
   - Electron DevTools: `Cmd+Option+I`
   - Backend logs: Check terminal output
   - React DevTools: Available in browser

## 📦 Building for Production

### Android APK

#### Development Build (Recommended)
```bash
cd android-app

# Create development build
npx expo prebuild
npx expo run:android

# Or build APK directly
npx expo build:android --type apk
```

#### EAS Build (Cloud Build)
```bash
# Install EAS CLI
npm install -g eas-cli

# Login to Expo account
eas login

# Configure build
eas build:configure

# Build APK
eas build --platform android --profile preview
```

#### Local Build (Advanced)
```bash
# Generate signing key (first time only)
cd android-app
npx expo prebuild
cd android/app
keytool -genkey -v -keystore my-release-key.keystore -alias my-key-alias -keyalg RSA -keysize 2048 -validity 10000

# Build release APK
cd ../..
npx expo run:android --variant release
```

### macOS App

1. **Build for distribution:**
   ```bash
   cd mac-app
   npm run dist
   ```

2. **App location:** `mac-app/dist/`

### Automated Build

Use the build script:
```bash
./build.sh
```

## 🔐 Security Implementation

### Encryption

- **Algorithm**: AES-256 encryption
- **Key Exchange**: QR code with local network IP + secret key
- **Message Integrity**: HMAC verification
- **Implementation**: `crypto-js` library

### Network Security

- **Local Only**: All communication restricted to local network
- **No Cloud**: Zero external dependencies
- **Self-Signed TLS**: Optional HTTPS for file transfers
- **IP Validation**: Restrict connections to local IP ranges

### Privacy

- **No Telemetry**: No usage tracking or analytics
- **Local Storage**: All data stored locally
- **No Logs**: Optional logging for debug only
- **Ephemeral Keys**: Session-based encryption keys

## 🧪 Testing

### Unit Tests

Run tests for both applications:

```bash
# Android app tests
cd android-app
npm test

# macOS app tests
cd mac-app
npm test
```

### Integration Testing

1. **Network Connectivity**: Test on different WiFi networks
2. **File Transfer**: Test various file types and sizes
3. **Notification Sync**: Test with different Android apps
4. **Clipboard Sync**: Test text and formatted content
5. **Security**: Test encryption/decryption

### Manual Testing Checklist

- [ ] QR code pairing works
- [ ] Manual connection works
- [ ] Notifications sync in real-time
- [ ] Files transfer successfully
- [ ] Clipboard syncs bidirectionally
- [ ] App survives network disconnection
- [ ] Settings persist between sessions
- [ ] Apps handle errors gracefully

## 🐛 Troubleshooting

### Common Issues

1. **"Metro bundler not found"**
   ```bash
   npm install -g @expo/cli
   npx expo install --fix
   ```

2. **"Expo CLI not found"**
   ```bash
   npm install -g @expo/cli
   ```

3. **"Expo dependencies conflict"**
   ```bash
   npm install --legacy-peer-deps
   npx expo install --fix
   ```

4. **"Android SDK not found"** (only for `expo run:android`)
   - Install Android Studio
   - Set ANDROID_HOME environment variable
   - Or use Expo Go app instead

3. **"Permission denied" for notification access**
   - Enable notification access in Android Settings
   - Go to Settings > Apps > Special access > Notification access

4. **WebSocket connection fails**
   - Check both devices on same network
   - Verify firewall settings
   - Check IP address in QR code

5. **File transfer fails**
   - Check storage permissions on Android
   - Verify download folder permissions on Mac
   - Check network connectivity

### Debug Mode

Enable debug logging:

1. **Android**: Set `__DEV__` flag or add console logs
2. **macOS**: Check terminal output and Electron DevTools

### Log Files

- **Android**: Use `adb logcat` or React Native logs
- **macOS**: Check `~/Library/Logs/android-mac-bridge/`

## 🤝 Contributing

### Development Guidelines

1. **Code Style**: Use ESLint and Prettier
2. **Commits**: Use conventional commit messages
3. **Testing**: Add tests for new features
4. **Documentation**: Update README and comments

### Pull Request Process

1. Fork the repository
2. Create feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open Pull Request

### Issue Reporting

Include:
- Device information (Android version, macOS version)
- Steps to reproduce
- Expected vs actual behavior
- Logs and screenshots

## 📚 Additional Resources

- [React Native Documentation](https://reactnative.dev/docs/getting-started)
- [Electron Documentation](https://www.electronjs.org/docs)
- [Android Developer Guide](https://developer.android.com/guide)
- [Node.js Documentation](https://nodejs.org/en/docs/)

## 📄 License

MIT License - see LICENSE file for details.

## 🆘 Support

For help and support:
1. Check the troubleshooting section
2. Search existing issues
3. Create a new issue with detailed information
4. Join the community discussions
