import EncryptionService from './EncryptionService';

class WebSocketService {
  static ws = null;
  static secretKey = null;
  static reconnectAttempts = 0;
  static maxReconnectAttempts = 5;
  static isConnecting = false;
  static isConnected = false;

  static async connect(wsUrl, secretKey) {
    if (this.isConnecting) {
      throw new Error('Connection already in progress');
    }

    this.secretKey = secretKey;
    this.isConnecting = true;

    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(wsUrl);

        this.ws.onopen = () => {
          console.log('✅ WebSocket connected successfully');
          this.isConnected = true;
          this.isConnecting = false;
          
          // Send authentication message
          this.sendAuthMessage();
          
          resolve();
        };

        this.ws.onmessage = (event) => {
          this.handleMessage(event.data);
        };

        this.ws.onerror = (error) => {
          console.error('WebSocket error:', error);
          this.isConnecting = false;
          reject(error);
        };

        this.ws.onclose = (event) => {
          console.log('❌ WebSocket disconnected:', event.code, event.reason);
          this.isConnecting = false;
          this.isConnected = false;
          
          if (!event.wasClean && this.reconnectAttempts < this.maxReconnectAttempts) {
            this.attemptReconnect(wsUrl);
          }
        };

        // Timeout for connection
        setTimeout(() => {
          if (this.isConnecting) {
            this.isConnecting = false;
            this.ws?.close();
            reject(new Error('Connection timeout'));
          }
        }, 10000);

      } catch (error) {
        this.isConnecting = false;
        reject(error);
      }
    });
  }

  static sendAuthMessage() {
    const authMessage = {
      type: 'auth',
      deviceType: 'android',
      timestamp: Date.now(),
    };
    this.sendMessage(authMessage);
  }

  static async sendMessage(message) {
    if (this.ws && this.ws.readyState === 1) { // Use numeric constant for WebSocket.OPEN
      try {
        const messageString = JSON.stringify(message);
        console.log('📤 Sending WebSocket message:', message.type, messageString.substring(0, 100) + (messageString.length > 100 ? '...' : ''));
        
        // For now, skip encryption to avoid Expo Go issues
        // TODO: Re-enable encryption when using development build
        this.ws.send(messageString);
        
        // Uncomment below when using development build instead of Expo Go:
        /*
        const encryptedMessage = EncryptionService.encrypt(
          JSON.stringify(message),
          this.secretKey
        );
        
        this.ws.send(JSON.stringify({
          encrypted: true,
          data: encryptedMessage,
        }));
        */
      } catch (error) {
        console.error('❌ Error sending message:', error);
      }
    } else {
      console.warn('⚠️ WebSocket not connected for sending message:', this.ws ? `state=${this.ws.readyState}` : 'ws is null');
    }
  }

  static handleMessage(data) {
    try {
      const message = JSON.parse(data);
      
      if (message.encrypted && message.data) {
        // Decrypt the message
        const decryptedData = EncryptionService.decrypt(message.data, this.secretKey);
        const decryptedMessage = JSON.parse(decryptedData);
        
        this.processMessage(decryptedMessage);
      } else {
        this.processMessage(message);
      }
    } catch (error) {
      console.error('Error handling message:', error);
    }
  }

  static processMessage(message) {
    switch (message.type) {
      case 'auth_response':
        console.log('🔐 Authentication successful');
        break;
      case 'clipboard_request':
        // Handle clipboard sync from Mac
        this.handleClipboardRequest(message);
        break;
      case 'call_action_request':
        // Handle call actions from Mac (answer, decline, hangup)
        this.handleCallActionRequest(message);
        break;
      case 'call_action_response':
        // Handle call actions from Mac (legacy)
        this.handleCallActionResponse(message);
        break;
      case 'audio_routing_request':
        // Handle audio routing requests from Mac
        this.handleAudioRoutingRequest(message);
        break;
      case 'test_notification':
        // Handle test notifications from Mac
        this.handleTestNotification(message);
        break;
      case 'ping':
        this.sendMessage({ type: 'pong', timestamp: Date.now() });
        break;
      default:
        console.log('Received message:', message);
    }
  }

  static async handleClipboardRequest(message) {
    // Sync clipboard from Mac to Android
    console.log('📋 Clipboard sync from Mac:', message.content);
    
    try {
      const ClipboardService = (await import('./ClipboardService')).default;
      const success = await ClipboardService.setClipboardContent(message.content);
      
      if (success) {
        console.log('✅ Clipboard synced to Android successfully');
      } else {
        console.error('❌ Failed to sync clipboard to Android');
      }
    } catch (error) {
      console.error('❌ Error syncing clipboard from Mac:', error);
    }
  }

  static async handleCallActionRequest(message) {
    // Handle call actions sent from Mac (enhanced version)
    console.log('📞 Call action request received from Mac:', message);
    
    try {
      // Try enhanced call service first
      try {
        const EnhancedCallService = (await import('./EnhancedCallService')).default;
        if (EnhancedCallService.isInitialized) {
          const result = await EnhancedCallService.handleMacCallAction(message);
          console.log('📞 Enhanced call action result:', result);
          return;
        }
      } catch (error) {
        console.log('📞 Enhanced call service not available, trying fallback');
      }
      
      // Fallback to legacy call service
      const CallService = (await import('./CallService')).default;
      CallService.handleCallActionFromMac(message);
    } catch (error) {
      console.error('❌ Error handling call action request from Mac:', error);
    }
  }

  static async handleCallActionResponse(message) {
    // Handle call actions sent from Mac (legacy)
    console.log('📞 Call action response received from Mac:', message);
    
    try {
      const CallService = (await import('./CallService')).default;
      CallService.handleCallActionFromMac(message);
    } catch (error) {
      console.error('❌ Error handling call action response from Mac:', error);
    }
  }

  static async handleAudioRoutingRequest(message) {
    // Handle audio routing requests from Mac
    console.log('🔊 Audio routing request received from Mac:', message);
    
    try {
      // Try enhanced call service first
      try {
        const EnhancedCallService = (await import('./EnhancedCallService')).default;
        if (EnhancedCallService.isInitialized) {
          if (message.enabled) {
            const result = await EnhancedCallService.enableMacAudioRouting();
            console.log('🔊 Audio routing enabled:', result);
          } else {
            const result = await EnhancedCallService.disableMacAudioRouting();
            console.log('🔊 Audio routing disabled:', result);
          }
          return;
        }
      } catch (error) {
        console.log('🔊 Enhanced call service not available for audio routing');
      }
      
      // If enhanced service not available, just log the request
      console.log('🔊 Audio routing not supported in current configuration');
    } catch (error) {
      console.error('❌ Error handling audio routing request from Mac:', error);
    }
  }

  static async handleTestNotification(message) {
    // Handle test notifications sent from Mac
    console.log('🔔 Test notification received from Mac:', message);
    
    try {
      const notification = message.notification;
      
      // Create a formatted notification that matches the expected structure
      const formattedNotification = {
        packageName: 'com.test.macbridge',
        appName: notification.app || 'Mac Test',
        title: notification.title,
        text: notification.body,
        timestamp: Date.now(),
        testNotification: true,
        callType: notification.callType,
        phoneNumber: notification.phoneNumber,
        contactName: notification.contactName,
      };

      // Send to notification service
      const NotificationService = (await import('./NotificationService')).default;
      if (NotificationService.onNotificationCallback) {
        NotificationService.onNotificationCallback(formattedNotification);
        console.log('✅ Test notification processed successfully');
      } else {
        console.log('⚠️ No notification callback available');
      }

      // Also trigger a local notification to show it actually works
      await NotificationService.sendTestNotification();
      
    } catch (error) {
      console.error('❌ Error handling test notification from Mac:', error);
    }
  }

  static attemptReconnect(wsUrl) {
    this.reconnectAttempts++;
    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000);
    
    console.log(`Attempting to reconnect in ${delay}ms (attempt ${this.reconnectAttempts})`);
    
    setTimeout(() => {
      this.connect(wsUrl, this.secretKey).catch(() => {
        console.log('Reconnection failed');
      });
    }, delay);
  }

  static disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.secretKey = null;
    this.reconnectAttempts = 0;
    this.isConnected = false;
  }

  static getConnectionState() {
    if (!this.ws) {
      return 3; // WebSocket.CLOSED
    }
    
    return this.ws.readyState;
  }
}

export default WebSocketService;
