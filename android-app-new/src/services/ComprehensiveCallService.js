import React from 'react';
import { Platform, PermissionsAndroid, Alert } from 'react-native';
import * as Contacts from 'expo-contacts';
import AsyncStorage from '@react-native-async-storage/async-storage';
import nativeBridge from './NativeBridge';

class ComprehensiveCallService {
    constructor() {
        this.isInitialized = false;
        this.isMonitoring = false;
        this.callEventHandler = null;
        this.macActionHandler = null;
        this.activeCall = null;
        this.callHistory = [];
        this.contacts = [];
        this.listeners = [];
        
        // Native bridge capabilities
        this.nativeCapabilities = {
            telecomManager: false,
            callDetector: false,
            phoneStateManager: false,
            contactManager: false
        };
    }

    async initialize(callEventHandler, macActionHandler) {
        try {
            console.log('🔧 Initializing ComprehensiveCallService...');
            
            this.callEventHandler = callEventHandler;
            this.macActionHandler = macActionHandler;

            // Initialize native bridge
            const nativeResult = await nativeBridge.initialize();
            if (nativeResult.success) {
                this.nativeCapabilities = nativeBridge.getCapabilities();
                console.log('📱 Native capabilities:', this.nativeCapabilities);
            } else {
                console.warn('⚠️ Native bridge initialization failed:', nativeResult.error);
            }

            // Setup native event listeners
            this.setupNativeEventListeners();

            // Request permissions
            await this.requestPermissions();

            // Load contacts if available
            if (this.nativeCapabilities.contactManager) {
                await this.loadContactsFromNative();
            } else {
                await this.loadContacts();
            }

            // Load call history
            await this.loadCallHistory();

            this.isInitialized = true;
            this.isMonitoring = true;

            console.log('✅ ComprehensiveCallService initialized successfully');
            console.log('📊 Service capabilities:', this.getStatus());
            
            return true;

        } catch (error) {
            console.error('❌ ComprehensiveCallService initialization failed:', error);
            this.isInitialized = false;
            this.isMonitoring = false;
            return false;
        }
    }

    setupNativeEventListeners() {
        if (!nativeBridge) return;

        // Listen to native call events
        this.listeners.push(
            nativeBridge.on('incoming_call', (event) => {
                console.log('📞 Native incoming call:', event);
                this.handleIncomingCall(event);
            })
        );

        this.listeners.push(
            nativeBridge.on('outgoing_call', (event) => {
                console.log('📞 Native outgoing call:', event);
                this.handleOutgoingCall(event);
            })
        );

        this.listeners.push(
            nativeBridge.on('call_active', (event) => {
                console.log('📞 Native call active:', event);
                this.handleCallActive(event);
            })
        );

        this.listeners.push(
            nativeBridge.on('call_ended', (event) => {
                console.log('📞 Native call ended:', event);
                this.handleCallEnded(event);
            })
        );

        this.listeners.push(
            nativeBridge.on('telecom_event', (event) => {
                console.log('🔗 Native telecom event:', event);
                this.handleTelecomEvent(event);
            })
        );

        this.listeners.push(
            nativeBridge.on('call_state_changed', (event) => {
                console.log('📱 Native call state changed:', event);
                this.handleCallStateChanged(event);
            })
        );
    }

    async requestPermissions() {
        try {
            if (Platform.OS === 'android') {
                const permissions = [
                    PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE,
                    PermissionsAndroid.PERMISSIONS.CALL_PHONE,
                    PermissionsAndroid.PERMISSIONS.READ_CALL_LOG,
                    PermissionsAndroid.PERMISSIONS.WRITE_CALL_LOG,
                    PermissionsAndroid.PERMISSIONS.PROCESS_OUTGOING_CALLS,
                    PermissionsAndroid.PERMISSIONS.READ_CONTACTS,
                    PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
                    PermissionsAndroid.PERMISSIONS.MODIFY_AUDIO_SETTINGS,
                ];

                // Request Android 8.0+ permissions if available
                if (Platform.Version >= 26) {
                    permissions.push(PermissionsAndroid.PERMISSIONS.ANSWER_PHONE_CALLS);
                }

                if (Platform.Version >= 29) {
                    permissions.push(PermissionsAndroid.PERMISSIONS.MANAGE_OWN_CALLS);
                }

                const granted = await PermissionsAndroid.requestMultiple(permissions);
                
                console.log('📋 Permission results:', granted);
                
                // Check critical permissions
                const hasPhonePermission = granted[PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE] === 'granted';
                const hasCallPermission = granted[PermissionsAndroid.PERMISSIONS.CALL_PHONE] === 'granted';
                
                if (!hasPhonePermission || !hasCallPermission) {
                    console.warn('⚠️ Critical permissions not granted');
                    Alert.alert(
                        'Permissions Required',
                        'Phone and call permissions are required for call management features.',
                        [{ text: 'OK' }]
                    );
                }
            }

            // Request contacts permission via Expo
            const { status } = await Contacts.requestPermissionsAsync();
            if (status !== 'granted') {
                console.warn('⚠️ Contacts permission not granted');
            }

        } catch (error) {
            console.error('❌ Permission request failed:', error);
        }
    }

