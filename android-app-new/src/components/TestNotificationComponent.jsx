import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  Alert, 
  ScrollView,
  SafeAreaView 
} from 'react-native';
import { NotificationService } from '../services/NotificationService';
import { WebSocketService } from '../services/WebSocketService';

const TestNotificationComponent = () => {
  const [isServiceInitialized, setIsServiceInitialized] = useState(false);
  const [notificationHistory, setNotificationHistory] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [testCount, setTestCount] = useState(0);

  useEffect(() => {
    initializeService();
    checkConnectionStatus();
    
    // Check connection status periodically
    const interval = setInterval(checkConnectionStatus, 3000);
    return () => clearInterval(interval);
  }, []);

  const initializeService = async () => {
    try {
      await NotificationService.initialize((notification) => {
        console.log('📱 Test notification received:', notification);
        setNotificationHistory(prev => [
          {
            ...notification,
            timestamp: Date.now(),
            id: Date.now()
          },
          ...prev.slice(0, 9) // Keep last 10 notifications
        ]);
      });
      setIsServiceInitialized(true);
      console.log('✅ NotificationService initialized for testing');
    } catch (error) {
      console.error('❌ Failed to initialize NotificationService:', error);
      Alert.alert('Error', 'Failed to initialize notification service: ' + error.message);
    }
  };

  const checkConnectionStatus = () => {
    const connectionState = WebSocketService.getConnectionState();
    setIsConnected(connectionState === 1); // WebSocket.OPEN
  };

  const sendTestLocalNotification = async () => {
    try {
      const count = testCount + 1;
      setTestCount(count);
      
      await NotificationService.sendTestNotification();
      Alert.alert(
        'Test Notification Sent',
        `A test notification #${count} will appear shortly. It should also be sent to your Mac if connected.`
      );
      console.log(`📤 Test notification #${count} scheduled`);
    } catch (error) {
      console.error('❌ Failed to send test notification:', error);
      Alert.alert('Error', 'Failed to send test notification: ' + error.message);
    }
  };

  const sendCustomTestNotification = (type) => {
    const testNotifications = {
      message: {
        appName: 'Messages',
        title: 'New Message',
        text: `Test message from notification tester #${testCount + 1}`,
        packageName: 'com.google.android.apps.messaging'
      },
      email: {
        appName: 'Gmail',
        title: 'New Email',
        text: `You have a new email from test@example.com`,
        packageName: 'com.google.android.gm'
      },
      social: {
        appName: 'Instagram',
        title: 'New Notification',
        text: `Someone liked your photo`,
        packageName: 'com.instagram.android'
      },
      call: {
        appName: 'Phone',
        title: 'Missed Call',
        text: `Missed call from +1234567890`,
        packageName: 'com.android.phone',
        callType: 'missed'
      },
      system: {
        appName: 'System',
        title: 'System Update',
        text: `System update available`,
        packageName: 'com.android.settings'
      }
    };

    const notification = testNotifications[type];
    if (notification) {
      const count = testCount + 1;
      setTestCount(count);
      
      // Simulate receiving this notification
      const formattedNotification = {
        ...notification,
        text: notification.text.replace('#1', `#${count}`),
        timestamp: Date.now()
      };

      // Add to history
      setNotificationHistory(prev => [
        { ...formattedNotification, id: Date.now() },
        ...prev.slice(0, 9)
      ]);

      // Send to Mac if connected
      if (isConnected) {
        const macNotification = {
          type: 'notification',
          app: formattedNotification.appName,
          title: formattedNotification.title,
          body: formattedNotification.text,
          timestamp: formattedNotification.timestamp,
          callType: formattedNotification.callType
        };
        
        WebSocketService.sendMessage(macNotification);
        console.log('📤 Test notification sent to Mac:', macNotification);
      }

      Alert.alert(
        'Test Notification Simulated',
        `Simulated ${type} notification #${count}${isConnected ? ' and sent to Mac' : ''}`
      );
    }
  };

  const clearHistory = () => {
    setNotificationHistory([]);
    setTestCount(0);
    Alert.alert('History Cleared', 'Notification test history has been cleared');
  };

  const getStatusColor = (status) => {
    return status ? '#10B981' : '#EF4444';
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>🔔 Notification Testing</Text>
          <Text style={styles.subtitle}>
            Test notification functionality and sync with Mac
          </Text>
        </View>

        {/* Status Section */}
        <View style={styles.statusSection}>
          <Text style={styles.sectionTitle}>Status</Text>
          <View style={styles.statusGrid}>
            <View style={styles.statusItem}>
              <View style={[styles.statusIndicator, { backgroundColor: getStatusColor(isServiceInitialized) }]} />
              <Text style={styles.statusText}>Notification Service</Text>
            </View>
            <View style={styles.statusItem}>
              <View style={[styles.statusIndicator, { backgroundColor: getStatusColor(isConnected) }]} />
              <Text style={styles.statusText}>Mac Connection</Text>
            </View>
          </View>
        </View>

        {/* Test Buttons Section */}
        <View style={styles.testSection}>
          <Text style={styles.sectionTitle}>Test Notifications</Text>
          
          <TouchableOpacity 
            style={[styles.testButton, styles.primaryButton]}
            onPress={sendTestLocalNotification}
          >
            <Text style={styles.buttonText}>📱 Send Local Test Notification</Text>
            <Text style={styles.buttonSubtext}>Works in Expo Go</Text>
          </TouchableOpacity>

          <Text style={styles.subSectionTitle}>Simulate App Notifications</Text>
          <View style={styles.buttonGrid}>
            <TouchableOpacity 
              style={[styles.testButton, styles.secondaryButton]}
              onPress={() => sendCustomTestNotification('message')}
            >
              <Text style={styles.buttonText}>💬 Message</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.testButton, styles.secondaryButton]}
              onPress={() => sendCustomTestNotification('email')}
            >
              <Text style={styles.buttonText}>📧 Email</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.testButton, styles.secondaryButton]}
              onPress={() => sendCustomTestNotification('social')}
            >
              <Text style={styles.buttonText}>📸 Social</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.testButton, styles.secondaryButton]}
              onPress={() => sendCustomTestNotification('call')}
            >
              <Text style={styles.buttonText}>📞 Call</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.testButton, styles.secondaryButton]}
              onPress={() => sendCustomTestNotification('system')}
            >
              <Text style={styles.buttonText}>⚙️ System</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* History Section */}
        <View style={styles.historySection}>
          <View style={styles.historyHeader}>
            <Text style={styles.sectionTitle}>Test History ({notificationHistory.length})</Text>
            {notificationHistory.length > 0 && (
              <TouchableOpacity onPress={clearHistory}>
                <Text style={styles.clearButton}>Clear</Text>
              </TouchableOpacity>
            )}
          </View>

          {notificationHistory.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>No test notifications yet</Text>
              <Text style={styles.emptySubtext}>Send a test notification to see it here</Text>
            </View>
          ) : (
            <View style={styles.historyList}>
              {notificationHistory.map((notification) => (
                <View key={notification.id} style={styles.historyItem}>
                  <View style={styles.historyItemHeader}>
                    <Text style={styles.historyApp}>{notification.appName}</Text>
                    <Text style={styles.historyTime}>{formatTime(notification.timestamp)}</Text>
                  </View>
                  <Text style={styles.historyTitle}>{notification.title}</Text>
                  <Text style={styles.historyText}>{notification.text}</Text>
                  {notification.callType && (
                    <Text style={styles.historyCallType}>Call Type: {notification.callType}</Text>
                  )}
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Info Section */}
        <View style={styles.infoSection}>
          <Text style={styles.infoTitle}>💡 Testing Notes</Text>
          <Text style={styles.infoText}>
            • Local notifications work in Expo Go{'\n'}
            • Simulated notifications test Mac sync{'\n'}
            • Real notifications require development build{'\n'}
            • Check Mac app to verify notification sync
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  scrollView: {
    flex: 1,
    padding: 16,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: 8,
  },
  statusSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 12,
  },
  statusGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statusItem: {
    alignItems: 'center',
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginBottom: 4,
  },
  statusText: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  testSection: {
    marginBottom: 24,
  },
  subSectionTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#fff',
    marginTop: 16,
    marginBottom: 12,
  },
  testButton: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#3B82F6',
  },
  secondaryButton: {
    backgroundColor: '#374151',
    flex: 1,
    marginHorizontal: 4,
  },
  buttonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -4,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  buttonSubtext: {
    color: '#9CA3AF',
    fontSize: 12,
    marginTop: 2,
  },
  historySection: {
    marginBottom: 24,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  clearButton: {
    color: '#EF4444',
    fontSize: 14,
  },
  emptyState: {
    padding: 32,
    alignItems: 'center',
  },
  emptyText: {
    color: '#9CA3AF',
    fontSize: 16,
  },
  emptySubtext: {
    color: '#6B7280',
    fontSize: 12,
    marginTop: 4,
  },
  historyList: {
    backgroundColor: '#1F2937',
    borderRadius: 8,
    padding: 16,
  },
  historyItem: {
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#374151',
  },
  historyItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  historyApp: {
    color: '#3B82F6',
    fontWeight: '600',
    fontSize: 14,
  },
  historyTime: {
    color: '#9CA3AF',
    fontSize: 12,
  },
  historyTitle: {
    color: '#fff',
    fontWeight: '500',
    fontSize: 14,
    marginBottom: 2,
  },
  historyText: {
    color: '#D1D5DB',
    fontSize: 13,
  },
  historyCallType: {
    color: '#F59E0B',
    fontSize: 12,
    marginTop: 2,
    fontStyle: 'italic',
  },
  infoSection: {
    backgroundColor: '#1F2937',
    borderRadius: 8,
    padding: 16,
    marginBottom: 24,
  },
  infoTitle: {
    color: '#F59E0B',
    fontWeight: '600',
    fontSize: 14,
    marginBottom: 8,
  },
  infoText: {
    color: '#D1D5DB',
    fontSize: 12,
    lineHeight: 16,
  },
});

export default TestNotificationComponent;
