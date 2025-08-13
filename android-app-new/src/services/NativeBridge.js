// NativeBridge.js - Bridge between React Native and Native Android Modules
import { NativeModules, NativeEventEmitter, DeviceEventEmitter } from 'react-native';

const { TelecomManager, CallDetector, PhoneStateManager, ContactManager } = NativeModules;

class NativeBridge {
    constructor() {
        this.isInitialized = false;
        this.listeners = new Map();
        
        // Create event emitters for native modules
        this.telecomEmitter = TelecomManager ? new NativeEventEmitter(TelecomManager) : null;
        this.callDetectorEmitter = CallDetector ? new NativeEventEmitter(CallDetector) : null;
        this.phoneStateEmitter = PhoneStateManager ? new NativeEventEmitter(PhoneStateManager) : null;
    }

    async initialize() {
        try {
            console.log('🔧 Initializing Native Bridge...');
            
            // Initialize all native modules
            const results = await Promise.allSettled([
                this.initializeCallDetector(),
                this.initializePhoneStateManager(),
                this.initializeContactManager()
            ]);

            // Log initialization results
            results.forEach((result, index) => {
                const modules = ['CallDetector', 'PhoneStateManager', 'ContactManager'];
                if (result.status === 'fulfilled') {
                    console.log(`✅ ${modules[index]} initialized successfully`);
                } else {
                    console.error(`❌ ${modules[index]} initialization failed:`, result.reason);
                }
            });

            this.setupEventListeners();
            this.isInitialized = true;
            
            console.log('🚀 Native Bridge initialized successfully');
            return { success: true, message: 'Native bridge initialized' };
            
        } catch (error) {
            console.error('❌ Native Bridge initialization failed:', error);
            return { success: false, error: error.message };
        }
    }

    async initializeCallDetector() {
        if (!CallDetector) {
            throw new Error('CallDetector module not available');
        }
        return await CallDetector.initialize();
    }

    async initializePhoneStateManager() {
        if (!PhoneStateManager) {
            throw new Error('PhoneStateManager module not available');
        }
        return await PhoneStateManager.startMonitoring();
    }

    async initializeContactManager() {
        if (!ContactManager) {
            throw new Error('ContactManager module not available');
        }
        // ContactManager doesn't need initialization, just verify it's available
        return { success: true, message: 'ContactManager available' };
    }

    setupEventListeners() {
        // Set up event listeners for all native modules
        this.setupCallDetectorEvents();
        this.setupPhoneStateEvents();
        this.setupTelecomEvents();
    }

    setupCallDetectorEvents() {
        if (!CallDetector) return;

        // Using DeviceEventEmitter for Android native events
        DeviceEventEmitter.addListener('CallStateChanged', (event) => {
            console.log('📞 CallDetector - Call State Changed:', event);
            this.emit('call_state_changed', event);
        });

        DeviceEventEmitter.addListener('IncomingCall', (event) => {
            console.log('📞 CallDetector - Incoming Call:', event);
            this.emit('incoming_call', event);
        });

        DeviceEventEmitter.addListener('CallActive', (event) => {
            console.log('📞 CallDetector - Call Active:', event);
            this.emit('call_active', event);
        });

        DeviceEventEmitter.addListener('CallEnded', (event) => {
            console.log('📞 CallDetector - Call Ended:', event);
            this.emit('call_ended', event);
        });

        DeviceEventEmitter.addListener('OutgoingCall', (event) => {
            console.log('📞 CallDetector - Outgoing Call:', event);
            this.emit('outgoing_call', event);
        });
    }

    setupPhoneStateEvents() {
        if (!PhoneStateManager) return;

        DeviceEventEmitter.addListener('PhoneStateManagerEvent', (event) => {
            console.log('📱 PhoneStateManager - Event:', event);
            this.emit('phone_state_event', event);
        });

        DeviceEventEmitter.addListener('IncomingCallPriority', (event) => {
            console.log('🚨 PhoneStateManager - Incoming Call (Priority):', event);
            this.emit('incoming_call_priority', event);
        });

        DeviceEventEmitter.addListener('CallAnsweredPriority', (event) => {
            console.log('✅ PhoneStateManager - Call Answered (Priority):', event);
            this.emit('call_answered_priority', event);
        });

        DeviceEventEmitter.addListener('CallEndedPriority', (event) => {
            console.log('❌ PhoneStateManager - Call Ended (Priority):', event);
            this.emit('call_ended_priority', event);
        });

        DeviceEventEmitter.addListener('OutgoingCallPriority', (event) => {
            console.log('📞 PhoneStateManager - Outgoing Call (Priority):', event);
            this.emit('outgoing_call_priority', event);
        });
    }

    setupTelecomEvents() {
        if (!TelecomManager) return;

        DeviceEventEmitter.addListener('CallConnectionEvent', (event) => {
            console.log('🔗 TelecomManager - Connection Event:', event);
            this.emit('telecom_event', event);
        });
    }

