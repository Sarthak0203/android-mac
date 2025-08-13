# Apple Ecosystem-like Call Management Setup

This guide will help you set up the enhanced call detection and management system that allows you to receive, answer, and manage phone calls from your Mac, just like the Apple ecosystem.

## 🎯 Features Overview

- **Real-time Call Detection**: Automatically detects incoming and outgoing calls on Android
- **Mac Call Interface**: Beautiful call interface on Mac with contact information
- **Call Controls**: Answer, decline, and hang up calls directly from Mac
- **Audio Routing**: Route call audio to Mac speakers and microphone
- **Call History**: Synchronized call history between devices
- **Notifications**: Native Mac notifications for all calls

## 📋 Prerequisites

### Android Device Requirements
- Android 6.0 (API level 23) or higher
- Phone permissions (automatically requested)
- Microphone permission (for audio routing)
- Same WiFi network as Mac

### Mac Requirements
- macOS 10.15 or higher
- Node.js 16+ installed
- SoX audio library (optional, for better audio quality)

### Optional Audio Dependencies
Install SoX for enhanced audio quality:
```bash
brew install sox
```

## 🚀 Quick Setup

### 1. Update Android App

The enhanced call service is automatically initialized. If native modules are not available, it will fallback to the Expo Go compatible service.

### 2. Update Mac App

The Mac app now includes:
- Enhanced call interface with audio controls
- Audio routing service
- Real-time call state synchronization

### 3. Test the System

1. **Connect Devices**: 
   - Scan QR code to pair Android device with Mac
   - Ensure both devices are on the same WiFi network

2. **Test Incoming Call**:
   - Have someone call your Android device
   - You should see the call interface appear on your Mac
   - Try answering the call from Mac

3. **Test Audio Routing**:
   - When you answer a call from Mac, audio should route to Mac speakers
   - Test the mute button and volume controls

## 🔧 Configuration

### Audio Quality Settings

You can adjust audio quality in the call interface:
- **Low Quality**: 22kHz (lower bandwidth)
- **Medium Quality**: 44kHz (balanced)
- **High Quality**: 48kHz (best quality, higher bandwidth)

### Permission Requirements

#### Android Permissions
The app will request these permissions automatically:
- `READ_PHONE_STATE` - Detect call state changes
- `CALL_PHONE` - Make calls (for dialer integration)
- `READ_CALL_LOG` - Access call history
- `PROCESS_OUTGOING_CALLS` - Detect outgoing calls
- `RECORD_AUDIO` - Capture and route audio
- `MODIFY_AUDIO_SETTINGS` - Control audio routing
- `ANSWER_PHONE_CALLS` - Answer calls programmatically (Android 8+)
- `MANAGE_OWN_CALLS` - Advanced call management (Android 10+)

#### Mac Permissions
- **Microphone Access**: Required for audio input during calls
- **Network Access**: Required for WebSocket communication

## 📱 Usage Guide

### Making and Receiving Calls

#### Incoming Calls
1. When someone calls your Android device, a call interface appears on Mac
2. Click the green **Answer** button to accept the call
3. Audio will automatically route to your Mac
4. Use the mute button and volume slider to control audio
5. Click the red **Hang Up** button to end the call

#### Outgoing Calls
1. Outgoing calls initiated on Android will appear on Mac
2. You can monitor the call status and duration
3. End the call from either device

#### Call Controls
- **Answer**: Accept incoming calls
- **Decline**: Reject incoming calls  
- **Hang Up**: End active calls
- **Mute/Unmute**: Toggle microphone
- **Volume**: Adjust call audio volume

### Audio Management

#### Automatic Audio Routing
- When you answer a call from Mac, audio automatically routes to Mac
- Microphone input is captured from Mac and sent to Android
- Audio quality adapts based on network conditions

#### Manual Audio Controls
- **Volume Slider**: Adjust call volume (0-100%)
- **Mute Button**: Toggle microphone on/off
- **Quality Indicator**: Shows current audio quality and status

## 🔍 Troubleshooting

### Call Detection Issues

**Problem**: Calls not detected on Android
- **Solution**: Check phone permissions in Android settings
- **Solution**: Restart the Android app to re-initialize call service
- **Solution**: Ensure app has notification access permissions

**Problem**: Call interface not appearing on Mac
- **Solution**: Check WebSocket connection status
- **Solution**: Ensure both devices are on same WiFi network
- **Solution**: Restart the Mac app

### Audio Routing Issues

**Problem**: No audio when answering from Mac
- **Solution**: Check microphone permissions on Mac
- **Solution**: Install SoX for better audio support: `brew install sox`
- **Solution**: Test with different audio quality settings

**Problem**: Poor audio quality
- **Solution**: Switch to lower quality setting for better stability
- **Solution**: Move devices closer to WiFi router
- **Solution**: Close other network-intensive applications

**Problem**: Audio cutting out
- **Solution**: Check WiFi signal strength
- **Solution**: Reduce audio quality setting
- **Solution**: Restart audio routing (hang up and answer again)

### Network Issues

**Problem**: Devices not connecting
- **Solution**: Ensure both devices are on same WiFi network
- **Solution**: Check firewall settings on Mac
- **Solution**: Try rescanning QR code to re-pair devices

**Problem**: Frequent disconnections
- **Solution**: Move devices closer to WiFi router
- **Solution**: Check for WiFi interference
- **Solution**: Restart WiFi router if necessary

## 🛠️ Advanced Configuration

### Custom Audio Settings

For advanced users, you can modify audio settings:

1. **Sample Rate**: Edit `MacAudioService.js` to change sample rate
2. **Buffer Size**: Adjust audio buffer size for latency vs quality
3. **Compression**: Enable audio compression for bandwidth savings

### Network Optimization

1. **QoS Settings**: Configure router QoS to prioritize audio traffic
2. **Port Configuration**: Use custom ports if defaults are blocked
3. **Bandwidth Monitoring**: Monitor network usage during calls

### Security Considerations

1. **Local Network Only**: All communication stays on local WiFi
2. **Encryption**: Messages are encrypted between devices
3. **No Cloud Services**: No data sent to external servers
4. **Firewall Friendly**: Uses standard ports for communication

## 📊 Performance Tips

### For Best Call Quality
1. Use 5GHz WiFi when available
2. Keep devices close to WiFi router
3. Close unnecessary apps during calls
4. Use wired ethernet on Mac if possible
5. Set audio quality to "medium" for balance

### For Best Battery Life
1. Lower audio quality setting
2. Minimize screen time during calls
3. Use "low power mode" if available
4. Close other apps while calling

## 🆘 Support

### Getting Help
1. Check console logs on both devices for error messages
2. Test with different phone numbers
3. Try different WiFi networks
4. Restart both applications

### Reporting Issues
When reporting issues, please include:
- Device models and OS versions
- Network configuration
- Console log output
- Steps to reproduce the problem

### Feature Requests
The system is designed to be extensible. Common requests include:
- Video call support
- Group call management
- Contact synchronization
- Call recording (where legal)

## 🎉 Conclusion

You now have a fully functional Apple ecosystem-like call management system! The enhanced call detection and audio routing provides a seamless experience for managing phone calls between your Android device and Mac.

The system automatically detects calls, routes audio, and provides intuitive controls - all while keeping your data secure on your local network.

Enjoy your new Android-Mac call continuity experience! 📞🎧
