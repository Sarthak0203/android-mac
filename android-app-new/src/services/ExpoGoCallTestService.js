// ExpoGoCallTestService.js - Test service for call detection in Expo Go
import WebSocketService from './WebSocketService';

class ExpoGoCallTestService {
  constructor() {
    this.isListening = false;
    this.testCallInProgress = false;
  }

  async startListening() {
    if (this.isListening) {
      console.log('⚠️ ExpoGoCallTestService is already listening');
      return;
    }

    console.log('🧪 Starting ExpoGoCallTestService (Test Mode)...');
    this.isListening = true;

    // Notify Mac that we're ready for testing
    this.notifyMacAboutTestMode();
    
    console.log('✅ ExpoGoCallTestService started successfully (Test Mode)');
  }

  stopListening() {
    if (!this.isListening) {
      console.log('⚠️ ExpoGoCallTestService was not listening');
      return;
    }

    console.log('🧪 Stopping ExpoGoCallTestService...');
    this.isListening = false;
    console.log('✅ ExpoGoCallTestService stopped');
  }

  async notifyMacAboutTestMode() {
    try {
      const testModeMessage = {
        type: 'test_mode_enabled',
        message: 'Android app is running in Expo Go test mode',
        timestamp: Date.now(),
        deviceInfo: {
          platform: 'expo-go',
          testMode: true
        }
      };

      await WebSocketService.sendMessage(testModeMessage);
      console.log('📤 Notified Mac about test mode');
    } catch (error) {
      console.error('❌ Failed to notify Mac about test mode:', error);
    }
  }

  // Simulate a test call (this would be triggered by the Mac app)
  async simulateIncomingCall(phoneNumber = '+1 (555) 123-4567', contactName = 'Test Contact') {
    console.log('🧪 Simulating incoming call...');
    
    const callData = {
      type: 'call',
      callType: 'incoming',
      phoneNumber: phoneNumber,
      contactName: contactName,
      timestamp: Date.now(),
      callId: 'test_incoming_' + Date.now(),
      title: 'Incoming Call',
      text: `${contactName} is calling...`,
      app: 'Phone',
      source: 'expo_test'
    };

    await this.notifyMacAboutCall(callData);
    this.testCallInProgress = true;
    
    // Simulate call ringing for 30 seconds, then end
    setTimeout(() => {
      if (this.testCallInProgress) {
        this.simulateCallEnded(callData.callId);
      }
    }, 30000);
  }

  async simulateOutgoingCall(phoneNumber = '+1 (555) 987-6543', contactName = 'Outgoing Test') {
    console.log('🧪 Simulating outgoing call...');
    
    const callData = {
      type: 'call',
      callType: 'outgoing',
      phoneNumber: phoneNumber,
      contactName: contactName,
      timestamp: Date.now(),
      callId: 'test_outgoing_' + Date.now(),
      title: 'Outgoing Call',
      text: `Calling ${contactName}...`,
      app: 'Phone',
      source: 'expo_test'
    };

    await this.notifyMacAboutCall(callData);
    this.testCallInProgress = true;
  }

  async simulateCallAnswered(callId = 'test_answered') {
    console.log('🧪 Simulating call answered...');
    
    const callStateData = {
      type: 'call_state_changed',
      callId: callId,
      state: 'answered',
      timestamp: Date.now(),
      source: 'expo_test'
    };

    await this.notifyMacAboutCallStateChange(callStateData);
  }

  async simulateCallEnded(callId = 'test_ended') {
    console.log('🧪 Simulating call ended...');
    
    const callEndData = {
      type: 'call_ended',
      callId: callId,
      timestamp: Date.now(),
      source: 'expo_test'
    };

    await this.notifyMacAboutCallEnd(callEndData);
    this.testCallInProgress = false;
  }

  async notifyMacAboutCall(callData) {
    try {
      console.log('📞 Sending test call to Mac:', callData);
      await WebSocketService.sendMessage(callData);
      console.log('✅ Successfully sent test call to Mac');
    } catch (error) {
      console.error('❌ Failed to send test call to Mac:', error);
    }
  }

  async notifyMacAboutCallStateChange(callStateData) {
    try {
      console.log('📞 Sending test call state change to Mac:', callStateData);
      await WebSocketService.sendMessage(callStateData);
      console.log('✅ Successfully sent call state change to Mac');
    } catch (error) {
      console.error('❌ Failed to send call state change to Mac:', error);
    }
  }

  async notifyMacAboutCallEnd(callEndData) {
    try {
      console.log('📞 Sending test call end to Mac:', callEndData);
      await WebSocketService.sendMessage(callEndData);
      console.log('✅ Successfully sent call end to Mac');
    } catch (error) {
      console.error('❌ Failed to send call end to Mac:', error);
    }
  }

  // Manual test functions that can be called from UI
  triggerTestIncomingCall() {
    console.log('🧪 Manual trigger: Test Incoming Call');
    this.simulateIncomingCall();
  }

  triggerTestOutgoingCall() {
    console.log('🧪 Manual trigger: Test Outgoing Call');
    this.simulateOutgoingCall();
  }

  triggerTestCallAnswered() {
    console.log('🧪 Manual trigger: Test Call Answered');
    this.simulateCallAnswered();
  }

  triggerTestCallEnded() {
    console.log('🧪 Manual trigger: Test Call Ended');
    this.simulateCallEnded();
  }

  getServiceInfo() {
    return {
      serviceName: 'ExpoGoCallTestService',
      isListening: this.isListening,
      testCallInProgress: this.testCallInProgress,
      mode: 'test',
      platform: 'expo-go',
      capabilities: [
        'Test call simulation',
        'Call state simulation',
        'Mac notification testing'
      ]
    };
  }
}

export default new ExpoGoCallTestService();