    // EVENT EMITTER METHODS
    emit(eventName, data) {
        const listeners = this.listeners.get(eventName) || [];
        listeners.forEach(listener => {
            try {
                listener(data);
            } catch (error) {
                console.error(`Error in event listener for ${eventName}:`, error);
            }
        });
    }

    on(eventName, listener) {
        if (!this.listeners.has(eventName)) {
            this.listeners.set(eventName, []);
        }
        this.listeners.get(eventName).push(listener);
        
        return () => this.off(eventName, listener);
    }

    off(eventName, listener) {
        const listeners = this.listeners.get(eventName) || [];
        const index = listeners.indexOf(listener);
        if (index > -1) {
            listeners.splice(index, 1);
        }
    }

    // CALL CONTROL METHODS
    async makeCall(phoneNumber, options = {}) {
        if (!TelecomManager) {
            console.warn('📞 TelecomManager not available - using fallback');
            // Use Linking as fallback for Expo Go
            try {
                const { Linking } = require('react-native');
                const callUrl = `tel:${phoneNumber}`;
                await Linking.openURL(callUrl);
                return { success: true, method: 'fallback' };
            } catch (error) {
                throw new Error('TelecomManager not available - cannot make calls');
            }
        }

        try {
            const callOptions = {
                phoneNumber,
                videoCall: options.videoCall || false,
                ...options
            };

            console.log('📞 Making call via TelecomManager:', callOptions);
            const result = await TelecomManager.placeCall(callOptions);
            console.log('📞 Call result:', result);
            return result;
            
        } catch (error) {
            console.error('❌ Make call failed:', error);
            throw error;
        }
    }

    async answerCall(callId = null) {
        if (!TelecomManager) {
            throw new Error('TelecomManager not available');
        }

        try {
            const options = { callId };
            console.log('✅ Answering call via TelecomManager:', options);
            const result = await TelecomManager.answerCall(options);
            console.log('✅ Answer result:', result);
            return result;
            
        } catch (error) {
            console.error('❌ Answer call failed:', error);
            throw error;
        }
    }

    async rejectCall(callId = null) {
        if (!TelecomManager) {
            throw new Error('TelecomManager not available');
        }

        try {
            const options = { callId };
            console.log('❌ Rejecting call via TelecomManager:', options);
            const result = await TelecomManager.rejectCall(options);
            console.log('❌ Reject result:', result);
            return result;
            
        } catch (error) {
            console.error('❌ Reject call failed:', error);
            throw error;
        }
    }

    async endCall(callId = null) {
        if (!TelecomManager) {
            throw new Error('TelecomManager not available');
        }

        try {
            const options = { callId };
            console.log('🔚 Ending call via TelecomManager:', options);
            const result = await TelecomManager.disconnectCall(options);
            console.log('🔚 End result:', result);
            return result;
            
        } catch (error) {
            console.error('❌ End call failed:', error);
            throw error;
        }
    }

    async holdCall(callId = null) {
        if (!TelecomManager) {
            throw new Error('TelecomManager not available');
        }

        try {
            const options = { callId };
            console.log('⏸️ Holding call via TelecomManager:', options);
            const result = await TelecomManager.holdCall(options);
            console.log('⏸️ Hold result:', result);
            return result;
            
        } catch (error) {
            console.error('❌ Hold call failed:', error);
            throw error;
        }
    }

    async resumeCall(callId = null) {
        if (!TelecomManager) {
            throw new Error('TelecomManager not available');
        }

        try {
            const options = { callId };
            console.log('▶️ Resuming call via TelecomManager:', options);
            const result = await TelecomManager.unholdCall(options);
            console.log('▶️ Resume result:', result);
            return result;
            
        } catch (error) {
            console.error('❌ Resume call failed:', error);
            throw error;
        }
    }

    async muteCall(muted = true) {
        if (!TelecomManager) {
            throw new Error('TelecomManager not available');
        }

        try {
            const options = { muted };
            console.log('🔇 Setting mute via TelecomManager:', options);
            const result = await TelecomManager.setMuted(options);
            console.log('🔇 Mute result:', result);
            return result;
            
        } catch (error) {
            console.error('❌ Mute call failed:', error);
            throw error;
        }
    }

    async sendDTMF(digit, callId = null) {
        if (!TelecomManager) {
            throw new Error('TelecomManager not available');
        }

        try {
            const options = { digit, callId };
            console.log('🔢 Sending DTMF via TelecomManager:', options);
            const result = await TelecomManager.playDtmfTone(options);
            console.log('🔢 DTMF result:', result);
            return result;
            
        } catch (error) {
            console.error('❌ Send DTMF failed:', error);
            throw error;
        }
    }

    async setAudioRoute(route) {
        if (!TelecomManager) {
            throw new Error('TelecomManager not available');
        }

        try {
            const options = { route };
            console.log('🔊 Setting audio route via TelecomManager:', options);
            const result = await TelecomManager.setAudioRoute(options);
            console.log('🔊 Audio route result:', result);
            return result;
            
        } catch (error) {
            console.error('❌ Set audio route failed:', error);
            throw error;
        }
    }

