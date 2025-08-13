# Testing Connection Functionality

## Test QR Code Data

To test the manual connection functionality, you can use this sample data:

**IP Address:** `192.168.1.100` (replace with your actual IP)
**Secret Key:** `test-key-12345`

## Expected QR Code JSON Format:
```json
{
  "ip": "192.168.1.100",
  "key": "test-key-12345",
  "port": 8080
}
```

## Testing Steps:

1. Start the mac app: `npm run dev`
2. Navigate to QR Scanner page
3. Enter the IP and key manually in the "Manual Connection" section
4. Click "Connect Manually"
5. Check the console for connection attempts and error messages

## Common Issues and Solutions:

### Issue 1: "Connect Manually" does nothing
- **Fixed**: Added proper error handling and console logging
- **Fixed**: Added connection timeout and better error messages
- **Fixed**: Added validation for IP and key inputs

### Issue 2: QR Scanner camera opens but doesn't scan
- **Fixed**: Added camera permission handling
- **Fixed**: Added error callbacks for webcam issues
- **Fixed**: Added console logging for QR detection

### Issue 3: Connection attempts fail silently
- **Fixed**: Added comprehensive logging in WebSocketService
- **Fixed**: Added connection timeout (10 seconds)
- **Fixed**: Added detailed error messages for different failure types

## Debug Console Commands:

To test the connection logic directly in browser console:

```javascript
// Test WebSocket connection manually
const ws = new WebSocket('ws://192.168.1.100:8080');
ws.onopen = () => console.log('Connected');
ws.onerror = (err) => console.error('Error:', err);
ws.onclose = (event) => console.log('Closed:', event.code, event.reason);
```
