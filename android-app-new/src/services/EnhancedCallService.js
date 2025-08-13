/**
 * Enhanced Call Service for Apple Ecosystem-like Experience
 * 
 * This service provides comprehensive call detection, control, and audio routing
 * to enable seamless call management between Android and Mac devices.
 */

import { DeviceEventEmitter, PermissionsAndroid, Platform, Alert, NativeModules } from 'react-native';
import WebSocketService from './WebSocketService';

class EnhancedCallService {
  static callListener = null;
  static onCallCallback = null;
  static isMonitoring = false;
  static activeCall = null;
  static callHistory = [];
  static isInitialized = false;

  // Native module references
  static getTelecomManager = () => {
    try {
      return NativeModules.TelecomManager || null;
    } catch (error) {
      console.warn('📞 TelecomManager not available:', error.message);
      return null;
    }
  };

  static getCallManager = () => {
    try {
      return NativeModules.CallManager || null;
    } catch (error) {
      console.warn('📞 CallManager not available:', error.message);
      return null;
    }
  };

  /**
   * Initialize the enhanced call service
   */
  static async initialize(callback) {
    this.onCallCallback = callback;
    
    console.log('📞 Initializing Enhanced Call Service...');
    
    if (Platform.OS !== 'android') {
      console.warn('Enhanced Call Service only available on Android');
      return false;
    }

    // Request comprehensive phone permissions
    const hasPermissions = await this.requestPhonePermissions();
    
    if (hasPermissions) {
      this.setupCallListeners();
      this.setupMacCallActionListener();
      this.isInitialized = true;
      console.log('📞 Enhanced Call Service initialized successfully');
      return true;
    } else {
      console.warn('Required phone permissions not granted');
      return false;
    }
  }

  /**
   * Request all necessary phone permissions
   */
  static async requestPhonePermissions() {
    try {
      const permissions = [
        PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE,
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
      ];

      const criticalGranted = criticalPermissions.every(permission => 
        results[permission] === PermissionsAndroid.RESULTS.GRANTED
      );

      if (criticalGranted) {
        console.log('📞 Critical phone permissions granted');
        return true;
      } else {
        console.warn('📞 Some critical permissions denied');
        this.showPermissionsAlert();
        return false;
      }
      
    } catch (error) {
      console.error('📞 Permission request error:', error);
      return false;
    }
  }

  /**
   * Setup comprehensive call listeners
   */
  static setupCallListeners() {
    try {
      // Listen for call state changes using multiple methods
      this.setupNativeCallListeners();
      this.setupDeviceEventListeners();
      
      this.isMonitoring = true;
      console.log('📞 Enhanced call listeners setup complete');
      
    } catch (error) {
      console.warn('📞 Failed to set up call listeners:', error);
    }
  }

  /**
   * Setup native call listeners if available
   */
  static setupNativeCallListeners() {
    const telecomManager = this.getTelecomManager();
    const callManager = this.getCallManager();
    
    if (telecomManager) {
      console.log('📞 Setting up TelecomManager listeners');
      // Native module would handle call state monitoring
    }
    
    if (callManager) {
      console.log('📞 Setting up CallManager listeners');
      // Native module would handle call control
    }
  }

  /**
   * Setup device event listeners for call detection
   */
  static setupDeviceEventListeners() {
    try {
      // Listen for incoming calls
      DeviceEventEmitter.addListener('incomingCall', (callData) => {
        this.handleIncomingCall(callData);
      });

      // Listen for outgoing calls
      DeviceEventEmitter.addListener('outgoingCall', (callData) => {
        this.handleOutgoingCall(callData);
      });

      // Listen for call state changes
      DeviceEventEmitter.addListener('callStateChanged', (callData) => {
        this.handleCallStateChange(callData);
      });

      // Listen for call ended
      DeviceEventEmitter.addListener('callEnded', (callData) => {
        this.handleCallEnded(callData);
      });

      console.log('📞 DeviceEventEmitter listeners setup');
    } catch (error) {
      console.warn('📞 Failed to setup DeviceEventEmitter listeners:', error.message);
    }
  }

