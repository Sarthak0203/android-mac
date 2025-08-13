import { DeviceEventEmitter, PermissionsAndroid, Platform, Alert, Linking, NativeModules } from 'react-native';
// Note: expo-notifications removed for Expo Go compatibility

// Safe import with error handling
let CallDetectorManager = null;
try {
  CallDetectorManager = require('react-native-call-detection').default;
} catch (error) {
  console.warn('📞 react-native-call-detection not available:', error.message);
}

// Safe native module access
const getTelecomManager = () => {
  try {
    return NativeModules.TelecomManager || null;
  } catch (error) {
    console.warn('📞 TelecomManager not available:', error.message);
    return null;
  }
};

const getCallManager = () => {
  try {
    return NativeModules.CallManager || null;
  } catch (error) {
    console.warn('📞 CallManager not available:', error.message);
    return null;
  }
};

class CallService {
  static callListener = null;
  static callDetector = null;
  static onCallCallback = null;
  static isMonitoring = false;
  static activeCall = null;
  static hasNativeSupport = false;

  static async initialize(callback) {
    this.onCallCallback = callback;
    
    console.log('🔥 CallService: Initializing call detection...');
    
    if (Platform.OS !== 'android') {
      console.warn('CallService: Call detection only available on Android');
      return false;
    }

    // Check for native support
    this.hasNativeSupport = !!(getTelecomManager() || getCallManager());
    console.log('📞 Native call support available:', this.hasNativeSupport);

    // Request phone permissions
    const hasPermissions = await this.requestPhonePermissions();
    
    if (hasPermissions) {
      this.setupCallListeners();
      return true;
    } else {
      console.warn('CallService: Phone permissions not granted');
      return false;
    }
  }

  static async requestPhonePermissions() {
    try {
      if (Platform.OS === 'android') {
        const permissions = [
          PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE,
          PermissionsAndroid.PERMISSIONS.CALL_PHONE,
          PermissionsAndroid.PERMISSIONS.READ_CALL_LOG,
          PermissionsAndroid.PERMISSIONS.PROCESS_OUTGOING_CALLS,
        ];

        // Add optional permissions if available
        try {
          if (PermissionsAndroid.PERMISSIONS.ANSWER_PHONE_CALLS) {
            permissions.push(PermissionsAndroid.PERMISSIONS.ANSWER_PHONE_CALLS);
          }
          if (PermissionsAndroid.PERMISSIONS.MANAGE_OWN_CALLS) {
            permissions.push(PermissionsAndroid.PERMISSIONS.MANAGE_OWN_CALLS);
          }
        } catch (e) {
          console.log('📞 Optional permissions not available on this Android version');
        }

        const results = await PermissionsAndroid.requestMultiple(permissions);
        
        const criticalPermissions = [
          PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE,
          PermissionsAndroid.PERMISSIONS.CALL_PHONE,
        ];

        const criticalGranted = criticalPermissions.every(permission => 
          results[permission] === PermissionsAndroid.RESULTS.GRANTED
        );

        if (criticalGranted) {
          console.log('📞 Critical phone permissions granted');
          return true;
        } else {
          console.warn('📞 Critical phone permissions denied:', results);
          return false;
        }
      }
      return false;
    } catch (error) {
      console.error('Error requesting phone permissions:', error);
      return false;
    }
  }

  static setupCallListeners() {
    try {
      console.log('📞 Setting up call listeners...');
      
      // Try to setup call detection with error handling
      if (CallDetectorManager) {
        try {
          this.callDetector = new CallDetectorManager(
            (callState, phoneNumber) => {
              console.log('📞 Real call detected:', { callState, phoneNumber });
              this.handleRealCallStateChange(callState, phoneNumber);
            },
            true, // requestPermissions
            () => {
              console.log('📞 Call detector permissions granted');
            },
            () => {
              console.warn('📞 Call detector permissions denied');
            }
          );
          console.log('📞 CallDetectorManager initialized successfully');
        } catch (error) {
          console.warn('📞 Failed to initialize CallDetectorManager:', error.message);
          this.callDetector = null;
        }
      } else {
        console.log('📞 CallDetectorManager not available, using fallback methods');
      }

      // Setup device event listeners with error handling
      try {
        this.callListener = DeviceEventEmitter.addListener('phoneCallStateChanged', (callState) => {
          this.handleCallStateChange(callState);
        });

        DeviceEventEmitter.addListener('incomingCall', (callData) => {
          this.handleIncomingCall(callData);
        });

        DeviceEventEmitter.addListener('outgoingCall', (callData) => {
          this.handleOutgoingCall(callData);
        });

        console.log('📞 DeviceEventEmitter listeners setup');
      } catch (error) {
        console.warn('📞 Failed to setup DeviceEventEmitter listeners:', error.message);
      }

      this.isMonitoring = true;
      console.log('📞 Call listeners setup complete');
      
    } catch (error) {
      console.warn('CallService: Failed to set up call listeners:', error);
    }
  }

