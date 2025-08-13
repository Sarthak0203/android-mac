const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // QR Code scanning
  scanQRCode: (qrData) => ipcRenderer.invoke('scan-qr-code', qrData),
  
  // Settings
  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),
  
  // Connection status
  getConnectionStatus: () => ipcRenderer.invoke('get-connection-status'),
  
  // File operations
  openDownloadFolder: () => ipcRenderer.invoke('open-download-folder'),
  openFile: (filename) => ipcRenderer.invoke('open-file', filename),
  
  // Notification listeners
  onNotificationReceived: (callback) => {
    ipcRenderer.on('notification-received', (event, notification) => {
      callback(notification);
    });
  },
  
  onCallReceived: (callback) => {
    ipcRenderer.on('call-received', (event, call) => {
      callback(call);
    });
  },
  
  onClipboardSynced: (callback) => {
    ipcRenderer.on('clipboard-synced', (event, data) => {
      callback(data);
    });
  },
  
  // Call actions
  sendCallAction: (action) => ipcRenderer.invoke('send-call-action', action),
  
  // Test call simulation (for Expo Go testing)
  simulateTestCall: (callType) => ipcRenderer.invoke('simulate-test-call', callType),
  simulateCallAnswered: () => ipcRenderer.invoke('simulate-call-answered'),
  simulateCallEnded: () => ipcRenderer.invoke('simulate-call-ended'),
  
  // Notification testing
  sendTestNotificationToAndroid: (notification) => ipcRenderer.invoke('send-test-notification-to-android', notification),
  showMacNotification: (notification) => ipcRenderer.invoke('show-mac-notification', notification),
  
  // Notification event listeners
  onTestNotification: (callback) => {
    ipcRenderer.on('test-notification-received', (event, notification) => {
      callback(event, notification);
    });
  },
  
  onConnectionStatusChange: (callback) => {
    ipcRenderer.on('connection-status-changed', (event, status) => {
      callback(event, status);
    });
  },
  
  removeConnectionStatusListener: (callback) => {
    ipcRenderer.removeListener('connection-status-changed', callback);
  },
  
  removeTestNotificationListener: (callback) => {
    ipcRenderer.removeListener('test-notification-received', callback);
  },
  
  // Audio controls (disabled for simplified call detection)
  // enableAudio: (androidIP) => ipcRenderer.invoke('enable-audio', androidIP),
  // disableAudio: () => ipcRenderer.invoke('disable-audio'),
  // setAudioVolume: (volume) => ipcRenderer.invoke('set-audio-volume', volume),
  // setAudioQuality: (quality) => ipcRenderer.invoke('set-audio-quality', quality),
  // toggleAudioMute: () => ipcRenderer.invoke('toggle-audio-mute'),
  // getAudioStatus: () => ipcRenderer.invoke('get-audio-status'),
  
  // Audio event listeners (disabled for simplified call detection)
  // onAudioRoutingEnabled: (callback) => {
  //   ipcRenderer.on('audio-routing-enabled', (event, data) => {
  //     callback(data);
  //   });
  // },
  
  // onAudioRoutingDisabled: (callback) => {
  //   ipcRenderer.on('audio-routing-disabled', (event, data) => {
  //     callback(data);
  //   });
  // },
  
  onCallStateChanged: (callback) => {
    ipcRenderer.on('call-state-changed', (event, call) => {
      callback(call);
    });
  },
  
  onCallEnded: (callback) => {
    ipcRenderer.on('call-ended', (event, call) => {
      callback(call);
    });
  },
  
  // Remove listeners
  removeAllListeners: (channel) => {
    ipcRenderer.removeAllListeners(channel);
  },
});