    async loadContactsFromNative() {
        try {
            console.log('📇 Loading contacts from native module...');
            const contacts = await nativeBridge.getAllContacts();
            this.contacts = contacts || [];
            console.log(`📇 Loaded ${this.contacts.length} contacts from native`);
        } catch (error) {
            console.error('❌ Failed to load contacts from native:', error);
            // Fallback to Expo contacts
            await this.loadContacts();
        }
    }

    async loadContacts() {
        try {
            console.log('📇 Loading contacts via Expo...');
            const { data } = await Contacts.getContactsAsync({
                fields: [Contacts.Fields.Name, Contacts.Fields.PhoneNumbers, Contacts.Fields.Image],
            });
            
            this.contacts = data || [];
            console.log(`📇 Loaded ${this.contacts.length} contacts via Expo`);
        } catch (error) {
            console.error('❌ Failed to load contacts:', error);
            this.contacts = [];
        }
    }

    async loadCallHistory() {
        try {
            const stored = await AsyncStorage.getItem('call_history');
            this.callHistory = stored ? JSON.parse(stored) : [];
            console.log(`📋 Loaded ${this.callHistory.length} call history entries`);
        } catch (error) {
            console.error('❌ Failed to load call history:', error);
            this.callHistory = [];
        }
    }

    async saveCallHistory() {
        try {
            await AsyncStorage.setItem('call_history', JSON.stringify(this.callHistory));
        } catch (error) {
            console.error('❌ Failed to save call history:', error);
        }
    }

    // CALL EVENT HANDLERS
    handleIncomingCall(event) {
        const callData = {
            id: `call_${Date.now()}`,
            type: 'incoming',
            phoneNumber: event.phoneNumber || event.incomingNumber || 'Unknown',
            timestamp: event.timestamp || Date.now(),
            state: 'RINGING',
            source: 'native',
            contact: this.findContactByPhoneNumber(event.phoneNumber || event.incomingNumber)
        };

        this.activeCall = callData;
        this.addToCallHistory(callData);

        // Send to React Native handler
        if (this.callEventHandler) {
            this.callEventHandler({
                type: 'notification',
                title: 'Incoming Call',
                body: callData.contact?.name || this.formatPhoneNumber(callData.phoneNumber),
                timestamp: callData.timestamp,
                callType: 'incoming',
                phoneNumber: callData.phoneNumber,
                contactName: callData.contact?.name,
                callId: callData.id,
                canAnswer: true,
                canDecline: true,
                canEnd: false
            });
        }
    }

    handleOutgoingCall(event) {
        const callData = {
            id: `call_${Date.now()}`,
            type: 'outgoing',
            phoneNumber: event.phoneNumber || 'Unknown',
            timestamp: event.timestamp || Date.now(),
            state: 'DIALING',
            source: 'native',
            contact: this.findContactByPhoneNumber(event.phoneNumber)
        };

        this.activeCall = callData;
        this.addToCallHistory(callData);

        // Send to React Native handler
        if (this.callEventHandler) {
            this.callEventHandler({
                type: 'notification',
                title: 'Outgoing Call',
                body: callData.contact?.name || this.formatPhoneNumber(callData.phoneNumber),
                timestamp: callData.timestamp,
                callType: 'outgoing',
                phoneNumber: callData.phoneNumber,
                contactName: callData.contact?.name,
                callId: callData.id,
                canAnswer: false,
                canDecline: false,
                canEnd: true
            });
        }
    }

