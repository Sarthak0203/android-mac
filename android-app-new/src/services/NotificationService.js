import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

class NotificationService {
  static notificationListener = null;
  static responseListener = null;
  static onNotificationCallback = null;

  static async initialize(callback) {
    this.onNotificationCallback = callback;
    
    // Check if we're in Expo Go and handle limitations
    if (__DEV__ && !Device.isDevice) {
      console.warn('NotificationService: Running in simulator/Expo Go - notifications may not work fully');
    }
    
    // Check if we're in Expo Go specifically
    try {
      const isExpoGo = !Device.isDevice || !Device.deviceYearClass;
      if (isExpoGo) {
        console.warn('NotificationService: Expo Go detected - real notification listening unavailable');
        console.warn('NotificationService: Use development build for full notification access');
      }
    } catch (error) {
      console.warn('NotificationService: Could not determine runtime environment');
    }
    
    // Request notification permissions
    const hasPermissions = await this.requestNotificationAccess();
    
    if (hasPermissions) {
      // Listen for notification events
      this.setupNotificationListeners();
    } else {
      console.warn('NotificationService: No permissions granted, skipping listener setup');
    }
  }

  static async requestNotificationAccess() {
    try {
      if (Device.isDevice) {
        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;
        
        if (existingStatus !== 'granted') {
          const { status } = await Notifications.requestPermissionsAsync();
          finalStatus = status;
        }
        
        if (finalStatus !== 'granted') {
          console.warn('Push notification permissions not granted');
          return false;
        }
        
        console.log('Notification permissions granted');
        return true;
      } else {
        console.warn('Must use physical device for notifications (running in simulator/Expo Go)');
        return false;
      }
    } catch (error) {
      console.error('Error requesting notification access (likely Expo Go limitation):', error);
      return false;
    }
  }

  static setupNotificationListeners() {
    try {
      // Listen for notifications received while the app is foregrounded
      this.notificationListener = Notifications.addNotificationReceivedListener(notification => {
        console.log('Notification received in foreground:', notification);
        this.handleNotification(notification);
      });

      // Listen for notifications tapped
      this.responseListener = Notifications.addNotificationResponseReceivedListener(response => {
        console.log('Notification response:', response);
        this.handleNotification(response.notification);
      });
      
      console.log('NotificationService: Listeners set up successfully');
    } catch (error) {
      console.warn('NotificationService: Failed to set up listeners (likely Expo Go limitation):', error);
    }
  }

  // Method to send a test local notification (works in Expo Go)
  static async sendTestNotification(customData = {}) {
    try {
      const testData = {
        title: "Test Android Notification",
        body: "This simulates a real Android notification",
        ...customData
      };

      await Notifications.scheduleNotificationAsync({
        content: {
          title: testData.title,
          body: testData.body,
          data: { 
            testNotification: true,
            ...testData
          },
        },
        trigger: { seconds: 1 },
      });
      console.log('📱 Test notification scheduled:', testData);
      return true;
    } catch (error) {
      console.warn('Failed to schedule test notification:', error);
      return false;
    }
  }

  static handleNotification(notification) {
    if (this.onNotificationCallback) {
      let notificationData;
      
      // Handle test notifications from our app
      if (notification.request?.content?.data?.testNotification) {
        notificationData = {
          packageName: 'com.androidmacbridge.testapp',
          appName: 'Test App',
          title: notification.request.content.title || 'Test Title',
          text: notification.request.content.body || 'Test Body',
          timestamp: Date.now(),
        };
      } else {
        // Handle real notifications (works in development build)
        notificationData = {
          packageName: notification.request?.identifier || 'unknown',
          appName: notification.request?.content?.categoryIdentifier || 'Unknown App',
          title: notification.request?.content?.title || 'No Title',
          text: notification.request?.content?.body || 'No Content',
          timestamp: Date.now(),
        };
      }
      
      console.log('Processing notification:', notificationData);
      
      if (this.shouldProcessNotification(notificationData)) {
        this.onNotificationCallback(notificationData);
      }
    }
  }

  static shouldProcessNotification(notification) {
    const systemPackages = [
      'android',
      'com.android.systemui',
      'com.android.settings',
      'com.androidmacbridge.app', // Our own app
    ];
    
    return !systemPackages.some(pkg => 
      notification.packageName?.includes(pkg)
    );
  }

  static cleanup() {
    if (this.notificationListener) {
      Notifications.removeNotificationSubscription(this.notificationListener);
      this.notificationListener = null;
    }
    
    if (this.responseListener) {
      Notifications.removeNotificationSubscription(this.responseListener);
      this.responseListener = null;
    }
  }
}

export default NotificationService;