  static handleRealCallStateChange(callState, phoneNumber) {
    console.log('📞 Real call state changed:', { callState, phoneNumber });
    
    // Update active call state
    if (callState === 'Incoming' || callState === 'Dialing' || callState === 'Offhook') {
      this.activeCall = {
        phoneNumber,
        state: callState,
        startTime: Date.now(),
      };
    } else if (callState === 'Disconnected' || callState === 'Idle') {
      this.activeCall = null;
    }
    
    if (this.onCallCallback) {
      let callType, title, text;
      
      switch (callState) {
        case 'Incoming':
          callType = 'incoming';
          title = 'Incoming Call';
          text = `Call from ${this.formatPhoneNumber(phoneNumber)}`;
          break;
        case 'Dialing':
          callType = 'outgoing';
          title = 'Outgoing Call';
          text = `Calling ${this.formatPhoneNumber(phoneNumber)}`;
          break;
        case 'Offhook':
          callType = 'active';
          title = 'Call Active';
          text = `Call with ${this.formatPhoneNumber(phoneNumber)} is active`;
          break;
        case 'Disconnected':
          callType = 'ended';
          title = 'Call Ended';
          text = `Call with ${this.formatPhoneNumber(phoneNumber)} ended`;
          break;
        case 'Idle':
          return; // Don't send notification for idle state
        default:
          callType = 'unknown';
          title = 'Call State Changed';
          text = `Call state: ${callState}`;
      }
      
      const callData = {
        packageName: 'com.android.dialer',
        appName: 'Phone',
        title,
        text,
        timestamp: Date.now(),
        callType,
        phoneNumber: phoneNumber || 'Unknown',
        contactName: null,
        isReal: true,
        state: callState,
      };
      
      try {
        this.onCallCallback(callData);
      } catch (error) {
        console.error('📞 Error in callback:', error);
      }
    }
  }

  // ACTUAL CALLING FUNCTIONS WITH ERROR HANDLING