    handleCallActive(event) {
        if (this.activeCall) {
            this.activeCall.state = 'ACTIVE';
            this.activeCall.connectedAt = event.timestamp || Date.now();
        }

        // Send to React Native handler
        if (this.callEventHandler) {
            this.callEventHandler({
                type: 'call_state_changed',
                state: 'ACTIVE',
                timestamp: event.timestamp || Date.now()
            });
        }
    }

    handleCallEnded(event) {
        if (this.activeCall) {
            this.activeCall.state = 'ENDED';
            this.activeCall.endedAt = event.timestamp || Date.now();
            
            if (this.activeCall.connectedAt) {
                this.activeCall.duration = this.activeCall.endedAt - this.activeCall.connectedAt;
            }
            
            this.updateCallHistory(this.activeCall);
            this.activeCall = null;
        }

        // Send to React Native handler
        if (this.callEventHandler) {
            this.callEventHandler({
                type: 'call_state_changed',
                state: 'ENDED',
                timestamp: event.timestamp || Date.now()
            });
        }
    }

    handleTelecomEvent(event) {
        console.log('🔗 Handling telecom event:', event);
        
        if (this.activeCall) {
            switch (event.event) {
                case 'call_answered':
                    this.activeCall.state = 'ACTIVE';
                    this.activeCall.connectedAt = event.timestamp;
                    break;
                case 'call_held':
                    this.activeCall.state = 'HOLDING';
                    this.activeCall.isOnHold = true;
                    break;
                case 'call_resumed':
                    this.activeCall.state = 'ACTIVE';
                    this.activeCall.isOnHold = false;
                    break;
                case 'audio_state_changed':
                    this.activeCall.isMuted = event.muted;
                    this.activeCall.audioRoute = event.routeName;
                    break;
            }
        }

        // Send to React Native handler
        if (this.callEventHandler) {
            this.callEventHandler({
                type: event.event,
                ...event
            });
        }
    }

    handleCallStateChanged(event) {
        console.log('📱 Handling call state change:', event);
        
        // Update active call state
        if (this.activeCall) {
            this.activeCall.state = event.state;
            this.activeCall.lastUpdate = event.timestamp;
        }

        // Send to React Native handler
        if (this.callEventHandler) {
            this.callEventHandler({
                type: 'call_state_changed',
                state: event.state,
                timestamp: event.timestamp,
                source: event.source
            });
        }
    }

    // CALL CONTROL METHODS
    async makeCall(phoneNumber, videoCall = false) {
        try {
            console.log('📞 Making call:', phoneNumber, 'video:', videoCall);
            
            if (!this.nativeCapabilities.telecomManager) {
                console.warn('📞 TelecomManager not available - using fallback dialer');
                // For Expo Go, show a helpful message and open dialer
                const { Alert, Linking } = require('react-native');
                
                Alert.alert(
                    'Call Feature Limited',
                    'Full call control requires a development build. Opening phone dialer instead...',
                    [
                        { text: 'Cancel', style: 'cancel' },
                        { 
                            text: 'Open Dialer', 
                            onPress: async () => {
                                try {
                                    await Linking.openURL(`tel:${phoneNumber}`);
                                } catch (error) {
                                    console.error('Failed to open dialer:', error);
                                }
                            }
                        }
                    ]
                );
                return { success: false, error: 'TelecomManager not available - cannot make calls' };
            }

            const result = await nativeBridge.makeCall(phoneNumber, { videoCall });
            
            if (result.success) {
                // Create call record
                const callData = {
                    id: result.callId || `call_${Date.now()}`,
                    type: 'outgoing',
                    phoneNumber,
                    timestamp: Date.now(),
                    state: 'DIALING',
                    videoCall,
                    source: 'manual',
                    contact: this.findContactByPhoneNumber(phoneNumber)
                };
                
                this.activeCall = callData;
                this.addToCallHistory(callData);
            }

            return result;

        } catch (error) {
            console.error('❌ Make call failed:', error);
            return { success: false, error: error.message };
        }
    }

