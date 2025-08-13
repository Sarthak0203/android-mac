const { app, BrowserWindow, Menu, ipcMain, Notification } = require('electron');
const path = require('path');
const isDev =
  process.env.NODE_ENV === 'development' ||
  process.defaultApp ||
  /--dev/.test(process.argv.join(' '));
const Store = require('electron-store');
const net = require('net');

const WebSocketServer = require('../backend/WebSocketServer');
const FileServer = require('../backend/FileServer');
// const MacAudioService = require('../backend/MacAudioService'); // Disabled for simplified call detection

const store = new Store();

class MainWindow {
  constructor() {
    this.window = null;
    this.webSocketServer = null;
    this.fileServer = null;
    // this.audioService = null; // Disabled for simplified call detection
  }

  createWindow() {
    // Create the browser window
    this.window = new BrowserWindow({
      width: 1200,
      height: 800,
      minWidth: 800,
      minHeight: 600,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        enableRemoteModule: false,
        preload: path.join(__dirname, 'preload.js'),
      },
      titleBarStyle: 'hiddenInset',
      show: false,
    });

    // Load the app
    let startUrl;
    if (isDev) {
      startUrl = 'http://localhost:3001';
    } else {
      startUrl = `file://${path.join(__dirname, '../../build/index.html')}`;
    }
    this.window.loadURL(startUrl);

    // Show window when ready
    this.window.once('ready-to-show', () => {
      this.window.show();
      
      if (isDev) {
        this.window.webContents.openDevTools();
      }
    });

    // Handle window closed
    this.window.on('closed', () => {
      this.window = null;
    });

    // Setup menu
    this.setupMenu();
    
    // Start backend services
    this.startBackendServices();
    