  /**
   * Setup listener for call actions from Mac
   */
  static setupMacCallActionListener() {
    if (WebSocketService.ws) {
      // This would be handled in the WebSocket message handler
      console.log('📞 Mac call action listener setup');
    }
  }

  /**
   * Handle incoming call detection
   */
  static handleIncomingCall(callData) {
    console.log('📞 Incoming call detected:', callData);
    
    const call = {
      id: Date.now(),
      phoneNumber: callData.phoneNumber || callData.number,
      contactName: callData.contactName || this.getContactName(callData.phoneNumber),
      type: 'incoming',
      state: 'ringing',
      timestamp: Date.now(),
      duration: 0,
    };

    this.activeCall = call;
    this.addToCallHistory(call);
    this.notifyMacOfCall(call);
    
    if (this.onCallCallback) {
      this.onCallCallback({
        type: 'incoming_call',
        call: call,
      });
    }
  }

  /**
   * Handle outgoing call detection
   */
  static handleOutgoingCall(callData) {
    console.log('📞 Outgoing call detected:', callData);
    
    const call = {
      id: Date.now(),
      phoneNumber: callData.phoneNumber || callData.number,
      contactName: callData.contactName || this.getContactName(callData.phoneNumber),
      type: 'outgoing',
      state: 'dialing',
      timestamp: Date.now(),
      duration: 0,
    };

    this.activeCall = call;
    this.addToCallHistory(call);
    this.notifyMacOfCall(call);
    
    if (this.onCallCallback) {
      this.onCallCallback({
        type: 'outgoing_call',
        call: call,
      });
    }
  }

  /**
   * Handle call state changes
   */
  static handleCallStateChange(callData) {
    console.log('📞 Call state changed:', callData);
    
    if (this.activeCall) {
      this.activeCall.state = callData.state;
      this.notifyMacOfCallStateChange(this.activeCall);
      
      if (this.onCallCallback) {
        this.onCallCallback({
          type: 'call_state_changed',
          call: this.activeCall,
          state: callData.state,
        });
      }
    }
  }

  /**
   * Handle call ended
   */
  static handleCallEnded(callData) {
    console.log('📞 Call ended:', callData);
    
    if (this.activeCall) {
      this.activeCall.state = 'ended';
      this.activeCall.endTime = Date.now();
      this.activeCall.duration = Math.floor((this.activeCall.endTime - this.activeCall.timestamp) / 1000);
      
      this.notifyMacOfCallEnd(this.activeCall);
      
      if (this.onCallCallback) {
        this.onCallCallback({
          type: 'call_ended',
          call: this.activeCall,
        });
      }
      
      this.activeCall = null;
    }
  }

  /**
   * Notify Mac of call events
   */
  static notifyMacOfCall(call) {
    WebSocketService.sendMessage({
      type: 'call_detected',
      call: {
        id: call.id,
        phoneNumber: call.phoneNumber,
        contactName: call.contactName,
        callType: call.type,
        state: call.state,
        timestamp: call.timestamp,
        title: call.type === 'incoming' ? 'Incoming Call' : 'Outgoing Call',
        body: `${call.type === 'incoming' ? 'Call from' : 'Calling'} ${call.contactName || call.phoneNumber}`,
      },
    });
  }

  /**
   * Notify Mac of call state changes
   */
  static notifyMacOfCallStateChange(call) {
    WebSocketService.sendMessage({
      type: 'call_state_changed',
      call: {
        id: call.id,
        state: call.state,
        timestamp: Date.now(),
      },
    });
  }

  /**
   * Notify Mac when call ends
   */
  static notifyMacOfCallEnd(call) {
    WebSocketService.sendMessage({
      type: 'call_ended',
      call: {
        id: call.id,
        duration: call.duration,
        timestamp: Date.now(),
      },
    });
  }

