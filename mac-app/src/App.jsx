import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import Dashboard from './components/Dashboard';
import QRScanner from './components/QRScanner';
import Settings from './components/Settings';
import NotificationFeed from './components/NotificationFeed';
import FileManager from './components/FileManager';
import CallInterface from './components/CallInterface';

function App() {
  const [connectionStatus, setConnectionStatus] = useState({
    webSocket: false,
    fileServer: false,
    connectedDevice: null,
  });
  
  const [notifications, setNotifications] = useState([]);
  const [settings, setSettings] = useState({
    notifications: true,
    clipboard: true,
    fileTransfer: true,
    downloadFolder: '',
  });
  
  // Call interface state
  const [currentCall, setCurrentCall] = useState(null);
  const [showCallInterface, setShowCallInterface] = useState(false);

  useEffect(() => {
    // Load initial settings and connection status
    loadInitialData();
    
    // Setup electron API listeners
    if (window.electronAPI) {
      console.log('📱 Electron API available, setting up call listeners...');
      
      window.electronAPI.onNotificationReceived((notification) => {
        console.log('📱 Notification received in renderer:', notification);
        setNotifications(prev => [notification, ...prev.slice(0, 99)]);
      });
      
      window.electronAPI.onCallReceived((call) => {
        console.log('📞 Call received in renderer:', call);
        setCurrentCall(call);
        setShowCallInterface(true);
        
        // Also add to notifications for history
        setNotifications(prev => [call, ...prev.slice(0, 99)]);
      });
      
      // Listen for call state changes
      window.electronAPI.onCallStateChanged((callStateData) => {
        console.log('📞 Call state changed in renderer:', callStateData);
        if (callStateData.state === 'answered') {
          // Update current call state if it matches
          setCurrentCall(prev => prev ? { ...prev, state: 'answered' } : null);
        }
      });
      
      // Listen for call ended events
      window.electronAPI.onCallEnded((callEndData) => {
        console.log('📞 Call ended in renderer:', callEndData);
        setShowCallInterface(false);
        setCurrentCall(null);
      });
      
      window.electronAPI.onClipboardSynced((data) => {
        console.log('Clipboard synced:', data);
      });
    } else {
      console.warn('⚠️ Electron API not available - running in browser mode');
      
      // For browser testing, simulate call interface
      setTimeout(() => {
        const testCall = {
          title: 'Incoming Call',
          body: 'Call from Test Contact',
          phoneNumber: '+1 (555) 123-4567',
          contactName: 'Test Contact',
          callType: 'incoming',
          timestamp: Date.now()
        };
        console.log('🧪 Simulating call for browser testing');
        setCurrentCall(testCall);
        setShowCallInterface(true);
      }, 3000);
    }

    // Listen for storage changes to sync connection status across tabs/pages
    const handleStorageChange = () => {
      loadInitialData();
    };
    
    window.addEventListener('storage', handleStorageChange);
    
    // Reload connection status when page becomes visible (helps with navigation)
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        loadInitialData();
      }
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    // Set up periodic connection status check
    const connectionCheckInterval = setInterval(() => {
      loadInitialData();
    }, 5000); // Check every 5 seconds

    return () => {
      // Cleanup listeners
      if (window.electronAPI) {
        window.electronAPI.removeAllListeners('notification-received');
        window.electronAPI.removeAllListeners('call-received');
        window.electronAPI.removeAllListeners('call-state-changed');
        window.electronAPI.removeAllListeners('call-ended');
        window.electronAPI.removeAllListeners('clipboard-synced');
      }
      window.removeEventListener('storage', handleStorageChange);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      clearInterval(connectionCheckInterval);
    };
  }, []);

  const loadInitialData = async () => {
    try {
      if (window.electronAPI) {
        const [statusResult, settingsResult] = await Promise.all([
          window.electronAPI.getConnectionStatus(),
          window.electronAPI.getSettings(),
        ]);
        
        console.log('Loaded connection status:', statusResult);
        setConnectionStatus(statusResult);
        setSettings(settingsResult);
      }
    } catch (error) {
      console.error('Error loading initial data:', error);
    }
  };

  const handleQRScan = async (qrData) => {
    try {
      console.log('Processing QR scan data:', qrData);
      
      let data;
      try {
        data = JSON.parse(qrData);
      } catch (parseError) {
        console.error('Failed to parse QR data:', parseError);
        return { success: false, error: 'Invalid QR code format' };
      }
      
      if (!data.ip || !data.key) {
        console.error('Missing required data in QR code:', data);
        return { success: false, error: 'QR code missing IP address or secret key' };
      }
      
      // For Mac app, we don't connect TO the Android device
      // Instead, we store the Android device info and wait for it to connect to our server
      // The WebSocket server is already running on port 8080
      
      console.log('Registering Android device info:', data);
      
      // Store the Android device info as "expected connection"
      const deviceInfo = { ip: data.ip, key: data.key, port: data.port || 8080 };
      
      // Update local state to show we're expecting a connection
      setConnectionStatus((prev) => ({ 
        ...prev, 
        connectedDevice: deviceInfo,
        webSocket: true 
      }));
      
      // Save to Electron store
      if (window.electronAPI) {
        try {
          await window.electronAPI.scanQRCode(JSON.stringify(deviceInfo));
          console.log('Device info saved to Electron store');
        } catch (storeError) {
          console.error('Failed to save to Electron store:', storeError);
          // Don't fail the whole operation for this
        }
      }
      
      // Try to send a test message to the Android device to confirm registration
      try {
        const testResponse = await fetch(`http://${data.ip}:3000/test-connection`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            message: 'Mac registration successful',
            macIP: window.location.hostname,
            timestamp: Date.now()
          }),
          timeout: 3000
        });
        
        if (testResponse.ok) {
          console.log('Test message sent to Android device successfully');
        }
      } catch (testError) {
        console.log('Could not send test message to Android device (this is normal if the Android app is not running a server):', testError.message);
      }
      
      return { 
        success: true, 
        message: `Android device registered (${data.ip}). The device can now connect to this Mac's WebSocket server on port 8080.` 
      };
      
    } catch (error) {
      console.error('Unexpected error in handleQRScan:', error);
      return { success: false, error: `Unexpected error: ${error.message || error.toString()}` };
    }
  };

  const handleSettingsChange = async (newSettings) => {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.saveSettings(newSettings);
        if (result.success) {
          setSettings(newSettings);
        }
        return result;
      }
    } catch (error) {
      console.error('Settings save error:', error);
      return { success: false, error: error.message };
    }
  };

  // Call action handlers
  const handleAnswerCall = async (call) => {
    console.log('📞 Answering call:', call);
    if (window.electronAPI) {
      await window.electronAPI.sendCallAction({
        action: 'answer',
        callId: call.timestamp,
        phoneNumber: call.phoneNumber
      });
    }
  };

  const handleDeclineCall = async (call) => {
    console.log('📞 Declining call:', call);
    if (window.electronAPI) {
      await window.electronAPI.sendCallAction({
        action: 'decline',
        callId: call.timestamp,
        phoneNumber: call.phoneNumber
      });
    }
    setShowCallInterface(false);
    setCurrentCall(null);
  };

  const handleHangupCall = async (call) => {
    console.log('📞 Hanging up call:', call);
    if (window.electronAPI) {
      await window.electronAPI.sendCallAction({
        action: 'hangup',
        callId: call.timestamp,
        phoneNumber: call.phoneNumber
      });
    }
    setShowCallInterface(false);
    setCurrentCall(null);
  };

  const handleCloseCallInterface = () => {
    setShowCallInterface(false);
    // Don't clear currentCall in case user wants to reopen it
  };

  const handleDisconnect = async () => {
    try {
      const WebSocketService = (await import('./services/WebSocketService')).default;
      WebSocketService.disconnect();
      
      setConnectionStatus((prev) => ({
        ...prev,
        connectedDevice: null,
        webSocket: false
      }));
      
      // Clear from Electron store
      if (window.electronAPI) {
        await window.electronAPI.scanQRCode(JSON.stringify(null));
      }
      
      return { success: true };
    } catch (error) {
      console.error('Disconnect error:', error);
      return { success: false, error: error.message };
    }
  };

  return (
    <Router>
      <div className="flex h-screen bg-gray-900">
        {/* Sidebar */}
        <Sidebar connectionStatus={connectionStatus} />
        
        {/* Main Content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header connectionStatus={connectionStatus} />
          
          <main className="flex-1 overflow-auto p-6">
            <Routes>
              <Route 
                path="/" 
                element={
                  <Dashboard 
                    connectionStatus={connectionStatus}
                    notifications={notifications}
                    settings={settings}
                    onDisconnect={handleDisconnect}
                  />
                } 
              />
              <Route 
                path="/scanner" 
                element={
                  <QRScanner 
                    onQRScan={handleQRScan}
                    connectionStatus={connectionStatus}
                  />
                } 
              />
              <Route 
                path="/notifications" 
                element={
                  <NotificationFeed 
                    notifications={notifications}
                    settings={settings}
                  />
                } 
              />
              <Route 
                path="/files" 
                element={<FileManager settings={settings} />} 
              />
              <Route 
                path="/settings" 
                element={
                  <Settings 
                    settings={settings}
                    onSettingsChange={handleSettingsChange}
                    connectionStatus={connectionStatus}
                  />
                } 
              />
            </Routes>
          </main>
        </div>
      </div>
      
      {/* Call Interface Overlay */}
      <CallInterface
        call={currentCall}
        onAnswer={handleAnswerCall}
        onDecline={handleDeclineCall}
        onHangup={handleHangupCall}
        isVisible={showCallInterface}
        onClose={handleCloseCallInterface}
      />
    </Router>
  );
}

