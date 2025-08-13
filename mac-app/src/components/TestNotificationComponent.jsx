import React, { useState, useEffect } from 'react';

function TestNotificationComponent() {
  const [isConnected, setIsConnected] = useState(false);
  const [testHistory, setTestHistory] = useState([]);
  const [notificationCount, setNotificationCount] = useState(0);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    // Check initial connection status
    checkConnectionStatus();
    
    // Listen for connection status changes
    const handleConnectionChange = (event, data) => {
      setIsConnected(data.connected);
    };

    // Listen for test notifications
    const handleTestNotification = (event, data) => {
      console.log('🔔 Test notification received:', data);
      setTestHistory(prev => [
        {
          ...data,
          id: Date.now(),
          received: true
        },
        ...prev.slice(0, 19) // Keep last 20 notifications
      ]);
    };

    if (window.electronAPI) {
      window.electronAPI.onConnectionStatusChange?.(handleConnectionChange);
      window.electronAPI.onTestNotification?.(handleTestNotification);
    }

    // Cleanup
    return () => {
      if (window.electronAPI) {
        // Remove listeners if available
        window.electronAPI.removeConnectionStatusListener?.(handleConnectionChange);
        window.electronAPI.removeTestNotificationListener?.(handleTestNotification);
      }
    };
  }, []);

  const checkConnectionStatus = async () => {
    try {
      if (window.electronAPI && window.electronAPI.getConnectionStatus) {
        const status = await window.electronAPI.getConnectionStatus();
        setIsConnected(status.hasConnectedDevices);
      }
    } catch (error) {
      console.error('Error checking connection status:', error);
    }
  };

  const sendTestNotificationToAndroid = async (type) => {
    try {
      setTesting(true);
      const count = notificationCount + 1;
      setNotificationCount(count);

      const testNotifications = {
        basic: {
          title: 'Test Mac Notification',
          body: `Basic test notification #${count} from Mac`,
          app: 'Mac Test App',
          type: 'notification'
        },
        urgent: {
          title: '🚨 Urgent Test Notification',
          body: `Urgent notification #${count} - High priority test`,
          app: 'Mac Alert System',
          type: 'notification',
          priority: 'high'
        },
        call: {
          title: '📞 Test Call Notification',
          body: `Simulated incoming call test #${count}`,
          app: 'Phone',
          type: 'call_detected',
          callType: 'incoming',
          phoneNumber: '+1234567890',
          contactName: 'Test Contact'
        },
        message: {
          title: '💬 Test Message',
          body: `New message notification test #${count}`,
          app: 'Messages',
          type: 'notification'
        },
        system: {
          title: '⚙️ System Notification',
          body: `System alert test #${count}`,
          app: 'System',
          type: 'notification'
        }
      };

      const notification = testNotifications[type];
      if (!notification) {
        throw new Error('Invalid notification type');
      }

      // Add to history
      const historyItem = {
        ...notification,
        id: Date.now(),
        timestamp: Date.now(),
        sent: true,
        received: false
      };
      setTestHistory(prev => [historyItem, ...prev.slice(0, 19)]);

      // Send notification
      if (window.electronAPI && window.electronAPI.sendTestNotificationToAndroid) {
        const result = await window.electronAPI.sendTestNotificationToAndroid(notification);
        if (result.success) {
          console.log('✅ Test notification sent successfully');
          // Update history to show it was sent successfully
          setTestHistory(prev => 
            prev.map(item => 
              item.id === historyItem.id 
                ? { ...item, sentSuccessfully: true }
                : item
            )
          );
        } else {
          throw new Error(result.error || 'Failed to send notification');
        }
      } else {
        throw new Error('Electron API not available');
      }
    } catch (error) {
      console.error('❌ Failed to send test notification:', error);
      alert(`Failed to send test notification: ${error.message}`);
    } finally {
      setTimeout(() => setTesting(false), 1000);
    }
  };

  const showMacSystemNotification = async (type) => {
    try {
      setTesting(true);
      const count = notificationCount + 1;
      setNotificationCount(count);

      const macNotifications = {
        basic: {
          title: 'Mac Test Notification',
          body: `Local Mac notification test #${count}`,
          urgency: 'normal'
        },
        urgent: {
          title: '🚨 Urgent Mac Alert',
          body: `High priority Mac notification #${count}`,
          urgency: 'critical'
        },
        android_sync: {
          title: '📱 Android Sync Test',
          body: `Testing Android → Mac notification sync #${count}`,
          urgency: 'normal'
        }
      };

      const notification = macNotifications[type];
      if (!notification) {
        throw new Error('Invalid Mac notification type');
      }

      // Add to history
      const historyItem = {
        ...notification,
        id: Date.now(),
        timestamp: Date.now(),
        app: 'Mac System',
        type: 'mac_notification',
        local: true
      };
      setTestHistory(prev => [historyItem, ...prev.slice(0, 19)]);

      // Show Mac system notification
      if (window.electronAPI && window.electronAPI.showMacNotification) {
        const result = await window.electronAPI.showMacNotification(notification);
        if (result.success) {
          console.log('✅ Mac notification shown successfully');
        } else {
          throw new Error(result.error || 'Failed to show Mac notification');
        }
      } else {
        throw new Error('Electron API not available');
      }
    } catch (error) {
      console.error('❌ Failed to show Mac notification:', error);
      alert(`Failed to show Mac notification: ${error.message}`);
    } finally {
      setTimeout(() => setTesting(false), 1000);
    }
  };

  const clearTestHistory = () => {
    setTestHistory([]);
    setNotificationCount(0);
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  const getStatusColor = (status) => {
    return status ? '#10B981' : '#EF4444';
  };

  const getNotificationIcon = (notification) => {
    if (notification.local) return '🖥️';
    if (notification.callType) return '📞';
    if (notification.sent) return '📤';
    if (notification.received) return '📱';
    return '🔔';
  };

  return (
    <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
      {/* Header */}
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-white mb-2 flex items-center">
          🔔 Notification Testing Suite
        </h2>
        <p className="text-gray-400 text-sm">
          Test notifications between Mac and Android devices
        </p>
      </div>

      {/* Status Section */}
      <div className="mb-6">
        <h3 className="text-lg font-medium text-white mb-3">Connection Status</h3>
        <div className="flex items-center space-x-6">
          <div className="flex items-center space-x-2">
            <div 
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: getStatusColor(isConnected) }}
            />
            <span className="text-sm text-gray-300">
              Android Device: {isConnected ? 'Connected' : 'Disconnected'}
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 rounded-full bg-green-500" />
            <span className="text-sm text-gray-300">Mac Notifications: Ready</span>
          </div>
        </div>
      </div>

      {/* Test Android Notifications Section */}
      <div className="mb-6">
        <h3 className="text-lg font-medium text-white mb-3">Test Android Notifications</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4">
          <button
            onClick={() => sendTestNotificationToAndroid('basic')}
            disabled={testing || !isConnected}
            className="flex items-center justify-center px-4 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white rounded-lg text-sm font-medium transition-colors"
          >
            📤 Basic Test
          </button>
          
          <button
            onClick={() => sendTestNotificationToAndroid('urgent')}
            disabled={testing || !isConnected}
            className="flex items-center justify-center px-4 py-3 bg-red-600 hover:bg-red-700 disabled:bg-gray-600 text-white rounded-lg text-sm font-medium transition-colors"
          >
            🚨 Urgent Test
          </button>
          
          <button
            onClick={() => sendTestNotificationToAndroid('call')}
            disabled={testing || !isConnected}
            className="flex items-center justify-center px-4 py-3 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white rounded-lg text-sm font-medium transition-colors"
          >
            📞 Call Test
          </button>
          
          <button
            onClick={() => sendTestNotificationToAndroid('message')}
            disabled={testing || !isConnected}
            className="flex items-center justify-center px-4 py-3 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 text-white rounded-lg text-sm font-medium transition-colors"
          >
            💬 Message Test
          </button>
          
          <button
            onClick={() => sendTestNotificationToAndroid('system')}
            disabled={testing || !isConnected}
            className="flex items-center justify-center px-4 py-3 bg-yellow-600 hover:bg-yellow-700 disabled:bg-gray-600 text-white rounded-lg text-sm font-medium transition-colors"
          >
            ⚙️ System Test
          </button>
        </div>
        
        {!isConnected && (
          <div className="p-3 bg-yellow-900/20 rounded border border-yellow-600/30">
            <p className="text-xs text-yellow-300">
              <strong>Note:</strong> Android device must be connected to test notifications.
            </p>
          </div>
        )}
      </div>

      {/* Test Mac Notifications Section */}
      <div className="mb-6">
        <h3 className="text-lg font-medium text-white mb-3">Test Mac Notifications</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <button
            onClick={() => showMacSystemNotification('basic')}
            disabled={testing}
            className="flex items-center justify-center px-4 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-600 text-white rounded-lg text-sm font-medium transition-colors"
          >
            🖥️ Mac Basic
          </button>
          
          <button
            onClick={() => showMacSystemNotification('urgent')}
            disabled={testing}
            className="flex items-center justify-center px-4 py-3 bg-red-700 hover:bg-red-800 disabled:bg-gray-600 text-white rounded-lg text-sm font-medium transition-colors"
          >
            🚨 Mac Urgent
          </button>
          
          <button
            onClick={() => showMacSystemNotification('android_sync')}
            disabled={testing}
            className="flex items-center justify-center px-4 py-3 bg-green-700 hover:bg-green-800 disabled:bg-gray-600 text-white rounded-lg text-sm font-medium transition-colors"
          >
            📱 Sync Test
          </button>
        </div>
      </div>

      {/* Test History Section */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-medium text-white">
            Test History ({testHistory.length})
          </h3>
          {testHistory.length > 0 && (
            <button
              onClick={clearTestHistory}
              className="text-red-400 hover:text-red-300 text-sm"
            >
              Clear History
            </button>
          )}
        </div>

        {testHistory.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            <div className="text-3xl mb-2">📝</div>
            <p>No test notifications yet</p>
            <p className="text-sm mt-1">
              Send a test notification to see it appear here
            </p>
          </div>
        ) : (
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {testHistory.map((notification) => (
              <div key={notification.id} className="bg-gray-900 rounded-lg p-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-3 flex-1">
                    <div className="text-lg">
                      {getNotificationIcon(notification)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="font-medium text-blue-400">
                          {notification.app}
                        </span>
                        <span className="text-xs text-gray-400">
                          {formatTime(notification.timestamp)}
                        </span>
                        {notification.sent && (
                          <span className="text-xs bg-blue-900 text-blue-300 px-2 py-1 rounded">
                            Sent
                          </span>
                        )}
                        {notification.received && (
                          <span className="text-xs bg-green-900 text-green-300 px-2 py-1 rounded">
                            Received
                          </span>
                        )}
                        {notification.local && (
                          <span className="text-xs bg-purple-900 text-purple-300 px-2 py-1 rounded">
                            Local
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm font-medium text-white mb-1">
                        {notification.title}
                      </h4>
                      <p className="text-sm text-gray-300">
                        {notification.body}
                      </p>
                      {notification.callType && (
                        <p className="text-xs text-yellow-400 mt-1">
                          Call Type: {notification.callType}
                        </p>
                      )}
                      {notification.phoneNumber && (
                        <p className="text-xs text-gray-400 mt-1">
                          Phone: {notification.phoneNumber}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Testing Status */}
      {testing && (
        <div className="flex items-center justify-center py-3">
          <div className="text-blue-400 text-sm">Testing in progress...</div>
        </div>
      )}

      {/* Info Section */}
      <div className="mt-4 p-3 bg-blue-900/20 rounded border border-blue-600/30">
        <h4 className="text-sm font-medium text-blue-300 mb-2">💡 Testing Guide</h4>
        <div className="text-xs text-blue-200 space-y-1">
          <div>• Use "Test Android Notifications" to send notifications from Mac to Android</div>
          <div>• Use "Test Mac Notifications" to show local Mac system notifications</div>
          <div>• Check Android app for received notifications</div>
          <div>• Verify notification sync is working in both directions</div>
        </div>
      </div>
    </div>
  );
}

export default TestNotificationComponent;