  /**
   * Handle call actions from Mac (show instructions to user)
   */
  static async handleMacCallAction(action) {
    console.log('📞 Handling Mac call action:', action);
    
    if (!this.activeCall) {
      console.warn('📞 No active call to handle action for');
      return { success: false, error: 'No active call' };
    }

    try {
      switch (action.action) {
        case 'answer':
          return await this.answerCall();
        case 'decline':
          return await this.declineCall();
        case 'hangup':
          return await this.hangupCall();
        default:
          console.warn('📞 Unknown call action:', action.action);
          return { success: false, error: 'Unknown action' };
      }
    } catch (error) {
      console.error('📞 Call action error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Answer incoming call (instruction only - user handles on device)
   */
  static async answerCall() {
    console.log('📞 Call answer requested from Mac - showing instruction');
    
    // Show instruction to user
    Alert.alert(
      'Answer Call',
      'Please answer the call on your Android device. The call will be detected and shown on Mac.',
      [{ text: 'OK' }]
    );
    
    return { success: true, manual: true };
  }

  /**
   * Decline incoming call (instruction only - user handles on device)
   */
  static async declineCall() {
    console.log('📞 Call decline requested from Mac - showing instruction');
    
    // Show instruction to user
    Alert.alert(
      'Decline Call',
      'Please decline the call on your Android device.',
      [{ text: 'OK' }]
    );
    
    return { success: true, manual: true };
  }

  /**
   * Hang up active call (instruction only - user handles on device)
   */
  static async hangupCall() {
    console.log('📞 Call hangup requested from Mac - showing instruction');
    
    // Show instruction to user
    Alert.alert(
      'End Call',
      'Please end the call on your Android device.',
      [{ text: 'OK' }]
    );
    
    return { success: true, manual: true };
  }

  /**
   * Get contact name from phone number
   */
  static getContactName(phoneNumber) {
    // This would integrate with contacts if permission is granted
    // For now, return formatted number
    return this.formatPhoneNumber(phoneNumber);
  }

  /**
   * Format phone number for display
   */
  static formatPhoneNumber(phoneNumber) {
    if (!phoneNumber) return 'Unknown';
    
    // Basic formatting for US numbers
    const cleaned = phoneNumber.replace(/\D/g, '');
    if (cleaned.length === 10) {
      return `(${cleaned.slice(0,3)}) ${cleaned.slice(3,6)}-${cleaned.slice(6)}`;
    } else if (cleaned.length === 11 && cleaned[0] === '1') {
      return `+1 (${cleaned.slice(1,4)}) ${cleaned.slice(4,7)}-${cleaned.slice(7)}`;
    }
    
    return phoneNumber;
  }

  /**
   * Add call to history
   */
  static addToCallHistory(call) {
    this.callHistory.unshift(call);
    // Keep only last 100 calls
    if (this.callHistory.length > 100) {
      this.callHistory = this.callHistory.slice(0, 100);
    }
  }

  /**
   * Get call history
   */
  static getCallHistory() {
    return this.callHistory;
  }

  /**
   * Get active call
   */
  static getActiveCall() {
    return this.activeCall;
  }

  /**
   * Check if Mac audio is enabled
   */
  static isMacAudioEnabled() {
    return false; // Audio routing disabled for simple call detection
  }

  /**
   * Show permissions alert
   */
  static showPermissionsAlert() {
    Alert.alert(
      'Phone Permissions Required',
      'This app needs phone permissions to detect and manage calls. Please enable them in Settings.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Settings', onPress: () => {
          // Open app settings
          if (Platform.OS === 'android') {
            require('react-native').Linking.openSettings();
          }
        }}
      ]
    );
  }

  /**
   * Cleanup resources
   */
  static cleanup() {
    console.log('📞 Cleaning up Enhanced Call Service');
    
    this.isMonitoring = false;
    this.activeCall = null;
    this.isInitialized = false;
    
    // Remove event listeners
    DeviceEventEmitter.removeAllListeners('incomingCall');
    DeviceEventEmitter.removeAllListeners('outgoingCall');
    DeviceEventEmitter.removeAllListeners('callStateChanged');
    DeviceEventEmitter.removeAllListeners('callEnded');
  }
}

export default EnhancedCallService;
