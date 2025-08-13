// WebSocketService.js
// Handles connection and authentication to Android device

class WebSocketService {
  constructor() {
    this.ws = null;
    this.connected = false;
    this.authenticated = false;
    this.deviceInfo = null;
    this.onMessageCallback = null;
    this.onErrorCallback = null;
    this.onAuthCallback = null;
  }

  connect(ip, key, onMessage, onError, onAuth, onStatus) {
    return new Promise((resolve, reject) => {
      try {
        const wsUrl = `ws://${ip}:8080`;
        console.log('Attempting to connect to:', wsUrl);
        this.ws = new window.WebSocket(wsUrl);
      } catch (err) {
        console.error('WebSocket creation failed:', err);
        if (onError) onError(err);
        if (onStatus) onStatus('failed');
        return reject({ success: false, error: 'WebSocket creation failed' });
      }
      
      this.connected = false;
      this.authenticated = false;
      this.deviceInfo = null;
      this.onMessageCallback = onMessage;
      this.onErrorCallback = onError;
      this.onAuthCallback = onAuth;
      
      // Set timeout for connection
      const connectionTimeout = setTimeout(() => {
        if (!this.connected) {
          console.log('Connection timeout');
          if (this.ws) {
            this.ws.close();
          }
          if (onStatus) onStatus('timeout');
          reject({ success: false, error: 'Connection timeout - check IP address and network' });
        }
      }, 10000); // 10 second timeout

      if (onStatus) onStatus('connecting');

      this.ws.onopen = () => {
        clearTimeout(connectionTimeout);
        this.connected = true;
        console.log('WebSocket connected, sending auth...');
        if (onStatus) onStatus('connected');
        
        // Send authentication message
        this.ws.send(JSON.stringify({
          type: 'auth',
          deviceType: 'mac',
          key: key
        }));
      };

      this.ws.onmessage = (event) => {
        let msg;
        try {
          msg = JSON.parse(event.data);
          console.log('WebSocket message received:', msg);
        } catch (err) {
          console.error('Failed to parse message:', err);
          if (onError) onError(err);
          return;
        }
        
        if (msg.type === 'auth_response') {
          if (msg.success) {
            this.authenticated = true;
            console.log('Authentication successful');
            if (this.onAuthCallback) this.onAuthCallback(true);
            if (onStatus) onStatus('authenticated');
            resolve({ success: true });
          } else {
            this.authenticated = false;
            console.log('Authentication failed:', msg.message);
            if (this.onAuthCallback) this.onAuthCallback(false);
            if (onStatus) onStatus('auth_failed');
            reject({ success: false, error: msg.message || 'Authentication failed' });
          }
        } else {
          if (this.onMessageCallback) this.onMessageCallback(msg);
        }
      };

      this.ws.onerror = (err) => {
        clearTimeout(connectionTimeout);
        console.error('WebSocket error:', err);
        this.connected = false;
        if (onError) onError(err);
        if (onStatus) onStatus('failed');
        
        // Provide more specific error messages
        let errorMessage = 'Failed to connect to device';
        if (err.type === 'error') {
          errorMessage = 'Network error - check if the device is reachable and on the same network';
        }
        
        reject({ success: false, error: errorMessage });
      };

      this.ws.onclose = (event) => {
        clearTimeout(connectionTimeout);
        console.log('WebSocket closed:', event.code, event.reason);
        this.connected = false;
        this.authenticated = false;
        if (onStatus) onStatus('closed');
        
        // Provide specific error messages based on close codes
        if (!this.authenticated && event.code !== 1000) {
          let errorMessage = 'Connection closed unexpectedly';
          
          if (event.code === 1006) {
            errorMessage = 'Connection failed - device may be offline or unreachable';
          } else if (event.code === 1002) {
            errorMessage = 'Connection rejected by device';
          } else if (event.reason) {
            errorMessage = `Connection closed: ${event.reason}`;
          }
          
          reject({ success: false, error: errorMessage });
        }
      };
    });
  }

  send(data) {
    if (this.ws && this.connected && this.authenticated) {
      this.ws.send(JSON.stringify(data));
    }
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
      this.connected = false;
      this.authenticated = false;
    }
  }
}

export default new WebSocketService();