    async answerCall() {
        try {
            console.log('✅ Answering call');
            
            if (!this.activeCall) {
                throw new Error('No active call to answer');
            }

            if (!this.nativeCapabilities.telecomManager) {
                throw new Error('TelecomManager not available - cannot answer calls');
            }

            const result = await nativeBridge.answerCall(this.activeCall.id);
            
            if (result.success && this.activeCall) {
                this.activeCall.state = 'ACTIVE';
                this.activeCall.answeredAt = Date.now();
            }

            return result;

        } catch (error) {
            console.error('❌ Answer call failed:', error);
            return { success: false, error: error.message };
        }
    }

    async declineCall() {
        try {
            console.log('❌ Declining call');
            
            if (!this.activeCall) {
                throw new Error('No active call to decline');
            }

            if (!this.nativeCapabilities.telecomManager) {
                throw new Error('TelecomManager not available - cannot decline calls');
            }

            const result = await nativeBridge.rejectCall(this.activeCall.id);
            
            if (result.success && this.activeCall) {
                this.activeCall.state = 'DECLINED';
                this.activeCall.endedAt = Date.now();
                this.updateCallHistory(this.activeCall);
                this.activeCall = null;
            }

            return result;

        } catch (error) {
            console.error('❌ Decline call failed:', error);
            return { success: false, error: error.message };
        }
    }

    async endCall() {
        try {
            console.log('🔚 Ending call');
            
            if (!this.activeCall) {
                throw new Error('No active call to end');
            }

            if (!this.nativeCapabilities.telecomManager) {
                throw new Error('TelecomManager not available - cannot end calls');
            }

            const result = await nativeBridge.endCall(this.activeCall.id);
            
            if (result.success && this.activeCall) {
                this.activeCall.state = 'ENDED';
                this.activeCall.endedAt = Date.now();
                
                if (this.activeCall.answeredAt || this.activeCall.connectedAt) {
                    const startTime = this.activeCall.answeredAt || this.activeCall.connectedAt;
                    this.activeCall.duration = this.activeCall.endedAt - startTime;
                }
                
                this.updateCallHistory(this.activeCall);
                this.activeCall = null;
            }

            return result;

        } catch (error) {
            console.error('❌ End call failed:', error);
            return { success: false, error: error.message };
        }
    }

    async holdCall() {
        try {
            console.log('⏸️ Holding call');
            
            if (!this.activeCall) {
                throw new Error('No active call to hold');
            }

            if (!this.nativeCapabilities.telecomManager) {
                throw new Error('TelecomManager not available - cannot hold calls');
            }

            const result = await nativeBridge.holdCall(this.activeCall.id);
            
            if (result.success && this.activeCall) {
                this.activeCall.state = 'HOLDING';
                this.activeCall.isOnHold = true;
            }

            return result;

        } catch (error) {
            console.error('❌ Hold call failed:', error);
            return { success: false, error: error.message };
        }
    }

    async resumeCall() {
        try {
            console.log('▶️ Resuming call');
            
            if (!this.activeCall) {
                throw new Error('No active call to resume');
            }

            if (!this.nativeCapabilities.telecomManager) {
                throw new Error('TelecomManager not available - cannot resume calls');
            }

            const result = await nativeBridge.resumeCall(this.activeCall.id);
            
            if (result.success && this.activeCall) {
                this.activeCall.state = 'ACTIVE';
                this.activeCall.isOnHold = false;
            }

            return result;

        } catch (error) {
            console.error('❌ Resume call failed:', error);
            return { success: false, error: error.message };
        }
    }

    async muteCall(muted = true) {
        try {
            console.log('🔇 Setting mute:', muted);
            
            if (!this.activeCall) {
                throw new Error('No active call to mute');
            }

            if (!this.nativeCapabilities.telecomManager) {
                throw new Error('TelecomManager not available - cannot mute calls');
            }

            const result = await nativeBridge.muteCall(muted);
            
            if (result.success && this.activeCall) {
                this.activeCall.isMuted = result.isMuted !== undefined ? result.isMuted : muted;
            }

            return result;

        } catch (error) {
            console.error('❌ Mute call failed:', error);
            return { success: false, error: error.message };
        }
    }

