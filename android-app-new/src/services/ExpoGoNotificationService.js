/**
 * Expo Go Compatible Notification Service
 * 
 * This service provides notification functionality that works in Expo Go
 * without requiring expo-notifications which has limitations in Expo Go.
 */

import { Alert, Platform } from 'react-native';
import * as Device from 'expo-device';

class ExpoGoNotificationService {
  static isInitialized = false;
  static callback = null;

  static initialize(onNotificationReceived) {
    console.log('📱 Initializing Expo Go compatible NotificationService...');
    
    this.callback = onNotificationReceived;
    this.isInitialized = true;
    
    // In Expo Go, we'll use alerts and console logs instead of native notifications
    console.log('📱 ExpoGoNotificationService initialized successfully');
    console.log('📱 Note: Using simplified notifications for Expo Go compatibility');
    
    return true;
  }

  static async showNotification(title, body, data = {}) {
    try {
      console.log('📱 Notification:', { title, body, data });
      
      if (Platform.OS === 'web') {
        // Web notifications
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification(title, { body, data });
        } else {
          Alert.alert(title, body);
        }
      } else {
        // Mobile - use Alert as fallback
        Alert.alert(title, body);
      }
      
      // Trigger callback if available
      if (this.callback) {
        this.callback({
          type: 'notification',
          title,
          body,
          data,
          timestamp: Date.now()
        });
      }
      
      return { success: true };
    } catch (error) {
      console.error('📱 Notification error:', error);
      return { success: false, error: error.message };
    }
  }

  static async requestPermissions() {
    try {
      console.log('📱 Notification permissions requested (Expo Go compatible)');
      
      if (Platform.OS === 'web' && 'Notification' in window) {
        const permission = await Notification.requestPermission();
        return { status: permission };
      }
      
      // For mobile in Expo Go, we'll assume granted since we use alerts
      return { status: 'granted' };
    } catch (error) {
      console.warn('📱 Permission request failed:', error);
      return { status: 'denied' };
    }
  }

  static async scheduleNotification(title, body, trigger = {}) {
    try {
      console.log('📱 Scheduled notification (simulated in Expo Go):', { title, body, trigger });
      
      // In Expo Go, we can't schedule real notifications, so we'll just log it
      setTimeout(() => {
        this.showNotification(title, body, { scheduled: true });
      }, trigger.seconds ? trigger.seconds * 1000 : 1000);
      
      return { success: true, id: `notification_${Date.now()}` };
    } catch (error) {
      console.error('📱 Schedule notification error:', error);
      return { success: false, error: error.message };
    }
  }

  static cleanup() {
    console.log('📱 ExpoGoNotificationService cleanup');
    this.isInitialized = false;
    this.callback = null;
  }
}

export default ExpoGoNotificationService;