  /**
   * Make an outgoing call to a phone number
   */
  static async makeCall(phoneNumber) {
    try {
      console.log('📞 Making call to:', phoneNumber);
      
      if (!phoneNumber) {
        throw new Error('Phone number is required');
      }

      // Check for native support - if not available, show friendly message
      const TelecomManager = getTelecomManager();
      const CallManager = getCallManager();
      
      if (!TelecomManager && !CallManager) {
        console.warn('📞 Native call modules not available - using Linking fallback');
        Alert.alert(
          'Call Feature Unavailable',
          'Direct call management requires a development build. Opening dialer instead...',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Dialer', onPress: () => this.openDialer(phoneNumber) }
          ]
        );
        return { success: false, error: 'TelecomManager not available - cannot make calls' };
      }

      // Clean the phone number
      const cleanNumber = this.cleanPhoneNumber(phoneNumber);
      const callUrl = `tel:${cleanNumber}`;
      
      // Check if device can make calls
      const canCall = await Linking.canOpenURL(callUrl);
      
      if (!canCall) {
        throw new Error('Device cannot make calls');
      }

      // Make the call
      await Linking.openURL(callUrl);
      
      console.log('📞 Call initiated successfully');
      
      // Update active call state
      this.activeCall = {
        phoneNumber: cleanNumber,
        state: 'Dialing',
        startTime: Date.now(),
      };
      
      return { success: true, phoneNumber: cleanNumber };
      
    } catch (error) {
      console.error('📞 Error making call:', error);
      Alert.alert('Call Failed', `Unable to make call: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  static async openDialer(phoneNumber) {
    try {
      const cleanNumber = this.cleanPhoneNumber(phoneNumber);
      const callUrl = `tel:${cleanNumber}`;
      await Linking.openURL(callUrl);
      console.log('📞 Dialer opened successfully');
      return { success: true };
    } catch (error) {
      console.error('📞 Error opening dialer:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Answer an incoming call
   */
  static async answerCall(phoneNumber = null) {
    try {
      console.log('📞 Attempting to answer call:', phoneNumber);
      
      if (Platform.OS !== 'android') {
        throw new Error('Answer call only supported on Android');
      }

      const TelecomManager = getTelecomManager();
      const CallManager = getCallManager();

      // Method 1: Using TelecomManager (requires native module)
      if (TelecomManager && TelecomManager.answerCall) {
        try {
          const result = await TelecomManager.answerCall();
          if (result && result.success) {
            console.log('📞 Call answered via TelecomManager');
            return { success: true, method: 'TelecomManager' };
          }
        } catch (error) {
          console.warn('📞 TelecomManager.answerCall failed:', error.message);
        }
      }

      // Method 2: Using CallManager (requires native implementation)
      if (CallManager && CallManager.answerCall) {
        try {
          const result = await CallManager.answerCall();
          if (result && result.success) {
            console.log('📞 Call answered via CallManager');
            return { success: true, method: 'CallManager' };
          }
        } catch (error) {
          console.warn('📞 CallManager.answerCall failed:', error.message);
        }
      }

      // Method 3: Try intent-based answer (Android-specific)
      if (Platform.OS === 'android') {
        try {
          // This would require a native module to send the proper Android intent
          console.log('📞 Attempting intent-based answer (requires native module)');
        } catch (error) {
          console.warn('📞 Intent-based answer failed:', error.message);
        }
      }

      // Method 4: Simulate answer for development
      console.log('📞 Using simulation mode for call answer');
      Alert.alert(
        'Call Answer', 
        `Answered call${phoneNumber ? ` from ${this.formatPhoneNumber(phoneNumber)}` : ''}\n\nNote: This is simulation mode. For real call control, implement native Android modules.`,
        [{ text: 'OK' }]
      );
      
      return { success: true, method: 'simulation' };
      
    } catch (error) {
      console.error('📞 Error answering call:', error);
      Alert.alert('Answer Failed', `Unable to answer call: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  /**
   * Decline/Reject an incoming call
   */
  static async declineCall(phoneNumber = null) {
    try {
      console.log('📞 Attempting to decline call:', phoneNumber);
      
      if (Platform.OS !== 'android') {
        throw new Error('Decline call only supported on Android');
      }

      const TelecomManager = getTelecomManager();
      const CallManager = getCallManager();

      // Method 1: Using TelecomManager
      if (TelecomManager && TelecomManager.rejectCall) {
        try {
          const result = await TelecomManager.rejectCall();
          if (result && result.success) {
            console.log('📞 Call declined via TelecomManager');
            return { success: true, method: 'TelecomManager' };
          }
        } catch (error) {
          console.warn('📞 TelecomManager.rejectCall failed:', error.message);
        }
      }

      // Method 2: Using CallManager
      if (CallManager && CallManager.rejectCall) {
        try {
          const result = await CallManager.rejectCall();
          if (result && result.success) {
            console.log('📞 Call declined via CallManager');
            return { success: true, method: 'CallManager' };
          }
        } catch (error) {
          console.warn('📞 CallManager.rejectCall failed:', error.message);
        }
      }

      // Method 3: Simulate decline for development
      console.log('📞 Using simulation mode for call decline');
      Alert.alert(
        'Call Declined', 
        `Declined call${phoneNumber ? ` from ${this.formatPhoneNumber(phoneNumber)}` : ''}\n\nNote: This is simulation mode.`,
        [{ text: 'OK' }]
      );
      
      return { success: true, method: 'simulation' };
      
    } catch (error) {
      console.error('📞 Error declining call:', error);
      Alert.alert('Decline Failed', `Unable to decline call: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  /**
   * End/Hangup an active call
   */
  static async hangupCall(phoneNumber = null) {
    try {
      console.log('📞 Attempting to hang up call:', phoneNumber);
      
      if (Platform.OS !== 'android') {
        throw new Error('Hangup call only supported on Android');
      }

      const TelecomManager = getTelecomManager();
      const CallManager = getCallManager();

      // Method 1: Using TelecomManager
      if (TelecomManager && TelecomManager.endCall) {
        try {
          const result = await TelecomManager.endCall();
          if (result && result.success) {
            console.log('📞 Call ended via TelecomManager');
            this.activeCall = null;
            return { success: true, method: 'TelecomManager' };
          }
        } catch (error) {
          console.warn('📞 TelecomManager.endCall failed:', error.message);
        }
      }

      // Method 2: Using CallManager
      if (CallManager && CallManager.endCall) {
        try {
          const result = await CallManager.endCall();
          if (result && result.success) {
            console.log('📞 Call ended via CallManager');
            this.activeCall = null;
            return { success: true, method: 'CallManager' };
          }
        } catch (error) {
          console.warn('📞 CallManager.endCall failed:', error.message);
        }
      }

      // Method 3: Simulate hangup for development
      console.log('📞 Using simulation mode for call hangup');
      Alert.alert(
        'Call Ended', 
        `Hung up call${phoneNumber ? ` with ${this.formatPhoneNumber(phoneNumber)}` : ''}\n\nNote: This is simulation mode.`,
        [{ text: 'OK' }]
      );
      this.activeCall = null;
      
      return { success: true, method: 'simulation' };
      
    } catch (error) {
      console.error('📞 Error hanging up call:', error);
      Alert.alert('Hangup Failed', `Unable to hang up call: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  // UTILITY FUNCTIONS

  static cleanPhoneNumber(phoneNumber) {
    if (!phoneNumber) return '';
    // Remove all non-digit characters except + at the beginning
    return phoneNumber.replace(/(?!^\+)\D/g, '');
  }

  static formatPhoneNumber(phoneNumber) {
    if (!phoneNumber) return 'Unknown Number';
    
    // Basic phone number formatting
    const cleaned = phoneNumber.replace(/\D/g, '');
    
    if (cleaned.length === 10) {
      return cleaned.replace(/(\d{3})(\d{3})(\d{4})/, '($1) $2-$3');
    } else if (cleaned.length === 11) {
      return cleaned.replace(/(\d{1})(\d{3})(\d{3})(\d{4})/, '$1 ($2) $3-$4');
    }
    
    return phoneNumber;
  }

  static validatePhoneNumber(phoneNumber) {
    if (!phoneNumber) return false;
    const cleaned = this.cleanPhoneNumber(phoneNumber);
    // Basic validation - adjust regex based on your needs
    const phoneRegex = /^(\+?1?)?[2-9]\d{2}[2-9]\d{2}\d{4}$/;
    return phoneRegex.test(cleaned);
  }

  // EXISTING METHODS (with error handling)

  static handleCallStateChange(callState) {
    console.log('📞 Call state changed:', callState);
    
    if (this.onCallCallback) {
      try {
        const callData = {
          type: 'call_state_change',
          state: callState.state,
          phoneNumber: callState.phoneNumber || 'Unknown',
          timestamp: Date.now(),
        };
        
        this.onCallCallback(callData);
      } catch (error) {
        console.error('📞 Error in handleCallStateChange callback:', error);
      }
    }
  }

  static handleIncomingCall(callData) {
    console.log('📞 Incoming call detected:', callData);
    
    if (this.onCallCallback) {
      try {
        const notificationData = {
          packageName: 'com.android.dialer',
          appName: 'Phone',
          title: 'Incoming Call',
          text: `Call from ${this.formatPhoneNumber(callData.phoneNumber)}`,
          timestamp: Date.now(),
          callType: 'incoming',
          phoneNumber: callData.phoneNumber,
          contactName: callData.contactName || null,
        };
        
        this.onCallCallback(notificationData);
      } catch (error) {
        console.error('📞 Error in handleIncomingCall callback:', error);
      }
    }
  }

  static handleOutgoingCall(callData) {
    console.log('📞 Outgoing call detected:', callData);
    
    if (this.onCallCallback) {
      try {
        const notificationData = {
          packageName: 'com.android.dialer',
          appName: 'Phone',
          title: 'Outgoing Call',
          text: `Calling ${this.formatPhoneNumber(callData.phoneNumber)}`,
          timestamp: Date.now(),
          callType: 'outgoing',
          phoneNumber: callData.phoneNumber,
          contactName: callData.contactName || null,
        };
        
        this.onCallCallback(notificationData);
      } catch (error) {
        console.error('📞 Error in handleOutgoingCall callback:', error);
      }
    }
  }

  // Enhanced call action handler from Mac with error handling
  static async handleCallActionFromMac(action) {
    console.log('📞 Received call action from Mac:', action);
    
    try {
      let result;
      switch (action.action) {
        case 'call':
        case 'make_call':
          result = await this.makeCall(action.phoneNumber);
          break;
        case 'answer':
          result = await this.answerCall(action.phoneNumber);
          break;
        case 'decline':
        case 'reject':
          result = await this.declineCall(action.phoneNumber);
          break;
        case 'hangup':
        case 'end':
          result = await this.hangupCall(action.phoneNumber);
          break;
        default:
          console.warn('📞 Unknown call action:', action.action);
          result = { success: false, error: 'Unknown action' };
      }
      
      // Send result back to Mac if callback provided
      if (action.callback && this.onCallCallback) {
        try {
          this.onCallCallback({
            type: 'call_action_result',
            action: action.action,
            result,
            timestamp: Date.now(),
          });
        } catch (error) {
          console.error('📞 Error in action result callback:', error);
        }
      }
      
      return result;
      
    } catch (error) {
      console.error('📞 Error handling call action:', error);
      return { success: false, error: error.message };
    }
  }

  // Test functions with error handling (Expo Go compatible)
  static async sendTestCallNotification(type = 'incoming') {
    try {
      const testPhoneNumbers = [
        { number: '+1 (555) 123-4567', contact: 'John Doe' },
        { number: '+1 (555) 987-6543', contact: 'Jane Smith' },
        { number: '+1 (555) 555-0123', contact: 'Mike Johnson' },
      ];
      
      const randomContact = testPhoneNumbers[Math.floor(Math.random() * testPhoneNumbers.length)];
      
      const title = type === 'incoming' ? 'Incoming Call' : 'Outgoing Call';
      const body = type === 'incoming' 
        ? `Call from ${randomContact.contact}`
        : `Calling ${randomContact.contact}`;

      // Use Alert instead of Notifications for Expo Go compatibility
      Alert.alert(
        `Test ${title}`,
        `${body} (${randomContact.number})\n\nNote: This is a test notification for Expo Go.`,
        [{ text: 'OK' }]
      );

      if (this.onCallCallback) {
        try {
          const callData = {
            packageName: 'com.android.dialer',
            appName: 'Phone',
            title,
            text: body,
            body: body,
            timestamp: Date.now(),
            callType: type,
            phoneNumber: randomContact.number,
            contactName: randomContact.contact,
            isTest: true,
          };
          
          this.onCallCallback(callData);
        } catch (error) {
          console.error('📞 Error in test notification callback:', error);
        }
      }
      
      console.log(`📞 Test ${type} call notification sent for ${randomContact.contact}`);
    } catch (error) {
      console.warn('Failed to send test call notification:', error);
    }
  }

  static isCallNotification(notification) {
    if (!notification) return false;
    
    const callPackages = [
      'com.android.dialer',
      'com.android.phone',
      'com.google.android.dialer',
      'com.samsung.android.dialer',
    ];
    
    const callTitles = [
      'incoming call',
      'outgoing call',
      'missed call',
      'call ended',
      'call from',
      'calling',
    ];
    
    const packageMatch = callPackages.some(pkg => 
      notification.packageName?.toLowerCase().includes(pkg)
    );
    
    const titleMatch = callTitles.some(title =>
      notification.title?.toLowerCase().includes(title) ||
      notification.text?.toLowerCase().includes(title)
    );
    
    return packageMatch || titleMatch || notification.callType;
  }

  static enhanceCallNotification(notification) {
    if (!this.isCallNotification(notification)) {
      return notification;
    }

    return {
      ...notification,
      appName: 'Phone',
      enhanced: true,
      category: 'call',
    };
  }

  static cleanup() {
    try {
      if (this.callListener) {
        this.callListener.remove();
        this.callListener = null;
      }
      
      if (this.callDetector) {
        this.callDetector.dispose();
        this.callDetector = null;
      }
      
      this.isMonitoring = false;
      this.onCallCallback = null;
      this.activeCall = null;
      console.log('📞 CallService cleaned up');
    } catch (error) {
      console.error('📞 Error during cleanup:', error);
    }
  }

  static getStatus() {
    return {
      isMonitoring: this.isMonitoring,
      hasCallback: !!this.onCallCallback,
      platform: Platform.OS,
      activeCall: this.activeCall,
      hasNativeSupport: this.hasNativeSupport,
      hasCallDetector: !!this.callDetector,
      callDetectorAvailable: !!CallDetectorManager,
    };
  }

  static getActiveCall() {
    return this.activeCall;
  }
}

export default CallService;