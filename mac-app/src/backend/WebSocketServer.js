const WebSocket = require('ws');
const EventEmitter = require('events');
const crypto = require('crypto');
const Store = require('electron-store');

class WebSocketServer extends EventEmitter {
  constructor() {
    super();
    this.wss = null;
    this.clients = new Map();
    this.secretKey = null;
    this.running = false;
    this.expectedDevices = new Map(); // Store expected device registrations
    this.store = new Store();
  }

  async start(port = 8080) {
    try {
      this.wss = new WebSocket.Server({ 
        port,
        perMessageDeflate: false,
      });

      this.wss.on('connection', (ws, request) => {
        const clientId = this.generateClientId();
        const clientInfo = {
          id: clientId,
          ws,
          authenticated: false,
          deviceType: null,
          connectedAt: new Date(),
        };

        this.clients.set(clientId, clientInfo);
        
        console.log(`Client connected: ${clientId} from ${request.socket.remoteAddress}`);

        ws.on('message', (data) => {
          this.handleMessage(clientId, data);
        });

        ws.on('close', () => {
          console.log(`Client disconnected: ${clientId}`);
          
          // Clear connected device from store if this was the connected device
          const connectedDevice = this.store.get('connectedDevice');
          if (connectedDevice && connectedDevice.id === clientId) {
            this.store.delete('connectedDevice');
          }
          
          this.clients.delete(clientId);
        });

        ws.on('error', (error) => {
          console.error(`WebSocket error for client ${clientId}:`, error);
          
          // Clear connected device from store if this was the connected device
          const connectedDevice = this.store.get('connectedDevice');
          if (connectedDevice && connectedDevice.id === clientId) {
            this.store.delete('connectedDevice');
          }
          
          this.clients.delete(clientId);
        });

        // Send welcome message
        this.sendToClient(clientId, {
          type: 'welcome',
          clientId,
          timestamp: Date.now(),
        });
      });

      this.running = true;
      console.log(`WebSocket server started on port ${port}`);
      
      // Setup ping interval
      this.setupPingInterval();
      
    } catch (error) {
      console.error('Failed to start WebSocket server:', error);
      throw error;
    }
  }

  handleMessage(clientId, data) {
    try {
      const client = this.clients.get(clientId);
      if (!client) return;

      const message = JSON.parse(data);

      // Handle encrypted messages
      if (message.encrypted && message.data) {
        if (!client.authenticated) {
          this.sendToClient(clientId, {
            type: 'error',
            message: 'Authentication required',
          });
          return;
        }

        try {
          const decryptedData = this.decrypt(message.data, this.secretKey);
          const decryptedMessage = JSON.parse(decryptedData);
          this.processMessage(clientId, decryptedMessage);
        } catch (error) {
          console.error('Decryption error:', error);
          this.sendToClient(clientId, {
            type: 'error',
            message: 'Decryption failed',
          });
        }
      } else {
        this.processMessage(clientId, message);
      }
    } catch (error) {
      console.error('Message handling error:', error);
    }
  }

  processMessage(clientId, message) {
    const client = this.clients.get(clientId);
    if (!client) return;

    switch (message.type) {
      case 'auth':
        this.handleAuthentication(clientId, message);
        break;
      
      case 'notification':
        if (client.authenticated) {
          // Check if this is a call notification
          if (message.callType || message.app === 'Phone') {
            this.emit('call', message);
          } else {
            this.emit('notification', message);
          }
        }
        break;
      
      case 'call':
        if (client.authenticated) {
          console.log('📞 Call received from Android:', message);
          this.emit('call', message);
        }
        break;
      
      case 'call_detected':
        if (client.authenticated) {
          console.log('📞 Call detected from Android:', message.call);
          this.emit('call', message.call);
        }
        break;
      
      case 'call_state_changed':
        if (client.authenticated) {
          console.log('📞 Call state changed:', message);
          this.emit('call_state_changed', message);
        }
        break;
      
      case 'call_ended':
        if (client.authenticated) {
          console.log('📞 Call ended:', message);
          this.emit('call_ended', message);
        }
        break;
      
      case 'audio_routing_enabled':
        if (client.authenticated) {
          console.log('🔊 Audio routing enabled on Android');
          this.emit('audio_routing_enabled', message);
        }
        break;
      
      case 'audio_routing_disabled':
        if (client.authenticated) {
          console.log('🔊 Audio routing disabled on Android');
          this.emit('audio_routing_disabled', message);
        }
        break;
      
      case 'call_action':
        if (client.authenticated) {
          console.log('📞 Call action received:', message.action);
          this.emit('call_action', message);
        }
        break;
      
      case 'clipboard':
        if (client.authenticated) {
          console.log('📋 Clipboard message received from Android:', message.content?.substring(0, 50) + (message.content?.length > 50 ? '...' : ''));
          this.emit('clipboard', message);
        } else {
          console.warn('⚠️ Unauthenticated client tried to send clipboard data');
        }
        break;
      
      case 'ping':
        this.sendToClient(clientId, { type: 'pong', timestamp: Date.now() });
        break;
      
      case 'pong':
        // Handle pong response - this is expected from ping/pong cycle
        break;
      
      default:
        console.log(`Unknown message type: ${message.type}`);
    }
  }

  handleAuthentication(clientId, message) {
    const client = this.clients.get(clientId);
    if (!client) return;

    // For simplicity, we'll accept any auth for now
    // In production, implement proper key verification
    client.authenticated = true;
    client.deviceType = message.deviceType;
    client.connectedAt = Date.now();

    // Store connected device info in electron store
    const deviceInfo = {
      id: clientId,
      deviceType: message.deviceType,
      ip: client.ws._socket?.remoteAddress?.replace('::ffff:', '') || 'unknown',
      connectedAt: client.connectedAt,
    };
    
    this.store.set('connectedDevice', deviceInfo);

    this.sendToClient(clientId, {
      type: 'auth_response',
      success: true,
      timestamp: Date.now(),
    });

    console.log(`Client authenticated: ${clientId} (${message.deviceType}) from ${deviceInfo.ip}`);
  }