function Sidebar({ connectionStatus }) {
  const location = useLocation();
  
  const navItems = [
    { path: '/', icon: '🏠', label: 'Dashboard' },
    { path: '/scanner', icon: '📱', label: 'QR Scanner' },
    { path: '/notifications', icon: '🔔', label: 'Notifications' },
    { path: '/files', icon: '📁', label: 'Files' },
    { path: '/settings', icon: '⚙️', label: 'Settings' },
  ];

  return (
    <div className="w-64 bg-gray-800 shadow-lg">
      <div className="p-6">
        <h1 className="text-xl font-bold text-white mb-6">
          Android-Mac Bridge
        </h1>
        
        {/* Connection Status */}
        <div className="mb-6 p-3 bg-gray-700 rounded-lg">
          <div className="flex items-center space-x-2 mb-2">
            <div className={`status-indicator ${
              connectionStatus.connectedDevice ? 'status-connected' : 'status-disconnected'
            }`} />
            <span className="text-sm text-gray-300">
              {connectionStatus.connectedDevice ? 'Connected' : 'Disconnected'}
            </span>
          </div>
          
          {connectionStatus.connectedDevice && (
            <div className="text-xs text-gray-400">
              Device: {connectionStatus.connectedDevice.ip}
            </div>
          )}
        </div>
      </div>

      <nav className="px-4">
        {navItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`flex items-center space-x-3 px-4 py-3 mb-2 rounded-lg transition-colors duration-200 ${
              location.pathname === item.path
                ? 'bg-blue-600 text-white'
                : 'text-gray-300 hover:bg-gray-700 hover:text-white'
            }`}
          >
            <span className="text-lg">{item.icon}</span>
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}

function Header({ connectionStatus }) {
  return (
    <header className="bg-gray-800 shadow-sm border-b border-gray-700 p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <h2 className="text-lg font-semibold text-white">
            Continuity Bridge
          </h2>
        </div>
        
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <div className={`status-indicator ${
              connectionStatus.webSocket ? 'status-connected' : 'status-disconnected'
            }`} />
            <span className="text-sm text-gray-300">WebSocket</span>
          </div>
          
          <div className="flex items-center space-x-2">
            <div className={`status-indicator ${
              connectionStatus.fileServer ? 'status-connected' : 'status-disconnected'
            }`} />
            <span className="text-sm text-gray-300">File Server</span>
          </div>
        </div>
      </div>
    </header>
  );
}

export default App;
