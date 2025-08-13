# Notification Testing Guide

## Overview
This guide explains how to test the notification functionality between Android and Mac devices using the built-in testing components.

## Features Added

### Android App - TestNotificationComponent
- **Local Test Notifications**: Send test notifications that work in Expo Go
- **Simulated App Notifications**: Test different types of notifications (Messages, Email, Social, Calls, System)
- **Connection Status**: View real-time connection status with Mac
- **Test History**: Track all sent and simulated notifications
- **Mac Sync Testing**: Verify notifications are properly sent to Mac

### Mac App - TestNotificationComponent  
- **Send to Android**: Send test notifications from Mac to Android device
- **Mac System Notifications**: Test local Mac notifications
- **Connection Monitoring**: Real-time connection status display
- **Test History**: Track all sent notifications and responses
- **Multiple Test Types**: Basic, Urgent, Call, Message, and System notifications

## How to Use

### Testing Android → Mac Notifications

1. **Open Android App**
   - Launch the Android app (works in Expo Go)
   - Scroll down to find the "🔔 Notification Testing" section

2. **Test Local Notifications**
   - Tap "📱 Send Local Test Notification"
   - This creates a real notification on Android that syncs to Mac

3. **Test Simulated Notifications**
   - Use buttons like "💬 Message", "📧 Email", "📸 Social", etc.
   - These simulate notifications from different apps
   - Check Mac app to see if they appear

### Testing Mac → Android Notifications

1. **Open Mac App**
   - Launch the Mac app and go to Dashboard
   - Find the "🔔 Notification Testing Suite" section

2. **Ensure Connection**
   - Verify "Android Device: Connected" shows green
   - If not connected, use QR code to connect first

3. **Send Test Notifications**
   - Click buttons like "📤 Basic Test", "🚨 Urgent Test", etc.
   - Check Android app to see notifications appear

4. **Test Mac Notifications**
   - Use "🖥️ Mac Basic", "🚨 Mac Urgent" buttons
   - These show local Mac system notifications

## Testing Scenarios

### Basic Functionality Test
1. Connect Android and Mac apps
2. Send a basic test notification from Mac to Android
3. Send a local notification from Android to Mac
4. Verify both directions work

### Call Notification Test
1. Use "📞 Call Test" button on Mac
2. Check Android receives call-style notification
3. Use "📞 Call" button on Android  
4. Verify Mac shows call notification with proper formatting

### Connection Recovery Test
1. Disconnect WiFi briefly
2. Reconnect and test notifications
3. Verify connection recovers automatically

### Notification Types Test
1. Test all notification types (Message, Email, Social, System)
2. Verify each type displays correctly on receiving device
3. Check notification history on both devices

## Troubleshooting

### No Notifications Appearing
- Check WiFi connection on both devices
- Verify devices are connected (green status indicators)
- Try reconnecting using QR code
- Check console logs for error messages

### Android Notifications Not Working
- Ensure notification permissions are granted
- Try using "Local Test Notification" first
- For Expo Go: Only local notifications work fully
- For development build: All notifications should work

### Mac Notifications Not Showing  
- Check System Preferences > Notifications
- Ensure app has notification permissions
- Try "Mac System" test buttons first

### Connection Issues
- Both devices must be on same WiFi network
- Check firewall settings on Mac
- Try regenerating QR code
- Restart both applications

## Development Notes

### For Expo Go Users
- Real notification interception is limited
- Local test notifications work fully
- Simulated notifications test the sync logic
- Use development build for full functionality

### For Development Build Users
- All notification features should work
- Real app notifications are intercepted
- Full testing capabilities available

### Technical Details
- Notifications sync via WebSocket connection
- Test notifications are marked with `testNotification: true`
- Call notifications get special formatting with emojis
- History is maintained locally on each device

## File Locations

### Android
- `src/components/TestNotificationComponent.jsx` - Main test component
- `src/services/NotificationService.js` - Notification handling
- `src/services/WebSocketService.js` - Mac communication

### Mac  
- `src/components/TestNotificationComponent.jsx` - Main test component
- `src/main/main.js` - IPC handlers for notifications
- `src/main/preload.js` - Electron API exposure
- `src/backend/WebSocketServer.js` - Android communication

## Future Enhancements
- Add notification sound testing
- Test notification actions/buttons
- Add notification scheduling
- Test notification persistence
- Add notification statistics