    // Setup IPC handlers
    this.setupIpcHandlers();
  }

  setupMenu() {
    const template = [
      {
        label: 'Android-Mac Bridge',
        submenu: [
          { role: 'about' },
          { type: 'separator' },
          { role: 'services', submenu: [] },
          { type: 'separator' },
          { role: 'hide' },
          { role: 'hideothers' },
          { role: 'unhide' },
          { type: 'separator' },
          { role: 'quit' }
        ]
      },
      {
        label: 'View',
        submenu: [
          { role: 'reload' },
          { role: 'forceReload' },
          { role: 'toggleDevTools' },
          { type: 'separator' },
          { role: 'resetZoom' },
          { role: 'zoomIn' },
          { role: 'zoomOut' },
          { type: 'separator' },
          { role: 'togglefullscreen' }
        ]
      },
      {
        label: 'Window',
        submenu: [
          { role: 'minimize' },
          { role: 'close' }
        ]
      }
    ];

    const menu = Menu.buildFromTemplate(template);
    Menu.setApplicationMenu(menu);
  }

  // Helper function to find an available port
  async findAvailablePort(preferredPort) {
    return new Promise((resolve, reject) => {
      const server = net.createServer();
      server.listen(preferredPort, (err) => {
        if (err) {
          // Port is in use, try next port
          server.close();
          this.findAvailablePort(preferredPort + 1).then(resolve).catch(reject);
        } else {
          const port = server.address().port;
          server.close();
          resolve(port);
        }
      });
    });
  }

  async startBackendServices() {
    try {
      // Audio service disabled for simplified call detection
      // this.audioService = new MacAudioService();
      // await this.audioService.initialize();
      
      // Find available ports
      const wsPort = await this.findAvailablePort(8080);
      const filePort = await this.findAvailablePort(3002);
      
      console.log(`Using WebSocket port: ${wsPort}, File server port: ${filePort}`);
      
      // Start WebSocket server
      this.webSocketServer = new WebSocketServer();
      await this.webSocketServer.start(wsPort);
      
      // Start file server
      this.fileServer = new FileServer();
      await this.fileServer.start(filePort);
      
      // Store the ports for the frontend to access
      store.set('ports', { webSocket: wsPort, fileServer: filePort });
      
      console.log(`WebSocket server started on port ${wsPort}`);
      console.log(`File server started on port ${filePort}`);
      console.log(`Download folder: ${this.fileServer.downloadFolder}`);
      console.log('Backend services started successfully');
      
      // Setup notification handling
      this.webSocketServer.on('notification', (notification) => {
        this.showNotification(notification);
      });
      
      this.webSocketServer.on('call', (call) => {
        this.handleIncomingCall(call);
      });
      
      this.webSocketServer.on('call_state_changed', (call) => {
        this.handleCallStateChanged(call);
      });
      
      this.webSocketServer.on('call_ended', (call) => {
        this.handleCallEnded(call);
      });
      
      this.webSocketServer.on('call_action', (action) => {
        this.handleCallAction(action);
      });
      
      // Removed audio routing handlers for simplified call detection
      
      this.webSocketServer.on('clipboard', (clipboardData) => {
        this.handleClipboardSync(clipboardData);
      });
      
      // Start monitoring Mac clipboard for changes to sync to Android
      this.startClipboardMonitoring();
      
    } catch (error) {
      console.error('Failed to start backend services:', error);
    }
  }

  startClipboardMonitoring() {
    const settings = store.get('settings', {});
    
    if (settings.clipboard !== false) {
      let lastClipboardContent = '';
      
      // Check clipboard every 2 seconds
      setInterval(async () => {
        try {
          // Use dynamic import for clipboardy (ES module)
          const { default: clipboardy } = await import('clipboardy');
          const currentContent = await clipboardy.read();
          
          if (currentContent !== lastClipboardContent && currentContent.trim().length > 0) {
            lastClipboardContent = currentContent;
            console.log('📋 Mac clipboard changed, syncing to Android:', currentContent.substring(0, 50) + (currentContent.length > 50 ? '...' : ''));
            
            // Send clipboard content to all connected Android devices
            if (this.webSocketServer) {
              const sent = this.webSocketServer.sendToAllClients({
                type: 'clipboard_request',
                content: currentContent,
                timestamp: Date.now(),
              }, (client) => client.authenticated && client.deviceType === 'android');
              
              if (sent > 0) {
                console.log(`📤 Clipboard synced to ${sent} Android device(s)`);
              }
            }
          }
        } catch (error) {
          // Ignore clipboard read errors (they're common when clipboard is locked)
        }
      }, 2000);
    }
  }

  setupIpcHandlers() {
    // Handle QR code scanning/device registration
    ipcMain.handle('scan-qr-code', async (event, qrData) => {
      try {
        if (qrData && qrData !== 'null') {
          const data = JSON.parse(qrData);
          
          // Register the device with the WebSocket server
          if (this.webSocketServer && data.key) {
            this.webSocketServer.registerExpectedDevice(data);
          }
          
          store.set('connectedDevice', data);
          console.log('Device registered:', data);
        } else {
          // Clear device registration
          store.delete('connectedDevice');
          console.log('Device registration cleared');
        }
        return { success: true };
      } catch (error) {
        console.error('Error handling device registration:', error);
        return { success: false, error: error.message };
      }
    });

    // Handle settings
    ipcMain.handle('get-settings', () => {
      return store.get('settings', {
        notifications: true,
        clipboard: true,
        fileTransfer: true,
        downloadFolder: require('os').homedir() + '/Downloads',
      });
    });

    ipcMain.handle('save-settings', (event, settings) => {
      store.set('settings', settings);
      return { success: true };
    });

    // Handle connection status
    ipcMain.handle('get-connection-status', () => {
      const ports = store.get('ports', { webSocket: 8080, fileServer: 3002 });
      return {
        webSocket: this.webSocketServer?.isRunning() || false,
        fileServer: this.fileServer?.isRunning() || false,
        connectedDevice: store.get('connectedDevice', null),
        ports: ports,
      };
    });

    // Handle opening folder in Finder
    ipcMain.handle('open-download-folder', () => {
      try {
        const { shell } = require('electron');
        const downloadFolder = this.fileServer?.getDownloadFolder() || path.join(require('os').homedir(), 'Downloads', 'Android-Bridge');
        shell.openPath(downloadFolder);
        return { success: true };
      } catch (error) {
        console.error('Error opening download folder:', error);
        return { success: false, error: error.message };
      }
    });

    // Handle opening specific file
    ipcMain.handle('open-file', (event, filename) => {
      try {
        const { shell } = require('electron');
        const downloadFolder = this.fileServer?.getDownloadFolder() || path.join(require('os').homedir(), 'Downloads', 'Android-Bridge');
        const filePath = path.join(downloadFolder, filename);
        shell.openPath(filePath);
        return { success: true };
      } catch (error) {
        console.error('Error opening file:', error);
        return { success: false, error: error.message };
      }
    });

    // Handle call actions (simplified - just notification)
    ipcMain.handle('send-call-action', (event, action) => {
      try {
        console.log('📞 Received call action from renderer (instruction only):', action);
        // Just log the action, actual call control happens on Android device
        return { success: true, message: 'Action instruction sent' };
      } catch (error) {
        console.error('Error handling call action:', error);
        return { success: false, error: error.message };
      }
    });

    // Test call simulation for Expo Go testing
    ipcMain.handle('simulate-test-call', (event, callType = 'incoming') => {
      try {
        console.log('🧪 Simulating test call:', callType);
        
        const testCallData = {
          type: 'call',
          callType: callType, // 'incoming' or 'outgoing'
          phoneNumber: '+1 (555) 123-4567',
          contactName: 'Test Contact',
          timestamp: Date.now(),
          callId: 'test_' + Date.now(),
          title: callType === 'incoming' ? 'Incoming Call' : 'Outgoing Call',
          text: callType === 'incoming' ? 'Test Contact is calling...' : 'Calling Test Contact...',
          app: 'Phone'
        };
        
        // Send test call to renderer
        if (this.window) {
          this.window.webContents.send('call-received', testCallData);
        }
        
        // Show notification
        this.showNotification(testCallData);
        
        return { success: true, callData: testCallData };
      } catch (error) {
        console.error('Error simulating test call:', error);
        return { success: false, error: error.message };
      }
    });

    // Test call state change simulation
    ipcMain.handle('simulate-call-answered', (event) => {
      try {
        console.log('🧪 Simulating call answered');
        
        const callStateData = {
          type: 'call_state_changed',
          callType: 'incoming',
          phoneNumber: '+1 (555) 123-4567',
          contactName: 'Test Contact',
          state: 'answered',
          timestamp: Date.now(),
          callId: 'test_answered'
        };
        
        if (this.window) {
          this.window.webContents.send('call-state-changed', callStateData);
        }
        
        return { success: true, callStateData };
      } catch (error) {
        console.error('Error simulating call answered:', error);
        return { success: false, error: error.message };
      }
    });

    // Test call end simulation
    ipcMain.handle('simulate-call-ended', (event) => {
      try {
        console.log('🧪 Simulating call ended');
        
        const callEndData = {
          type: 'call_ended',
          callType: 'incoming',
          phoneNumber: '+1 (555) 123-4567',
          contactName: 'Test Contact',
          timestamp: Date.now(),
          callId: 'test_ended'
        };
        
        if (this.window) {
          this.window.webContents.send('call-ended', callEndData);
        }
        
        return { success: true, callEndData };
      } catch (error) {
        console.error('Error simulating call ended:', error);
        return { success: false, error: error.message };
      }
    });

    // Test notification to Android
    ipcMain.handle('send-test-notification-to-android', (event, notification) => {
      try {
        console.log('🧪 Sending test notification to Android:', notification);
        
        // Send through WebSocket to Android device
        if (this.webSocketServer) {
          const success = this.webSocketServer.sendTestNotificationToAndroid(notification);
          if (success) {
            console.log('✅ Test notification sent to Android successfully');
            return { success: true };
          } else {
            throw new Error('No connected Android devices');
          }
        } else {
          throw new Error('WebSocket server not available');
        }
      } catch (error) {
        console.error('❌ Error sending test notification to Android:', error);
        return { success: false, error: error.message };
      }
    });

    // Show Mac notification
    ipcMain.handle('show-mac-notification', (event, notification) => {
      try {
        console.log('🧪 Showing Mac notification:', notification);
        
        new Notification({
          title: notification.title,
          body: notification.body,
          icon: path.join(__dirname, '../../assets/notification-icon.png'),
          urgency: notification.urgency || 'normal',
        }).show();
        
        console.log('✅ Mac notification shown successfully');
        return { success: true };
      } catch (error) {
        console.error('❌ Error showing Mac notification:', error);
        return { success: false, error: error.message };
      }
    });
  }

  showNotification(notificationData) {
    const settings = store.get('settings', {});
    
    if (settings.notifications !== false) {
      // Enhanced notification for calls
      let title = `${notificationData.app}: ${notificationData.title}`;
      let body = notificationData.body || notificationData.text;
      
      // Special handling for call notifications
      if (notificationData.callType) {
        const callTypeEmoji = {
          'incoming': '📞',
          'outgoing': '📲',
          'missed': '📵'
        };
        
        const emoji = callTypeEmoji[notificationData.callType] || '📞';
        title = `${emoji} ${notificationData.title}`;
        
        if (notificationData.phoneNumber) {
          body += ` (${notificationData.phoneNumber})`;
        }
        
        if (notificationData.contactName) {
          body += ` - ${notificationData.contactName}`;
        }
      }

      new Notification({
        title,
        body,
        icon: path.join(__dirname, '../../assets/notification-icon.png'),
        urgency: notificationData.callType ? 'critical' : 'normal',
        timeoutType: notificationData.callType ? 'never' : 'default',
      }).show();
    }

    // Send to renderer process
    if (this.window) {
      this.window.webContents.send('notification-received', notificationData);
    }
  }

  async handleClipboardSync(clipboardData) {
    const settings = store.get('settings', {});
    
    console.log('📋 Received clipboard sync request from Android:', clipboardData.content?.substring(0, 50) + (clipboardData.content?.length > 50 ? '...' : ''));
    
    if (settings.clipboard !== false) {
      try {
        // Use dynamic import for clipboardy (ES module)
        const { default: clipboardy } = await import('clipboardy');
        await clipboardy.write(clipboardData.content);
        
        console.log('✅ Successfully synced clipboard to Mac');
        
        // Send success to renderer
        if (this.window) {
          this.window.webContents.send('clipboard-synced', {
            success: true,
            content: clipboardData.content,
          });
        }
      } catch (error) {
        console.error('❌ Clipboard sync error:', error);
        
        // Send error to renderer
        if (this.window) {
          this.window.webContents.send('clipboard-synced', {
            success: false,
            error: error.message,
          });
        }
      }
    } else {
      console.log('⚠️ Clipboard sync is disabled in settings');
    }
  }

  handleIncomingCall(callData) {
    console.log('📞 Handling incoming call:', callData);
    
    // Send call data to renderer for UI display
    if (this.window) {
      this.window.webContents.send('call-received', callData);
    }

    // Show native notification as well for fallback
    const settings = store.get('settings', {});
    if (settings.notifications !== false) {
      const notification = new Notification({
        title: `📞 ${callData.title}`,
        body: callData.text || callData.body,
        icon: path.join(__dirname, '../../assets/notification-icon.png'),
        urgency: 'critical',
        timeoutType: 'never',
      });
      
      notification.show();
    }
  }

  handleCallStateChanged(callData) {
    console.log('📞 Call state changed:', callData);
    
    // Send call state change to renderer
    if (this.window) {
      this.window.webContents.send('call-state-changed', callData);
    }
  }

  handleCallEnded(callData) {
    console.log('📞 Call ended:', callData);
    
    // Send call ended event to renderer
    if (this.window) {
      this.window.webContents.send('call-ended', callData);
    }
  }

  handleCallAction(action) {
    console.log('📞 Call action (instruction only):', action);
    
    // For simplified version, just log the action
    // Actual call control happens on Android device
    console.log(`📞 User wants to ${action.action} call - they should use their Android device`);
  }

  getWindow() {
    return this.window;
  }
}

// App event handlers
app.whenReady().then(() => {
  const mainWindow = new MainWindow();
  mainWindow.createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      mainWindow.createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  // Cleanup backend services
  console.log('Shutting down backend services...');
});
