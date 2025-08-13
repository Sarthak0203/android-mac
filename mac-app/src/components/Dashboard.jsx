import React, { useState, useEffect } from 'react';
import TestCallButtons from './TestCallButtons';
import TestNotificationComponent from './TestNotificationComponent';

function Dashboard({ connectionStatus, notifications, settings, onDisconnect }) {
  const [qrCodeDataURL, setQrCodeDataURL] = useState('');
  const [macIPAddress, setMacIPAddress] = useState('');
  const [secretKey, setSecretKey] = useState('');
  
  const recentNotifications = notifications.slice(0, 5);
  
  useEffect(() => {
    generateQRCode();
  }, []);
  
  const generateQRCode = async () => {
    try {
      console.log('Starting QR code generation...');
      
      // First, get the IP address
      const ip = await getMacIPAddress();
      console.log('Got IP address:', ip);
      setMacIPAddress(ip);
      
      // Generate a secret key for this session
      const key = generateSecretKey();
      console.log('Generated secret key:', key);
      setSecretKey(key);
      
      // Get the current port information, with fallback
      let wsPort = 8080; // Default fallback
      let filePort = 3002; // Default fallback
      try {
        const connectionStatus = await window.electronAPI.getConnectionStatus();
        wsPort = connectionStatus.ports?.webSocket || 8080;
        filePort = connectionStatus.ports?.fileServer || 3002;
        console.log('Using WebSocket port:', wsPort);
        console.log('Using File server port:', filePort);
      } catch (portError) {
        console.warn('Could not get port from electron API, using default:', portError);
      }
      
      // Create QR code data
      const qrData = JSON.stringify({
        ip: ip,
        key: key,
        port: wsPort,
        filePort: filePort,
        type: 'mac-server'
      });
      console.log('QR data:', qrData);
      
      // Generate QR code using qrcode library
      const QRCode = await import('qrcode');
      const dataURL = await QRCode.toDataURL(qrData, {
        width: 200,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      });
      
      console.log('QR code generated successfully');
      setQrCodeDataURL(dataURL);
    } catch (error) {
      console.error('Error generating QR code:', error);
      // Set a fallback state to show an error message
      setQrCodeDataURL('error');
    }
  };
  
  const getMacIPAddress = async () => {
    try {
      // Try to get local network IP address using RTCPeerConnection
      const RTCPeerConnection = window.RTCPeerConnection || window.webkitRTCPeerConnection || window.mozRTCPeerConnection;
      
      if (RTCPeerConnection) {
        return new Promise((resolve) => {
          const pc = new RTCPeerConnection({ iceServers: [] });
          const noop = () => {};
          let resolved = false;
          
          pc.createDataChannel('');
          pc.createOffer()
            .then(pc.setLocalDescription.bind(pc))
            .catch(noop);
          
          pc.onicecandidate = (ice) => {
            if (resolved || !ice || !ice.candidate || !ice.candidate.candidate) return;
            
            const myIP = /([0-9]{1,3}(\.[0-9]{1,3}){3})/.exec(ice.candidate.candidate)?.[1];
            
            if (myIP && myIP !== '127.0.0.1') {
              resolved = true;
              pc.onicecandidate = noop;
              pc.close();
              console.log('Detected IP via WebRTC:', myIP);
              resolve(myIP);
            }
          };
          
          // Fallback after 2 seconds - use a more likely IP for your network
          setTimeout(() => {
            if (!resolved) {
              resolved = true;
              pc.close();
              console.log('Using fallback IP address');
              resolve('10.180.30.163'); // Use the known IP from your network
            }
          }, 2000);
        });
      } else {
        console.log('WebRTC not supported, using fallback IP');
        return '10.180.30.163'; // Use the known IP from your network
      }
    } catch (error) {
      console.error('Error getting IP address:', error);
      return '10.180.30.163'; // Use the known IP from your network
    }
  };
  
  const generateSecretKey = () => {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  };
  
  const stats = [
    {
      label: 'Connected Devices',
      value: connectionStatus.connectedDevice ? 1 : 0,
      icon: '📱',
      color: connectionStatus.connectedDevice ? 'text-green-400' : 'text-gray-400',
    },
    {
      label: 'Notifications Today',
      value: notifications.filter(n => {
        const today = new Date().toDateString();
        return new Date(n.timestamp).toDateString() === today;
      }).length,
      icon: '🔔',
      color: 'text-blue-400',
    },
    {
      label: 'Calls Today',
      value: notifications.filter(n => {
        const today = new Date().toDateString();
        return new Date(n.timestamp).toDateString() === today && n.app === 'Phone';
      }).length,
      icon: '�',
      color: 'text-green-400',
    },
    {
      label: 'Files Received',
      value: 0, // This would come from file server
      icon: '�',
      color: 'text-purple-400',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg p-6 text-white">
        <h1 className="text-2xl font-bold mb-2">Welcome to Android-Mac Bridge</h1>
        <p className="text-blue-100">
          {connectionStatus.connectedDevice 
            ? `Connected to device at ${connectionStatus.connectedDevice.ip}`
            : 'Connect your Android device to get started'
          }
        </p>
      </div>

      {/* Connection Section */}
      {!connectionStatus.connectedDevice ? (
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <h2 className="text-xl font-semibold text-white mb-4">Connect Your Android Device</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* QR Code */}
            <div className="text-center">
              <h3 className="text-lg font-medium text-white mb-3">Scan QR Code</h3>
              {qrCodeDataURL && qrCodeDataURL !== 'error' ? (
                <div className="bg-white p-4 rounded-lg inline-block mb-4">
                  <img 
                    src={qrCodeDataURL} 
                    alt="Connection QR Code" 
                    className="w-48 h-48"
                  />
                </div>
              ) : qrCodeDataURL === 'error' ? (
                <div className="mb-4">
                  <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg mb-2">
                    <strong>Error:</strong> Could not generate QR code. Please use manual connection below.
                  </div>
                  <button
                    onClick={generateQRCode}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm"
                  >
                    Retry QR Code Generation
                  </button>
                </div>
              ) : (
                <div className="bg-gray-700 w-48 h-48 mx-auto rounded-lg flex items-center justify-center mb-4">
                  <span className="text-gray-400">Generating QR Code...</span>
                </div>
              )}
              <p className="text-gray-400 text-sm">
                Open the Android app and scan this QR code
              </p>
            </div>
            
            {/* Manual Connection Info */}
            <div>
              <h3 className="text-lg font-medium text-white mb-3">Manual Connection</h3>
              <div className="space-y-3">
                <div className="bg-gray-700 p-3 rounded-lg">
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    Mac IP Address
                  </label>
                  <div className="flex items-center justify-between">
                    <span className="text-white font-mono">{macIPAddress || 'Loading...'}</span>
                    <button
                      onClick={() => navigator.clipboard.writeText(macIPAddress)}
                      className="text-blue-400 hover:text-blue-300 text-sm"
                    >
                      Copy
                    </button>
                  </div>
                </div>
                
                <div className="bg-gray-700 p-3 rounded-lg">
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    Secret Key
                  </label>
                  <div className="flex items-center justify-between">
                    <span className="text-white font-mono text-sm">{secretKey || 'Loading...'}</span>
                    <button
                      onClick={() => navigator.clipboard.writeText(secretKey)}
                      className="text-blue-400 hover:text-blue-300 text-sm"
                    >
                      Copy
                    </button>
                  </div>
                </div>
                
                <div className="bg-gray-700 p-3 rounded-lg">
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    Port
                  </label>
                  <span className="text-white font-mono">8080</span>
                </div>
              </div>
              
              <p className="text-gray-400 text-sm mt-4">
                Enter these details manually in the Android app if QR scanning doesn't work
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-green-800 border border-green-700 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="status-indicator status-connected" />
              <span className="text-green-100 font-medium">
                Connected to Android device at {connectionStatus.connectedDevice.ip}
              </span>
            </div>
            <button
              onClick={onDisconnect}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm"
            >
              Disconnect
            </button>
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <div key={index} className="bg-gray-800 rounded-lg p-6 border border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">{stat.label}</p>
                <p className={`text-2xl font-bold ${stat.color}`}>
                  {stat.value}
                </p>
              </div>
              <div className="text-3xl">{stat.icon}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
        <h2 className="text-xl font-semibold text-white mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <QuickActionCard
            title="Scan QR Code"
            description="Connect a new Android device"
            icon="📱"
            action="/scanner"
            disabled={false}
          />
          <QuickActionCard
            title="View Notifications"
            description="See all received notifications"
            icon="🔔"
            action="/notifications"
            disabled={false}
          />
          <QuickActionCard
            title="Manage Files"
            description="Browse received files"
            icon="📁"
            action="/files"
            disabled={false}
          />
        </div>
      </div>

      {/* Clipboard Testing */}
      {connectionStatus.connectedDevice && (
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <h2 className="text-xl font-semibold text-white mb-4">Clipboard Testing</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              onClick={async () => {
                const testText = `Test from Mac ${new Date().toLocaleTimeString()}`;
                try {
                  await navigator.clipboard.writeText(testText);
                  alert(`Copied "${testText}" to Mac clipboard. This should sync to Android if clipboard sync is working!`);
                } catch (error) {
                  alert('Failed to write to clipboard: ' + error.message);
                }
              }}
              className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-3 rounded-lg text-sm font-medium flex items-center justify-center space-x-2"
            >
              <span>🧪</span>
              <span>Test Mac → Android Sync</span>
            </button>
            
            <button
              onClick={async () => {
                try {
                  const clipboardText = await navigator.clipboard.readText();
                  alert(`Current Mac clipboard: "${clipboardText}"`);
                } catch (error) {
                  alert('Failed to read clipboard: ' + error.message);
                }
              }}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-3 rounded-lg text-sm font-medium flex items-center justify-center space-x-2"
            >
              <span>📋</span>
              <span>Read Mac Clipboard</span>
            </button>
          </div>
          <p className="text-gray-400 text-xs text-center mt-3">
            Use these buttons to test clipboard sync between Mac and Android
          </p>
        </div>
      )}

      {/* Test Call Detection */}
      <TestCallButtons />

      {/* Test Notification Component */}
      <TestNotificationComponent />

      {/* Recent Notifications */}
      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-white">Recent Notifications</h2>
          <a 
            href="/notifications"
            className="text-blue-400 hover:text-blue-300 text-sm"
          >
            View All
          </a>
        </div>
        
        {recentNotifications.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            <div className="text-4xl mb-2">🔔</div>
            <p>No notifications received yet</p>
            <p className="text-sm mt-1">
              Notifications will appear here once your Android device is connected
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {recentNotifications.map((notification, index) => (
              <div key={index} className="notification-item animate-fade-in">
                <div className="flex items-start space-x-3">
                  <div className="text-2xl">📱</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 mb-1">
                      <span className="font-medium text-white">{notification.app}</span>
                      <span className="text-xs text-gray-400">
                        {new Date(notification.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <h3 className="text-sm font-medium text-blue-400 mb-1">
                      {notification.title}
                    </h3>
                    <p className="text-sm text-gray-300 line-clamp-2">
                      {notification.body}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* System Status */}
      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
        <h2 className="text-xl font-semibold text-white mb-4">System Status</h2>
        <div className="space-y-3">
          <StatusItem
            label="WebSocket Server"
            status={connectionStatus.webSocket}
            details={`Port ${connectionStatus.ports?.webSocket || 8080}`}
          />
          <StatusItem
            label="File Transfer Server"
            status={connectionStatus.fileServer}
            details={`Port ${connectionStatus.ports?.fileServer || 3002}`}
          />
          <StatusItem
            label="Notification Sync"
            status={settings.notifications}
            details={settings.notifications ? "Enabled" : "Disabled"}
          />
          <StatusItem
            label="Clipboard Sync"
            status={settings.clipboard}
            details={settings.clipboard ? "Enabled" : "Disabled"}
          />
          <StatusItem
            label="File Transfer"
            status={settings.fileTransfer}
            details={settings.fileTransfer ? "Enabled" : "Disabled"}
          />
        </div>
      </div>
    </div>
  );
}

function QuickActionCard({ title, description, icon, action, disabled }) {
  return (
    <a
      href={action}
      className={`block p-4 rounded-lg border transition-colors duration-200 ${
        disabled
          ? 'bg-gray-700 border-gray-600 cursor-not-allowed opacity-50'
          : 'bg-gray-700 border-gray-600 hover:bg-gray-600 hover:border-gray-500'
      }`}
    >
      <div className="flex items-center space-x-3">
        <div className="text-2xl">{icon}</div>
        <div className="flex-1">
          <h3 className="font-medium text-white">{title}</h3>
          <p className="text-sm text-gray-400">{description}</p>
        </div>
      </div>
    </a>
  );
}

function StatusItem({ label, status, details }) {
  return (
    <div className="flex items-center justify-between p-3 bg-gray-700 rounded-lg">
      <div className="flex items-center space-x-3">
        <div className={`status-indicator ${
          status ? 'status-connected' : 'status-disconnected'
        }`} />
        <span className="text-white">{label}</span>
      </div>
      <span className="text-sm text-gray-400">{details}</span>
    </div>
  );
}

export default Dashboard;