    async sendDTMF(digit) {
        try {
            console.log('🔢 Sending DTMF:', digit);
            
            if (!this.activeCall) {
                throw new Error('No active call for DTMF');
            }

            if (!this.nativeCapabilities.telecomManager) {
                throw new Error('TelecomManager not available - cannot send DTMF');
            }

            const result = await nativeBridge.sendDTMF(digit, this.activeCall.id);
            return result;

        } catch (error) {
            console.error('❌ Send DTMF failed:', error);
            return { success: false, error: error.message };
        }
    }

    async setCallAudioRoute(route) {
        try {
            console.log('🔊 Setting audio route:', route);
            
            if (!this.activeCall) {
                throw new Error('No active call for audio route change');
            }

            if (!this.nativeCapabilities.telecomManager) {
                throw new Error('TelecomManager not available - cannot change audio route');
            }

            const result = await nativeBridge.setAudioRoute(route);
            
            if (result.success && this.activeCall) {
                this.activeCall.audioRoute = route;
            }

            return result;

        } catch (error) {
            console.error('❌ Set audio route failed:', error);
            return { success: false, error: error.message };
        }
    }

    // MAC ACTION HANDLER
    async handleCallActionFromMac(action) {
        try {
            console.log('🖥️ Handling Mac call action:', action);
            
            switch (action.action) {
                case 'answer_call':
                    return await this.answerCall();
                case 'decline_call':
                    return await this.declineCall();
                case 'end_call':
                    return await this.endCall();
                case 'hold_call':
                    return await this.holdCall();
                case 'resume_call':
                    return await this.resumeCall();
                case 'mute_call':
                    return await this.muteCall(action.muted !== false);
                case 'unmute_call':
                    return await this.muteCall(false);
                case 'send_dtmf':
                    return await this.sendDTMF(action.digit);
                case 'set_audio_route':
                    return await this.setCallAudioRoute(action.route);
                default:
                    throw new Error(`Unknown action: ${action.action}`);
            }

        } catch (error) {
            console.error('❌ Mac action failed:', error);
            return { success: false, error: error.message };
        }
    }

    // UTILITY METHODS
    findContactByPhoneNumber(phoneNumber) {
        if (!phoneNumber || !this.contacts.length) return null;
        
        const normalizedNumber = this.normalizePhoneNumber(phoneNumber);
        
        return this.contacts.find(contact => {
            if (contact.phoneNumbers) {
                return contact.phoneNumbers.some(phone => {
                    const normalizedContactNumber = this.normalizePhoneNumber(phone.number || phone.digits);
                    return normalizedContactNumber.includes(normalizedNumber.slice(-7)) ||
                           normalizedNumber.includes(normalizedContactNumber.slice(-7));
                });
            }
            return false;
        });
    }

    normalizePhoneNumber(phoneNumber) {
        if (!phoneNumber) return '';
        return phoneNumber.replace(/[^\d]/g, '');
    }

    formatPhoneNumber(phoneNumber) {
        if (!phoneNumber) return 'Unknown';
        
        const normalized = this.normalizePhoneNumber(phoneNumber);
        
        if (normalized.length === 10) {
            return `(${normalized.slice(0, 3)}) ${normalized.slice(3, 6)}-${normalized.slice(6)}`;
        } else if (normalized.length === 11 && normalized.startsWith('1')) {
            return `+1 (${normalized.slice(1, 4)}) ${normalized.slice(4, 7)}-${normalized.slice(7)}`;
        }
        
        return phoneNumber;
    }

    addToCallHistory(callData) {
        this.callHistory.unshift(callData);
        this.callHistory = this.callHistory.slice(0, 100); // Keep last 100 calls
        this.saveCallHistory();
    }

    updateCallHistory(callData) {
        const index = this.callHistory.findIndex(call => call.id === callData.id);
        if (index !== -1) {
            this.callHistory[index] = callData;
            this.saveCallHistory();
        }
    }

    // STATE QUERY METHODS
    getActiveCall() {
        return this.activeCall;
    }

    getCallHistory(limit = 50) {
        return this.callHistory.slice(0, limit);
    }