  sendToClient(clientId, message) {
    const client = this.clients.get(clientId);
    if (!client || client.ws.readyState !== WebSocket.OPEN) {
      return false;
    }

    try {
      client.ws.send(JSON.stringify(message));
      return true;
    } catch (error) {
      console.error(`Error sending message to client ${clientId}:`, error);
      return false;
    }
  }

  sendToAllClients(message, filter = null) {
    let sent = 0;
    
    this.clients.forEach((client, clientId) => {
      if (client.ws.readyState === WebSocket.OPEN) {
        if (!filter || filter(client)) {
          if (this.sendToClient(clientId, message)) {
            sent++;
          }
        }
      }
    });
    
    return sent;
  }

  setupPingInterval() {
    setInterval(() => {
      this.sendToAllClients({ type: 'ping', timestamp: Date.now() });
    }, 30000); // Ping every 30 seconds
  }

  generateClientId() {
    return crypto.randomBytes(16).toString('hex');
  }

  encrypt(text, key) {
    const algorithm = 'aes-256-cbc';
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipher(algorithm, key);
    
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    return iv.toString('hex') + ':' + encrypted;
  }

  decrypt(encryptedData, key) {
    const algorithm = 'aes-256-cbc';
    const parts = encryptedData.split(':');
    const iv = Buffer.from(parts[0], 'hex');
    const encrypted = parts[1];
    
    const decipher = crypto.createDecipher(algorithm, key);
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  }

  getConnectedClients() {
    const clients = [];
    this.clients.forEach((client, clientId) => {
      clients.push({
        id: clientId,
        deviceType: client.deviceType,
        authenticated: client.authenticated,
        connectedAt: client.connectedAt,
      });
    });
    return clients;
  }

  isRunning() {
    return this.running;
  }

  getConnectedDevices() {
    const authenticatedClients = [];
    this.clients.forEach((client, clientId) => {
      if (client.authenticated) {
        authenticatedClients.push({
          id: clientId,
          deviceType: client.deviceType,
          connectedAt: client.connectedAt,
          ip: client.ws._socket?.remoteAddress?.replace('::ffff:', '') || 'unknown',
        });
      }
    });
    return authenticatedClients;
  }

  /**
   * Send call action to Android device
   */
  sendCallAction(action, callId, phoneNumber) {
    const androidClients = [];
    this.clients.forEach((client, clientId) => {
      if (client.authenticated && client.deviceType === 'android') {
        androidClients.push(clientId);
      }
    });

    if (androidClients.length === 0) {
      console.warn('📞 No authenticated Android clients to send call action to');
      return false;
    }

    const callActionMessage = {
      type: 'call_action_request',
      action: action,
      callId: callId,
      phoneNumber: phoneNumber,
      timestamp: Date.now(),
    };

    androidClients.forEach(clientId => {
      this.sendToClient(clientId, callActionMessage);
      console.log(`📞 Sent call action '${action}' to Android client: ${clientId}`);
    });

    return true;
  }

  /**
   * Send test notification to Android device
   */
  sendTestNotificationToAndroid(notification) {
    const androidClients = [];
    this.clients.forEach((client, clientId) => {
      if (client.authenticated && client.deviceType === 'android') {
        androidClients.push(clientId);
      }
    });

    if (androidClients.length === 0) {
      console.warn('🔔 No authenticated Android clients to send test notification to');
      return false;
    }

    const testNotificationMessage = {
      type: 'test_notification',
      notification: {
        ...notification,
        testNotification: true,
        timestamp: Date.now(),
      },
    };

    androidClients.forEach(clientId => {
      this.sendToClient(clientId, testNotificationMessage);
      console.log(`🔔 Sent test notification to Android client: ${clientId}`);
    });

    return true;
  }

  /**
   * Send audio routing request to Android device
   */
  sendAudioRoutingRequest(enabled, audioPort) {
    const androidClients = [];
    this.clients.forEach((client, clientId) => {
      if (client.authenticated && client.deviceType === 'android') {
        androidClients.push(clientId);
      }
    });

    if (androidClients.length === 0) {
      console.warn('🔊 No authenticated Android clients to send audio routing request to');
      return false;
    }

    const audioMessage = {
      type: 'audio_routing_request',
      enabled: enabled,
      audioPort: audioPort,
      timestamp: Date.now(),
    };

    androidClients.forEach(clientId => {
      this.sendToClient(clientId, audioMessage);
      console.log(`🔊 Sent audio routing request (enabled: ${enabled}) to Android client: ${clientId}`);
    });

    return true;
  }

  // Register an expected device
  registerExpectedDevice(deviceInfo) {
    console.log('Registering expected device:', deviceInfo);
    this.expectedDevices.set(deviceInfo.key, {
      ip: deviceInfo.ip,
      key: deviceInfo.key,
      port: deviceInfo.port,
      registeredAt: Date.now()
    });
  }

  // Check if a device is expected
  isDeviceExpected(key) {
    return this.expectedDevices.has(key);
  }

  // Remove expected device
  removeExpectedDevice(key) {
    return this.expectedDevices.delete(key);
  }

  stop() {
    if (this.wss) {
      this.wss.close();
      this.wss = null;
    }
    this.clients.clear();
    this.expectedDevices.clear();
    this.running = false;
    console.log('WebSocket server stopped');
  }
}

module.exports = WebSocketServer;
