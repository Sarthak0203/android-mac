# Android-Mac Continuity Bridge

A secure, offline-only bridge that replicates Apple's iPhone–Mac continuity experience for Android–Mac users with privacy-first, LAN-only communication.

## 🚀 Features

### Android App (Expo React Native)
- **Notification Mirroring**: Real-time notification sync from Android to Mac
- **Call Sync**: Incoming/outgoing call notifications and history sync
- **File Transfer**: Send files from Android to Mac over local network
- **Clipboard Sync**: Seamless clipboard sharing between devices
- **QR Code Pairing**: Secure device pairing via QR codes
- **Camera Integration**: QR code scanning with expo-camera

### macOS App (Electron)
- **Notification Dashboard**: Unified notification feed from Android including calls
- **Call History**: View and manage synchronized call notifications
- **File Receiver**: Automatic file saving to designated folders
- **Clipboard Sync**: Bidirectional clipboard synchronization
- **Secure Pairing**: QR code scanning and manual key entry
- **Settings Panel**: Comprehensive feature toggles and configuration

## 🔐 Security & Privacy

- **LAN-Only Communication**: No data leaves your local network
- **End-to-End Encryption**: AES encryption for all data transfers
- **No Cloud Dependencies**: Zero reliance on external services
- **Local Storage**: All data stored locally with optional MongoDB logging
- **Self-Signed TLS**: Secure HTTPS communication over local network

## 📱 Android App Structure

```
android-app/
├── src/
│   ├── components/         # React Native UI components
│   ├── services/          # WebSocket, HTTP, and encryption services
│   ├── native/            # Native Android modules (Kotlin/Java)
│   └── utils/             # Helper functions and constants
├── android/
│   └── app/src/main/java/ # Native Android code
└── package.json
```

## 💻 macOS App Structure

```
mac-app/
├── src/
│   ├── main/              # Electron main process
│   ├── renderer/          # React frontend
│   ├── backend/           # Express server
│   └── services/          # WebSocket and encryption services
├── public/                # Static assets
└── package.json
```

## 🛠️ Installation & Setup

### Prerequisites
- Node.js 18+
- Expo CLI (`npm install -g @expo/cli`)
- Android Studio or Expo Go app
- Xcode Command Line Tools (macOS)
- Electron

### Android App Setup
```bash
cd android-app

# Install dependencies
npm install

# Install Expo CLI globally (if not already installed)
npm install -g @expo/cli

# Start development server
npm start

# Or run directly on Android device/emulator
npm run android
```

For detailed Expo setup instructions, see [android-app/EXPO_SETUP.md](android-app/EXPO_SETUP.md)

### macOS App Setup
```bash
cd mac-app
npm install
npm run dev        # Development mode
npm run build      # Production build
npm run dist       # Create .dmg installer
```

## 🔄 Usage Flow

1. **Install Apps**: Install both Android and macOS applications
2. **QR Pairing**: Android displays QR code with IP and secret key
3. **Connect**: Mac scans QR code to establish secure connection
4. **Sync**: Real-time notification, file, and clipboard synchronization
5. **Manage**: Use settings panels to configure features and preferences

## 🌐 Network Architecture

```
Android Device          Local Network          macOS Device
      │                      │                      │
   WebSocket ←─────────────────────────────→ WebSocket Server
      │                      │                      │
   HTTP Client ←──────────────────────────→ Express Server
      │                      │                      │
```

## 🔒 Security Implementation

- **Authentication**: One-time key exchange via QR codes
- **Encryption**: AES-256 encryption for all payloads
- **Network Security**: Local IP range validation
- **Certificate Pinning**: Self-signed TLS certificates
- **No External Dependencies**: Zero cloud service usage

## 📦 Dependencies

### Android (React Native)
- `react-native-document-picker`: File selection
- `react-native-websocket`: Real-time communication
- `react-native-qrcode-svg`: QR code generation
- `@react-native-clipboard/clipboard`: Clipboard access
- Custom native modules for system-level access

### macOS (Electron)
- `electron`: Desktop app framework
- `ws`: WebSocket client/server
- `express`: HTTP server for file transfers
- `clipboardy`: System clipboard access
- `react`: Frontend framework
- `tailwindcss`: UI styling

## 🏗️ Development

### Building for Production

#### Android APK
```bash
cd android-app
npx react-native build-android --mode=release
```

#### macOS DMG
```bash
cd mac-app
npm run dist
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details

## 🔍 Troubleshooting

### Common Issues
- **Connection Failed**: Ensure both devices are on the same network
- **File Transfer Errors**: Check folder permissions on macOS
- **Notification Issues**: Verify notification access permissions on Android

### Debug Mode
Enable debug logging in both apps for detailed connection information.

## 🚀 Future Enhancements

- [ ] Two-way file transfer (Mac → Android)
- [ ] Browser extension for "Send to Phone"
- [ ] CLI tools for automation
- [ ] Advanced screen mirroring features
- [ ] Multi-device support