    getCallStats() {
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const thisWeek = new Date(today.getTime() - (7 * 24 * 60 * 60 * 1000));
        const thisMonth = new Date(today.getTime() - (30 * 24 * 60 * 60 * 1000));

        const stats = {
            today: { incoming: 0, outgoing: 0, missed: 0 },
            week: { incoming: 0, outgoing: 0, missed: 0 },
            month: { incoming: 0, outgoing: 0, missed: 0 },
            total: { incoming: 0, outgoing: 0, missed: 0 }
        };

        this.callHistory.forEach(call => {
            const callDate = new Date(call.timestamp);
            const type = call.type === 'incoming' && call.state === 'DECLINED' ? 'missed' : call.type;
            
            stats.total[type]++;
            
            if (callDate >= today) {
                stats.today[type]++;
            }
            if (callDate >= thisWeek) {
                stats.week[type]++;
            }
            if (callDate >= thisMonth) {
                stats.month[type]++;
            }
        });

        return stats;
    }

    isCallActive() {
        return !!this.activeCall && ['RINGING', 'DIALING', 'ACTIVE', 'HOLDING'].includes(this.activeCall.state);
    }

    canAnswer() {
        return !!this.activeCall && 
               this.activeCall.type === 'incoming' && 
               this.activeCall.state === 'RINGING';
    }

    canDecline() {
        return !!this.activeCall && 
               this.activeCall.type === 'incoming' && 
               this.activeCall.state === 'RINGING';
    }

    canEnd() {
        return !!this.activeCall && 
               ['RINGING', 'DIALING', 'ACTIVE', 'HOLDING'].includes(this.activeCall.state);
    }

    canHold() {
        return !!this.activeCall && 
               this.activeCall.state === 'ACTIVE' && 
               !this.activeCall.isOnHold;
    }

    canResume() {
        return !!this.activeCall && 
               this.activeCall.state === 'HOLDING' && 
               this.activeCall.isOnHold;
    }

    getStatus() {
        return {
            isInitialized: this.isInitialized,
            isMonitoring: this.isMonitoring,
            hasActiveCall: !!this.activeCall,
            activeCallState: this.activeCall?.state,
            contactsLoaded: this.contacts.length,
            callHistoryCount: this.callHistory.length,
            nativeSupport: this.nativeCapabilities,
            capabilities: {
                canMakeCalls: this.nativeCapabilities.telecomManager,
                canAnswerCalls: this.nativeCapabilities.telecomManager,
                canDetectCalls: this.nativeCapabilities.callDetector || this.nativeCapabilities.phoneStateManager,
                canHoldCalls: this.nativeCapabilities.telecomManager,
                canAccessContacts: this.nativeCapabilities.contactManager || this.contacts.length > 0
            }
        };
    }

    // TEST METHODS
    async sendTestCall(type = 'incoming') {
        const testNumbers = ['+1 (555) 123-4567', '+1 (555) 987-6543', '+1 (555) 246-8135'];
        const testNames = ['John Doe', 'Jane Smith', 'Bob Johnson'];
        
        const randomIndex = Math.floor(Math.random() * testNumbers.length);
        const phoneNumber = testNumbers[randomIndex];
        const contactName = testNames[randomIndex];

        const testCall = {
            id: `test_call_${Date.now()}`,
            type,
            phoneNumber,
            timestamp: Date.now(),
            state: type === 'incoming' ? 'RINGING' : 'DIALING',
            source: 'test',
            contact: { name: contactName, phoneNumbers: [{ number: phoneNumber }] }
        };

        if (type === 'incoming') {
            this.handleIncomingCall(testCall);
        } else {
            this.handleOutgoingCall(testCall);
        }

        return testCall;
    }

    // CLEANUP
    async cleanup() {
        try {
            console.log('🧹 Cleaning up ComprehensiveCallService...');
            
            // Remove all listeners
            this.listeners.forEach(removeListener => removeListener());
            this.listeners = [];
            
            // Cleanup native bridge
            await nativeBridge.cleanup();
            
            // Save final call history
            await this.saveCallHistory();
            
            this.isInitialized = false;
            this.isMonitoring = false;
            this.activeCall = null;
            
            console.log('🧹 ComprehensiveCallService cleanup completed');
            
        } catch (error) {
            console.error('❌ ComprehensiveCallService cleanup failed:', error);
        }
    }
}

// Create singleton instance
const comprehensiveCallService = new ComprehensiveCallService();

export default comprehensiveCallService;