    // STATE QUERY METHODS
    async getCallState() {
        try {
            const results = await Promise.allSettled([
                TelecomManager?.getCallState(),
                CallDetector?.getCallState(),
                PhoneStateManager?.getMonitoringStatus()
            ]);

            const state = {
                telecom: results[0].status === 'fulfilled' ? results[0].value : null,
                detector: results[1].status === 'fulfilled' ? results[1].value : null,
                phoneState: results[2].status === 'fulfilled' ? results[2].value : null,
                timestamp: Date.now()
            };

            console.log('📊 Current call state:', state);
            return state;
            
        } catch (error) {
            console.error('❌ Get call state failed:', error);
            throw error;
        }
    }

    async isCallActive() {
        try {
            const state = await this.getCallState();
            return state.telecom?.hasActiveCall || 
                   state.detector?.isCallActive || 
                   false;
        } catch (error) {
            console.error('❌ Check call active failed:', error);
            return false;
        }
    }

    // CONTACT METHODS
    async getAllContacts() {
        if (!ContactManager) {
            throw new Error('ContactManager not available');
        }

        try {
            console.log('📇 Getting all contacts...');
            const contacts = await ContactManager.getAllContacts();
            console.log(`📇 Retrieved ${contacts.length} contacts`);
            return contacts;
            
        } catch (error) {
            console.error('❌ Get contacts failed:', error);
            throw error;
        }
    }

    async getContactByPhoneNumber(phoneNumber) {
        if (!ContactManager) {
            throw new Error('ContactManager not available');
        }

        try {
            console.log('📇 Getting contact for:', phoneNumber);
            const contact = await ContactManager.getContactByPhoneNumber({ phoneNumber });
            console.log('📇 Contact result:', contact);
            return contact;
            
        } catch (error) {
            console.error('❌ Get contact by phone failed:', error);
            throw error;
        }
    }

    async searchContacts(query, limit = 50) {
        if (!ContactManager) {
            throw new Error('ContactManager not available');
        }

        try {
            console.log('🔍 Searching contacts:', query);
            const contacts = await ContactManager.searchContacts({ query, limit });
            console.log(`🔍 Found ${contacts.length} contacts matching "${query}"`);
            return contacts;
            
        } catch (error) {
            console.error('❌ Search contacts failed:', error);
            throw error;
        }
    }

    async getContactsCount() {
        if (!ContactManager) {
            throw new Error('ContactManager not available');
        }

        try {
            const result = await ContactManager.getContactsCount();
            console.log('📇 Contacts count:', result);
            return result;
            
        } catch (error) {
            console.error('❌ Get contacts count failed:', error);
            throw error;
        }
    }

    // CAPABILITY CHECKS
    getCapabilities() {
        return {
            telecomManager: !!TelecomManager,
            callDetector: !!CallDetector,
            phoneStateManager: !!PhoneStateManager,
            contactManager: !!ContactManager,
            canMakeCalls: !!TelecomManager,
            canAnswerCalls: !!TelecomManager,
            canDetectCalls: !!CallDetector || !!PhoneStateManager,
            canAccessContacts: !!ContactManager,
            isInitialized: this.isInitialized
        };
    }

    // CLEANUP
    async cleanup() {
        try {
            console.log('🧹 Cleaning up Native Bridge...');
            
            // Clear all event listeners
            this.listeners.clear();
            
            // Remove native event listeners
            DeviceEventEmitter.removeAllListeners('CallStateChanged');
            DeviceEventEmitter.removeAllListeners('IncomingCall');
            DeviceEventEmitter.removeAllListeners('CallActive');
            DeviceEventEmitter.removeAllListeners('CallEnded');
            DeviceEventEmitter.removeAllListeners('OutgoingCall');
            DeviceEventEmitter.removeAllListeners('PhoneStateManagerEvent');
            DeviceEventEmitter.removeAllListeners('IncomingCallPriority');
            DeviceEventEmitter.removeAllListeners('CallAnsweredPriority');
            DeviceEventEmitter.removeAllListeners('CallEndedPriority');
            DeviceEventEmitter.removeAllListeners('OutgoingCallPriority');
            DeviceEventEmitter.removeAllListeners('CallConnectionEvent');
            
            // Cleanup native modules
            const cleanupResults = await Promise.allSettled([
                CallDetector?.cleanup(),
                PhoneStateManager?.stopMonitoring()
            ]);

            cleanupResults.forEach((result, index) => {
                const modules = ['CallDetector', 'PhoneStateManager'];
                if (result.status === 'fulfilled') {
                    console.log(`✅ ${modules[index]} cleaned up successfully`);
                } else {
                    console.error(`❌ ${modules[index]} cleanup failed:`, result.reason);
                }
            });
            
            this.isInitialized = false;
            console.log('🧹 Native Bridge cleanup completed');
            
        } catch (error) {
            console.error('❌ Native Bridge cleanup failed:', error);
        }
    }
}

// Create singleton instance
const nativeBridge = new NativeBridge();

export default nativeBridge;
