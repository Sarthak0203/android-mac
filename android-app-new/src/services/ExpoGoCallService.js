/**
 * Expo Go Compatible Call Detection Service
 * 
 * This service provides basic call functionality that works in Expo Go
 * without requiring native modules.
 */

import { Alert, Linking, Platform } from 'react-native';

class ExpoGoCallService {
  static isInitialized = false;
  static callback = null;
  static callHistory = [];
  static activeCall = null;

  static async initialize(onCallEvent) {
    console.log('📞 Initializing Expo Go compatible CallService...');
    
    this.callback = onCallEvent;
    this.isInitialized = true;
    
    console.log('📞 ExpoGoCallService initialized successfully');
    console.log('📞 Note: Using simplified call features for Expo Go compatibility');
    
    return true;
  }

  static async makeCall(phoneNumber) {
    try {
      console.log('📞 Making call to:', phoneNumber);
      
      if (!phoneNumber) {
        throw new Error('Phone number is required');
      }

      // Show user-friendly dialog
      return new Promise((resolve) => {
        Alert.alert(
          'Make Call',
          `Open phone dialer for ${phoneNumber}?`,
          [
            { 
              text: 'Cancel', 
              style: 'cancel',
              onPress: () => resolve({ success: false, cancelled: true })
            },
            { 
              text: 'Call', 
              onPress: async () => {
                try {
                  const cleanNumber = this.cleanPhoneNumber(phoneNumber);
                  const callUrl = `tel:${cleanNumber}`;
                  
                  const canCall = await Linking.canOpenURL(callUrl);
                  if (canCall) {
                    await Linking.openURL(callUrl);
                    
                    // Add to call history
                    this.addToCallHistory({
                      phoneNumber: cleanNumber,
                      type: 'outgoing',
                      timestamp: Date.now(),
                      method: 'dialer'
                    });
                    
                    // Trigger callback
                    if (this.callback) {
                      this.callback({
                        type: 'call_initiated',
                        phoneNumber: cleanNumber,
                        timestamp: Date.now()
                      });
                    }
                    
                    resolve({ success: true, phoneNumber: cleanNumber });
                  } else {
                    throw new Error('Device cannot make calls');
                  }
                } catch (error) {
                  console.error('📞 Call error:', error);
                  Alert.alert('Call Failed', error.message);
                  resolve({ success: false, error: error.message });
                }
              }
            }
          ]
        );
      });
      
    } catch (error) {
      console.error('📞 Make call error:', error);
      return { success: false, error: error.message };
    }
  }

  static cleanPhoneNumber(phoneNumber) {
    // Remove non-digit characters except +
    return phoneNumber.replace(/[^\d+]/g, '');
  }

  static addToCallHistory(callData) {
    this.callHistory.unshift(callData);
    
    // Keep only last 50 calls
    if (this.callHistory.length > 50) {
      this.callHistory = this.callHistory.slice(0, 50);
    }
  }

  static getCallHistory() {
    return this.callHistory;
  }

  static getCallStats() {
    const total = this.callHistory.length;
    const outgoing = this.callHistory.filter(call => call.type === 'outgoing').length;
    const incoming = this.callHistory.filter(call => call.type === 'incoming').length;
    const missed = 0; // Not tracking missed calls in Expo Go
    
    // Return structure expected by the app
    return {
      total,
      outgoing,
      incoming,
      missed,
      today: {
        total,
        outgoing,
        incoming,
        missed
      },
      lastCall: this.callHistory[0] || null
    };
  }

  static async answerCall() {
    console.log('📞 Answer call not supported in Expo Go');
    Alert.alert(
      'Feature Limited', 
      'Call answering requires a development build. This feature is not available in Expo Go.'
    );
    return { success: false, error: 'Not supported in Expo Go' };
  }

  static async rejectCall() {
    console.log('📞 Reject call not supported in Expo Go');
    Alert.alert(
      'Feature Limited', 
      'Call rejection requires a development build. This feature is not available in Expo Go.'
    );
    return { success: false, error: 'Not supported in Expo Go' };
  }

  static getNativeCapabilities() {
    return {
      canMakeCalls: true, // Via dialer
      canAnswerCalls: false,
      canRejectCalls: false,
      canDetectCalls: false,
      canAccessContacts: false,
      telecomManager: false,
      callDetector: false,
      phoneStateManager: false,
      contactManager: false,
      isInitialized: this.isInitialized
    };
  }

  static cleanup() {
    console.log('📞 ExpoGoCallService cleanup');
    this.isInitialized = false;
    this.callback = null;
  }
}

export default ExpoGoCallService;
