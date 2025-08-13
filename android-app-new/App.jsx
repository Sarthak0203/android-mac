import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    Alert,
    ScrollView,
    SafeAreaView,
    Modal,
    AppState,
    FlatList,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Device from 'expo-device';
import * as Network from 'expo-network';
import QRCode from 'react-native-qrcode-svg';
import { CameraView, Camera } from 'expo-camera';
import * as DocumentPicker from 'expo-document-picker';
import * as Clipboard from 'expo-clipboard';
import ExpoGoNotificationService from './src/services/ExpoGoNotificationService';
import WebSocketService from './src/services/WebSocketService';
import FileTransferService from './src/services/FileTransferService';
import ClipboardService from './src/services/ClipboardService';
import ExpoGoCallService from './src/services/ExpoGoCallService';
import ExpoGoCallTestService from './src/services/ExpoGoCallTestService';
import EnhancedCallService from './src/services/EnhancedCallService';
import EncryptionService from './src/services/EncryptionService';
import AppConfig from './src/config/AppConfig';
import TestCallComponent from './src/components/TestCallComponent';
import TestNotificationComponent from './src/components/TestNotificationComponent';
import "./globals.css";

const App = () => {
    const [deviceIP, setDeviceIP] = useState('');
    const [secretKey, setSecretKey] = useState('');
    const [isConnected, setIsConnected] = useState(false);
    const [macIPAddress, setMacIPAddress] = useState('');
    const [macSecretKey, setMacSecretKey] = useState('');
    const [macFileServerPort, setMacFileServerPort] = useState('3002');
    const [macFilePort, setMacFilePort] = useState(3002);
    const [notifications, setNotifications] = useState([]);
    const [transferStatus, setTransferStatus] = useState('');
    const [showQRScanner, setShowQRScanner] = useState(false);
    const [hasPermission, setHasPermission] = useState(null);
    const [scanned, setScanned] = useState(false);
    const [appState, setAppState] = useState(AppState.currentState);
    const [lastConnectedMacIP, setLastConnectedMacIP] = useState('');
    const [lastConnectedMacKey, setLastConnectedMacKey] = useState('');
    
    // Call-related state
    const [activeCall, setActiveCall] = useState(null);
    const [callHistory, setCallHistory] = useState([]);
    const [showCallInterface, setShowCallInterface] = useState(false);
    const [showCallHistory, setShowCallHistory] = useState(false);
    const [callStats, setCallStats] = useState(null);
    const [dialNumber, setDialNumber] = useState('');
    const [callStatus, setCallStatus] = useState('');

    useEffect(() => {
        initializeApp();

        const handleAppStateChange = (nextAppState) => {
            console.log('App state changed:', appState, '->', nextAppState);

            if (appState.match(/inactive|background/) && nextAppState === 'active') {
                console.log('App has come to the foreground - checking for clipboard changes');
                
                setTimeout(async () => {
                    try {
                        const currentClipboard = await Clipboard.getStringAsync();
                        const lastKnown = ClipboardService.getLastClipboardContent();
                        
                        if (currentClipboard !== lastKnown && currentClipboard && currentClipboard.trim().length > 0 && isConnected) {
                            console.log('📋 External clipboard change detected! Syncing to Mac...');
                            ClipboardService.setLastClipboardContent(currentClipboard);
                            await onClipboardChanged(currentClipboard);
                        }
                    } catch (error) {
                        console.error('Error checking clipboard on focus:', error);
                    }
                }, 200);
                
                if (lastConnectedMacIP && lastConnectedMacKey && !isConnected) {
                    console.log('Attempting to reconnect...');
                    connectToMac(lastConnectedMacIP, lastConnectedMacKey);
                }
            }

            setAppState(nextAppState);
        };

        const subscription = AppState.addEventListener('change', handleAppStateChange);

        return () => {
            subscription?.remove();
            ClipboardService.cleanup();
            ExpoGoCallService.cleanup();
            ExpoGoNotificationService.cleanup();
            WebSocketService.disconnect();
        };
    }, []);

    useEffect(() => {
        const interval = setInterval(() => {
            const wsState = WebSocketService.getConnectionState();
            const shouldBeConnected = wsState === 1;

            if (isConnected !== shouldBeConnected) {
                console.log('🔄 Connection state changed:', shouldBeConnected ? 'CONNECTED' : 'DISCONNECTED');
                setIsConnected(shouldBeConnected);
            }

            // Update active call state - not applicable in Expo Go
            // const currentActiveCall = ExpoGoCallService.getActiveCall();
            // if (JSON.stringify(currentActiveCall) !== JSON.stringify(activeCall)) {
            //     setActiveCall(currentActiveCall);
            //     setShowCallInterface(!!currentActiveCall);
            // }
        }, 1000);

        return () => clearInterval(interval);
    }, [isConnected, activeCall]);

    const initializeApp = async () => {
        try {
            // Show app configuration info
            console.log('📱 App Configuration:', AppConfig.getCapabilitiesSummary());
            
            // Show user-friendly message about Expo Go
            if (AppConfig.isExpoGo) {
                console.log('✅ Running in Expo Go - using compatible services');
            }

            const networkState = await Network.getNetworkStateAsync();
            const ip = networkState.details?.ipAddress || '192.168.1.100';
            setDeviceIP(ip);

            const key = await EncryptionService.generateSecretKey();
            setSecretKey(key);

            const { status } = await Camera.requestCameraPermissionsAsync();
            setHasPermission(status === 'granted');

            console.log('🔧 Initializing services...');
            
            // Initialize notification service
            ExpoGoNotificationService.initialize(onNotificationReceived);
            console.log('📱 ExpoGoNotificationService initialized');
            
            // Request notification permissions
            await ExpoGoNotificationService.requestPermissions();
            
            // Initialize clipboard service
            await ClipboardService.initialize(onClipboardChanged);
            console.log('📋 ClipboardService initialized');
            
            // Initialize test call service for Expo Go
            if (AppConfig.isExpoGo) {
                await ExpoGoCallTestService.startListening();
                console.log('🧪 ExpoGoCallTestService initialized for testing');
            }
            
            // Try to initialize enhanced call service first, fall back to ExpoGo service
            let callServiceInitialized = false;
            if (!AppConfig.isExpoGo) {
                try {
                    callServiceInitialized = await EnhancedCallService.initialize(onCallEvent);
                    if (callServiceInitialized) {
                        console.log('📞 Enhanced Call Service initialized successfully');
                    } else {
                        throw new Error('Enhanced Call Service initialization failed');
                    }
                } catch (error) {
                    console.warn('📞 Enhanced Call Service not available, falling back to ExpoGo service:', error.message);
                    callServiceInitialized = await ExpoGoCallService.initialize(onCallEvent);
                    console.log('📞 ExpoGoCallService initialized:', callServiceInitialized);
                }
            } else {
                // In Expo Go, we just use the test service for demonstration
                console.log('📞 Using test call service in Expo Go');
                callServiceInitialized = true;
            }
            
            // Load initial call data
            updateCallData();
            
        } catch (error) {
            console.error('Initialization error:', error);
            Alert.alert('Error', 'Failed to initialize app: ' + error.message);
        }
    };

    const updateCallData = () => {
        const history = ExpoGoCallService.getCallHistory();
        const stats = ExpoGoCallService.getCallStats();
        setCallHistory(history);
        setCallStats(stats);
    };

    // CALL EVENT HANDLERS

    const onCallEvent = (callEvent) => {
        console.log('📞 Call event received:', callEvent);

        // Handle different call events
        switch (callEvent.type) {
            case 'incoming_call':
            case 'outgoing_call':
                // Enhanced call service events
                const call = callEvent.call;
                setActiveCall(call);
                
                // Create notification for Mac
                const callNotification = {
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
                    }
                };

                setNotifications(prev => [callNotification.call, ...prev.slice(0, 49)]);

                // Send to Mac if connected
                const wsState = WebSocketService.getConnectionState();
                if (wsState === 1) {
                    console.log('🔗 Sending call notification to Mac');
                    WebSocketService.sendMessage(callNotification);
                }
                break;

            case 'call_state_changed':
                console.log('📞 Call state changed:', callEvent.state);
                if (activeCall) {
                    setActiveCall({...activeCall, state: callEvent.state});
                }
                setCallStatus(`Call state: ${callEvent.state}`);
                
                // Send state change to Mac
                if (wsState === 1) {
                    WebSocketService.sendMessage({
                        type: 'call_state_changed',
                        call: {
                            id: callEvent.call?.id || activeCall?.id,
                            state: callEvent.state,
                            timestamp: Date.now(),
                        }
                    });
                }
                updateCallData();
                break;

            case 'call_ended':
                console.log('📞 Call ended');
                setActiveCall(null);
                setCallStatus('Call ended');
                
                // Send call ended to Mac
                if (wsState === 1) {
                    WebSocketService.sendMessage({
                        type: 'call_ended',
                        call: {
                            id: callEvent.call?.id || activeCall?.id,
                            duration: callEvent.call?.duration,
                            timestamp: Date.now(),
                        }
                    });
                }
                updateCallData();
                break;

            case 'notification':
                // Legacy call notification from ExpoGo service
                const formattedNotification = {
                    type: 'notification',
                    app: 'Phone',
                    title: callEvent.title,
                    body: callEvent.body,
                    timestamp: callEvent.timestamp,
                    callType: callEvent.callType,
                    phoneNumber: callEvent.phoneNumber,
                    contactName: callEvent.contactName,
                    callId: callEvent.callId,
                    canAnswer: callEvent.canAnswer,
                    canDecline: callEvent.canDecline,
                    canEnd: callEvent.canEnd,
                };

                setNotifications(prev => [formattedNotification, ...prev.slice(0, 49)]);

                // Send to Mac if connected
                if (wsState === 1) {
                    console.log('🔗 Sending call notification to Mac');
                    WebSocketService.sendMessage(formattedNotification);
                }
                break;

            case 'call_answered':
                console.log('📞 Call answered');
                setCallStatus('Call answered');
                break;

            case 'call_connected':
                console.log('📞 Call connected');
                setCallStatus('Call connected');
                break;

            case 'call_held':
                console.log('📞 Call held');
                setCallStatus('Call on hold');
                break;

            case 'call_resumed':
                console.log('📞 Call resumed');
                setCallStatus('Call resumed');
                break;

            case 'call_muted':
                console.log('📞 Call muted:', callEvent.muted);
                setCallStatus(callEvent.muted ? 'Call muted' : 'Call unmuted');
                break;

            case 'dtmf_sent':
                console.log('📞 DTMF sent:', callEvent.digit);
                setCallStatus(`DTMF sent: ${callEvent.digit}`);
                break;
        }

        // Clear status after 3 seconds
        setTimeout(() => setCallStatus(''), 3000);
    };

    const onCallActionFromMac = async (action) => {
        console.log('📞 Call action from Mac:', action);
        
        try {
            const result = await ComprehensiveCallService.handleCallActionFromMac(action);
            console.log('📞 Call action result:', result);
            
            if (result.success) {
                setCallStatus(`Action ${action.action} completed`);
            } else {
                setCallStatus(`Action ${action.action} failed: ${result.error}`);
            }
        } catch (error) {
            console.error('📞 Error handling call action from Mac:', error);
            setCallStatus(`Action failed: ${error.message}`);
        }

        setTimeout(() => setCallStatus(''), 3000);
    };

    // CALL CONTROL FUNCTIONS

    const makeCall = async (phoneNumber, videoCall = false) => {
        try {
            setCallStatus('Initiating call...');
            const result = await ExpoGoCallService.makeCall(phoneNumber);
            
            if (result.success) {
                setCallStatus('Call initiated');
                setDialNumber('');
                updateCallData();
            } else if (!result.cancelled) {
                setCallStatus(`Call failed: ${result.error}`);
            } else {
                setCallStatus('Call cancelled');
            }
        } catch (error) {
            console.error('Make call error:', error);
            setCallStatus(`Call failed: ${error.message}`);
            Alert.alert('Call Failed', error.message);
        }
    };

    const answerCall = async () => {
        try {
            setCallStatus('Answering call...');
            const result = await ComprehensiveCallService.answerCall();
            
            if (result.success) {
                setCallStatus('Call answered');
            } else {
                setCallStatus(`Answer failed: ${result.error}`);
            }
        } catch (error) {
            console.error('Answer call error:', error);
            setCallStatus(`Answer failed: ${error.message}`);
        }
    };

    const declineCall = async () => {
        try {
            setCallStatus('Declining call...');
            const result = await ComprehensiveCallService.declineCall();
            
            if (result.success) {
                setCallStatus('Call declined');
                setShowCallInterface(false);
            } else {
                setCallStatus(`Decline failed: ${result.error}`);
            }
        } catch (error) {
            console.error('Decline call error:', error);
            setCallStatus(`Decline failed: ${error.message}`);
        }
    };

    const endCall = async () => {
        try {
            setCallStatus('Ending call...');
            const result = await ComprehensiveCallService.endCall();
            
            if (result.success) {
                setCallStatus('Call ended');
                setShowCallInterface(false);
            } else {
                setCallStatus(`End failed: ${result.error}`);
            }
        } catch (error) {
            console.error('End call error:', error);
            setCallStatus(`End failed: ${error.message}`);
        }
    };

    const holdCall = async () => {
        try {
            const result = await ComprehensiveCallService.holdCall();
            setCallStatus(result.success ? 'Call held' : `Hold failed: ${result.error}`);
        } catch (error) {
            setCallStatus(`Hold failed: ${error.message}`);
        }
    };

    const resumeCall = async () => {
        try {
            const result = await ComprehensiveCallService.resumeCall();
            setCallStatus(result.success ? 'Call resumed' : `Resume failed: ${result.error}`);
        } catch (error) {
            setCallStatus(`Resume failed: ${error.message}`);
        }
    };

    const toggleMute = async () => {
        try {
            const result = await ComprehensiveCallService.muteCall(!activeCall?.isMuted);
            setCallStatus(result.success ? 
                (result.isMuted ? 'Call muted' : 'Call unmuted') : 
                `Mute failed: ${result.error}`
            );
        } catch (error) {
            setCallStatus(`Mute failed: ${error.message}`);
        }
    };

    const sendDTMF = async (digit) => {
        try {
            const result = await ComprehensiveCallService.sendDTMF(digit);
            setCallStatus(result.success ? `DTMF ${digit} sent` : `DTMF failed: ${result.error}`);
        } catch (error) {
            setCallStatus(`DTMF failed: ${error.message}`);
        }
    };

    // EXISTING HANDLERS (notification, clipboard, etc.)

    const onNotificationReceived = (notification) => {
        console.log('📱 Android notification received:', notification);

        const formattedNotification = {
            type: 'notification',
            app: notification.appName || notification.packageName || 'Unknown App',
            title: notification.title,
            body: notification.text,
            timestamp: Date.now(),
        };

        setNotifications(prev => [formattedNotification, ...prev.slice(0, 49)]);

        if (isConnected) {
            WebSocketService.sendMessage(formattedNotification);
        }
    };

    const onClipboardChanged = async (clipboardText) => {
        console.log('📋 Clipboard changed, sending to Mac:', clipboardText.substring(0, 50) + '...');
        
        const wsState = WebSocketService.getConnectionState();
        const isCurrentlyConnected = wsState === 1;
        
        if (isCurrentlyConnected && clipboardText) {
            const message = {
                type: 'clipboard',
                content: clipboardText,
                timestamp: Date.now(),
            };
            WebSocketService.sendMessage(message);
        }
    };

    const connectToMac = async (macIP, macSecretKey = null) => {
        try {
            setMacIPAddress(macIP);
            const wsUrl = `ws://${macIP}:8080`;
            const keyToUse = macSecretKey || secretKey;

            console.log('Attempting to connect to Mac:', { wsUrl, key: keyToUse });

            await WebSocketService.connect(wsUrl, keyToUse);
            
            setLastConnectedMacIP(macIP);
            setLastConnectedMacKey(keyToUse);

            Alert.alert('Success', `Connected to Mac at ${macIP} successfully!`);
        } catch (error) {
            console.error('Connection error:', error);
            Alert.alert('Error', `Failed to connect to Mac: ${error.message}`);
        }
    };

    const selectAndSendFile = async () => {
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: '*/*',
                copyToCacheDirectory: false,
            });

            if (result.canceled) return;

            setTransferStatus('Transferring...');
            await FileTransferService.sendFile(result.assets[0], macIPAddress, macFilePort);
            setTransferStatus('Transfer completed!');
            setTimeout(() => setTransferStatus(''), 3000);

            Alert.alert('Success', 'File sent successfully!');
        } catch (error) {
            setTransferStatus('Transfer failed');
            setTimeout(() => setTransferStatus(''), 3000);
            Alert.alert('Error', `Failed to send file: ${error.message}`);
        }
    };

    const copyToClipboard = async (text) => {
        try {
            const success = await ClipboardService.setClipboardContent(text);
            
            if (success) {
                if (isConnected) {
                    await onClipboardChanged(text);
                }
                Alert.alert('Copied', 'Text copied to clipboard and synced to Mac');
            } else {
                Alert.alert('Error', 'Failed to copy to clipboard');
            }
        } catch (error) {
            console.error('Copy to clipboard error:', error);
            Alert.alert('Error', 'Failed to copy to clipboard');
        }
    };

    const handleQRCodeScanned = ({ data }) => {
        if (scanned) return;

        setScanned(true);
        setShowQRScanner(false);

        try {
            const qrData = JSON.parse(data);

            if (qrData.ip && qrData.key && qrData.type === 'mac-server') {
                Alert.alert(
                    'Mac Server Found',
                    `Connect to Mac at ${qrData.ip}?`,
                    [
                        { text: 'Cancel', style: 'cancel', onPress: () => setScanned(false) },
                        {
                            text: 'Connect',
                            onPress: () => {
                                const filePort = qrData.filePort || 3002;
                                setMacFilePort(filePort);
                                connectToMac(qrData.ip, qrData.key);
                                setScanned(false);
                            }
                        }
                    ]
                );
            } else {
                Alert.alert('Error', 'Invalid QR code. Please scan a QR code from the Mac app.', [
                    { text: 'OK', onPress: () => setScanned(false) }
                ]);
            }
        } catch (error) {
            Alert.alert('Error', 'Could not parse QR code data', [
                { text: 'OK', onPress: () => setScanned(false) }
            ]);
        }
    };

    const openQRScanner = async () => {
        if (hasPermission === null) {
            const { status } = await Camera.requestCameraPermissionsAsync();
            setHasPermission(status === 'granted');

            if (status !== 'granted') {
                Alert.alert('Error', 'Camera permission is required to scan QR codes.');
                return;
            }
        }

        if (hasPermission === false) {
            Alert.alert('Error', 'No access to camera. Please enable camera permissions.');
            return;
        }

        setScanned(false);
        setShowQRScanner(true);
    };

    // DIALER COMPONENT
    const renderDialer = () => {
        const dialpadButtons = [
            ['1', '2', '3'],
            ['4', '5', '6'],
            ['7', '8', '9'],
            ['*', '0', '#']
        ];

        return (
            <View className="bg-gray-800 rounded-lg p-4 mb-4">
                <Text className="text-white text-lg font-semibold mb-2">📞 Dialer</Text>
                
                <TextInput
                    className="bg-gray-700 text-white text-xl text-center p-3 rounded-lg mb-4"
                    placeholder="Enter phone number"
                    placeholderTextColor="#6b7280"
                    value={dialNumber}
                    onChangeText={setDialNumber}
                    keyboardType="phone-pad"
                />

                {/* Dialpad */}
                <View className="mb-4">
                    {dialpadButtons.map((row, rowIndex) => (
                        <View key={rowIndex} className="flex-row justify-center mb-2">
                            {row.map((digit) => (
                                <TouchableOpacity
                                    key={digit}
                                    className="bg-gray-600 w-16 h-16 rounded-full mx-2 justify-center items-center"
                                    onPress={() => {
                                        setDialNumber(prev => prev + digit);
                                        if (activeCall && ComprehensiveCallService.isCallActive()) {
                                            sendDTMF(digit);
                                        }
                                    }}
                                >
                                    <Text className="text-white text-xl font-bold">{digit}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    ))}
                </View>

                {/* Call buttons */}
                <View className="flex-row justify-center space-x-4">
                    <TouchableOpacity
                        className="bg-green-600 rounded-full p-4"
                        onPress={() => makeCall(dialNumber, false)}
                        disabled={!dialNumber.trim()}
                    >
                        <Text className="text-white font-bold">📞 Call</Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity
                        className="bg-blue-600 rounded-full p-4"
                        onPress={() => makeCall(dialNumber, true)}
                        disabled={!dialNumber.trim()}
                    >
                        <Text className="text-white font-bold">📹 Video</Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity
                        className="bg-red-600 rounded-full p-4"
                        onPress={() => setDialNumber('')}
                    >
                        <Text className="text-white font-bold">⌫ Clear</Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    };

    // ACTIVE CALL INTERFACE
    const renderActiveCallInterface = () => {
        if (!activeCall) return null;

        const canAnswer = ComprehensiveCallService.canAnswer();
        const canDecline = ComprehensiveCallService.canDecline();
        const canEnd = ComprehensiveCallService.canEnd();
        const canHold = ComprehensiveCallService.canHold();
        const canResume = ComprehensiveCallService.canResume();

        return (
            <Modal
                animationType="slide"
                transparent={false}
                visible={showCallInterface}
                onRequestClose={() => setShowCallInterface(false)}
            >
                <SafeAreaView className="flex-1 bg-gray-900">
                    <View className="flex-1 justify-center items-center p-6">
                        {/* Call Info */}
                        <View className="items-center mb-8">
                            <Text className="text-white text-3xl font-bold mb-2">
                                {activeCall.contact?.name || 'Unknown'}
                            </Text>
                            <Text className="text-gray-300 text-xl mb-2">
                                {ComprehensiveCallService.formatPhoneNumber(activeCall.phoneNumber)}
                            </Text>
                            <Text className="text-gray-400 text-lg mb-4">
                                {activeCall.state.replace('_', ' ').toLowerCase()}
                            </Text>
                            {callStatus && (
                                <Text className="text-yellow-400 text-sm">{callStatus}</Text>
                            )}
                        </View>

                        {/* Call Controls */}
                        <View className="w-full max-w-sm">
                            {/* Primary actions for incoming calls */}
                            {canAnswer && canDecline && (
                                <View className="flex-row justify-around mb-8">
                                    <TouchableOpacity
                                        className="bg-red-600 rounded-full p-6"
                                        onPress={declineCall}
                                    >
                                        <Text className="text-white text-2xl">📞❌</Text>
                                    </TouchableOpacity>
                                    
                                    <TouchableOpacity
                                        className="bg-green-600 rounded-full p-6"
                                        onPress={answerCall}
                                    >
                                        <Text className="text-white text-2xl">📞✅</Text>
                                    </TouchableOpacity>
                                </View>
                            )}

                            {/* Active call controls */}
                            {ComprehensiveCallService.isCallActive() && (
                                <View>
                                    <View className="flex-row justify-around mb-6">
                                        <TouchableOpacity
                                            className={`rounded-full p-4 ${activeCall?.isMuted ? 'bg-yellow-600' : 'bg-gray-600'}`}
                                            onPress={toggleMute}
                                        >
                                            <Text className="text-white text-lg">🔇</Text>
                                        </TouchableOpacity>
                                        
                                        {canHold && (
                                            <TouchableOpacity
                                                className="bg-blue-600 rounded-full p-4"
                                                onPress={holdCall}
                                            >
                                                <Text className="text-white text-lg">⏸️</Text>
                                            </TouchableOpacity>
                                        )}
                                        
                                        {canResume && (
                                            <TouchableOpacity
                                                className="bg-blue-600 rounded-full p-4"
                                                onPress={resumeCall}
                                            >
                                                <Text className="text-white text-lg">▶️</Text>
                                            </TouchableOpacity>
                                        )}
                                        
                                        <TouchableOpacity
                                            className="bg-gray-600 rounded-full p-4"
                                            onPress={() => {
                                                // Toggle speaker
                                                ComprehensiveCallService.setCallAudioRoute('SPEAKER');
                                            }}
                                        >
                                            <Text className="text-white text-lg">🔊</Text>
                                        </TouchableOpacity>
                                    </View>

                                    {/* DTMF Pad */}
                                    <View className="mb-6">
                                        <Text className="text-white text-center mb-2">DTMF</Text>
                                        {[['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['*', '0', '#']].map((row, i) => (
                                            <View key={i} className="flex-row justify-center mb-1">
                                                {row.map(digit => (
                                                    <TouchableOpacity
                                                        key={digit}
                                                        className="bg-gray-700 w-12 h-12 rounded mx-1 justify-center items-center"
                                                        onPress={() => sendDTMF(digit)}
                                                    >
                                                        <Text className="text-white">{digit}</Text>
                                                    </TouchableOpacity>
                                                ))}
                                            </View>
                                        ))}
                                    </View>
                                </View>
                            )}

                            {/* End call button */}
                            {canEnd && (
                                <TouchableOpacity
                                    className="bg-red-600 rounded-full p-6 self-center"
                                    onPress={endCall}
                                >
                                    <Text className="text-white text-2xl">📞❌</Text>
                                </TouchableOpacity>
                            )}
                        </View>

                        {/* Close button for manual close */}
                        <TouchableOpacity
                            className="absolute top-12 right-6 bg-gray-700 rounded-full p-3"
                            onPress={() => setShowCallInterface(false)}
                        >
                            <Text className="text-white">✕</Text>
                        </TouchableOpacity>
                    </View>
                </SafeAreaView>
            </Modal>
        );
    };

    // CALL HISTORY COMPONENT
    const renderCallHistory = () => (
        <Modal
            animationType="slide"
            transparent={false}
            visible={showCallHistory}
            onRequestClose={() => setShowCallHistory(false)}
        >
            <SafeAreaView className="flex-1 bg-gray-900">
                <View className="flex-1">
                    <View className="flex-row justify-between items-center p-4 border-b border-gray-700">
                        <Text className="text-white text-xl font-bold">Call History</Text>
                        <TouchableOpacity
                            className="bg-gray-700 rounded-lg px-4 py-2"
                            onPress={() => setShowCallHistory(false)}
                        >
                            <Text className="text-white">Close</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Call Stats */}
                    {callStats && callStats.today && (
                        <View className="p-4 bg-gray-800 m-4 rounded-lg">
                            <Text className="text-white font-semibold mb-2">Today's Stats</Text>
                            <View className="flex-row justify-around">
                                <View className="items-center">
                                    <Text className="text-green-400 text-lg font-bold">{callStats.today.outgoing || 0}</Text>
                                    <Text className="text-gray-400 text-xs">Outgoing</Text>
                                </View>
                                <View className="items-center">
                                    <Text className="text-blue-400 text-lg font-bold">{callStats.today.incoming || 0}</Text>
                                    <Text className="text-gray-400 text-xs">Incoming</Text>
                                </View>
                                <View className="items-center">
                                    <Text className="text-red-400 text-lg font-bold">{callStats.today.missed || 0}</Text>
                                    <Text className="text-gray-400 text-xs">Missed</Text>
                                </View>
                            </View>
                        </View>
                    )}

                    <FlatList
                        data={callHistory}
                        keyExtractor={(item, index) => `${item.id}-${index}`}
                        renderItem={({ item }) => (
                            <TouchableOpacity
                                className="p-4 border-b border-gray-700 flex-row items-center"
                                onPress={() => {
                                    setDialNumber(item.phoneNumber);
                                    setShowCallHistory(false);
                                }}
                            >
                                <View className="mr-4">
                                    <Text className="text-2xl">
                                        {item.type === 'incoming' ? '📞⬇️' : 
                                         item.type === 'outgoing' ? '📞⬆️' : '📞❌'}
                                    </Text>
                                </View>
                                <View className="flex-1">
                                    <Text className="text-white font-semibold">
                                        {item.contact?.name || 'Unknown'}
                                    </Text>
                                    <Text className="text-gray-400">
                                        {ComprehensiveCallService.formatPhoneNumber(item.phoneNumber)}
                                    </Text>
                                    <Text className="text-gray-500 text-sm">
                                        {new Date(item.timestamp).toLocaleString()}
                                    </Text>
                                </View>
                                {item.duration && (
                                    <Text className="text-gray-400 text-sm">
                                        {Math.floor(item.duration / 1000)}s
                                    </Text>
                                )}
                            </TouchableOpacity>
                        )}
                        ListEmptyComponent={
                            <View className="p-8 items-center">
                                <Text className="text-gray-400">No call history yet</Text>
                            </View>
                        }
                    />
                </View>
            </SafeAreaView>
        </Modal>
    );

    const qrData = JSON.stringify({
        ip: deviceIP,
        key: secretKey,
        port: 8080,
    });

    return (
        <SafeAreaView className="flex-1 bg-gray-900">
            <StatusBar style="light" backgroundColor="#111827" />

            <ScrollView className="flex-1 p-4">
                {/* Connection Status */}
                <View className="mb-6">
                    <Text className="text-white text-2xl font-bold text-center mb-2">
                        Mac-Android Ecosystem
                    </Text>
                    <View className={`h-2 w-full rounded ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
                    <Text className="text-gray-300 text-center mt-2">
                        {isConnected ? 'Connected to Mac' : 'Waiting for connection...'}
                    </Text>
                    {callStatus && (
                        <Text className="text-yellow-400 text-center mt-1 text-sm">
                            {callStatus}
                        </Text>
                    )}
                </View>

                {/* Active Call Indicator */}
                {activeCall && (
                    <TouchableOpacity
                        className="bg-green-600 rounded-lg p-4 mb-4 border-2 border-green-400"
                        onPress={() => setShowCallInterface(true)}
                    >
                        <Text className="text-white text-center font-bold text-lg">
                            📞 ACTIVE CALL: {activeCall.contact?.name || ComprehensiveCallService.formatPhoneNumber(activeCall.phoneNumber)}
                        </Text>
                        <Text className="text-green-200 text-center text-sm">
                            {activeCall.state} • Tap to control
                        </Text>
                    </TouchableOpacity>
                )}

                {/* Dialer */}
                {/* {renderDialer()} */}

                {/* Call Management */}
                <View className="bg-gray-800 rounded-lg p-4 mb-4">
                    <Text className="text-white text-lg font-semibold mb-3">Call Management</Text>
                    
                    <View className="flex-row space-x-2 mb-3">
                        <TouchableOpacity
                            className="flex-1 bg-blue-600 rounded-lg p-3"
                            onPress={() => setShowCallHistory(true)}
                        >
                            <Text className="text-white text-center font-semibold">
                                📋 History ({callHistory.length})
                            </Text>
                        </TouchableOpacity>
                        
                        <TouchableOpacity
                            className="flex-1 bg-purple-600 rounded-lg p-3"
                            onPress={async () => {
                                try {
                                    // Import and run native module tests
                                    const tester = new TestNativeModules();
                                    await tester.runAllTests();
                                    const results = tester.getResults();
                                    
                                    Alert.alert(
                                        'Native Module Test Results', 
                                        `Passed: ${results.summary.passed}/${results.summary.total} (${results.summary.successRate}%)\n\nCheck console for detailed results.`,
                                        [{ text: 'OK' }]
                                    );
                                } catch (error) {
                                    console.error('Test failed:', error);
                                    Alert.alert('Test Error', 'Failed to run native module tests. Check console for details.');
                                }
                            }}
                        >
                            <Text className="text-white text-center font-semibold">
                                🧪 Test Native
                            </Text>
                        </TouchableOpacity>
                    </View>

                    {/* Call Service Status */}
                    <View className="bg-gray-700 rounded-lg p-3">
                        <Text className="text-gray-300 text-sm">Service Status:</Text>
                        {(() => {
                            const capabilities = ExpoGoCallService.getNativeCapabilities();
                            return (
                                <View>
                                    <Text className="text-gray-400 text-xs">
                                        Environment: Expo Go Compatible | 
                                        Initialized: {capabilities.isInitialized ? '✅' : '❌'} |
                                        History: {ExpoGoCallService.getCallHistory().length} calls
                                    </Text>
                                    <Text className="text-gray-400 text-xs">
                                        Capabilities: Call({capabilities.canMakeCalls ? '✅' : '❌'}) 
                                        Answer({capabilities.canAnswerCalls ? '✅' : '❌'}) 
                                        Detect({capabilities.canDetectCalls ? '✅' : '❌'})
                                    </Text>
                                </View>
                            );
                        })()}
                    </View>
                </View>

                {/* Test Call Component (for Expo Go) */}
                {AppConfig.isExpoGo && (
                    <View className="mb-4">
                        <TestCallComponent />
                    </View>
                )}

                {/* Test Notification Component */}
                <View className="mb-4">
                    <TestNotificationComponent />
                </View>

                {/* QR Code Scanner & Device Info */}
                <View className="bg-gray-800 rounded-lg p-4 mb-4">
                    <Text className="text-white text-lg font-semibold mb-2">Connection Options</Text>

                    <TouchableOpacity
                        className="bg-blue-600 rounded-lg p-3 mb-3"
                        onPress={openQRScanner}
                    >
                        <Text className="text-white text-center font-semibold">
                            📱 Scan QR Code from Mac
                        </Text>
                    </TouchableOpacity>

                    <View className="bg-gray-700 rounded-lg p-3">
                        <Text className="text-gray-300 text-sm mb-1">This device:</Text>
                        <Text className="text-gray-300">IP: {deviceIP}</Text>
                        <Text className="text-gray-300">Key: {secretKey.substring(0, 16)}...</Text>
                    </View>
                </View>

                {/* Manual Connection */}
                <View className="bg-gray-800 rounded-lg p-4 mb-4">
                    <Text className="text-white text-lg font-semibold mb-2">Manual Connection</Text>
                    
                    <TextInput
                        className="bg-gray-700 text-white rounded-lg p-3 mb-2"
                        placeholder="Mac IP Address"
                        placeholderTextColor="#6b7280"
                        value={macIPAddress}
                        onChangeText={setMacIPAddress}
                    />
                    
                    <TextInput
                        className="bg-gray-700 text-white rounded-lg p-3 mb-2"
                        placeholder="Mac Secret Key"
                        placeholderTextColor="#6b7280"
                        value={macSecretKey}
                        onChangeText={setMacSecretKey}
                    />
                    
                    <TextInput
                        className="bg-gray-700 text-white rounded-lg p-3 mb-3"
                        placeholder="File Server Port (3002)"
                        placeholderTextColor="#6b7280"
                        value={macFileServerPort}
                        onChangeText={setMacFileServerPort}
                        keyboardType="numeric"
                    />
                    
                    <TouchableOpacity
                        className="bg-blue-600 rounded-lg p-3"
                        onPress={() => {
                            if (!macIPAddress || !macSecretKey) {
                                Alert.alert('Error', 'Please enter both Mac IP and Secret Key');
                                return;
                            }
                            const filePort = parseInt(macFileServerPort) || 3002;
                            setMacFilePort(filePort);
                            connectToMac(macIPAddress, macSecretKey);
                        }}
                    >
                        <Text className="text-white text-center font-semibold">
                            Connect to Mac
                        </Text>
                    </TouchableOpacity>
                </View>

                {/* File Transfer */}
                <View className="bg-gray-800 rounded-lg p-4 mb-4">
                    <Text className="text-white text-lg font-semibold mb-2">File Transfer</Text>
                    <TouchableOpacity
                        className={`rounded-lg p-3 ${isConnected ? 'bg-green-600' : 'bg-gray-600'}`}
                        onPress={selectAndSendFile}
                        disabled={!isConnected}
                    >
                        <Text className="text-white text-center font-semibold">
                            Send File to Mac
                        </Text>
                    </TouchableOpacity>
                    {transferStatus && (
                        <Text className="text-yellow-400 text-center mt-2">{transferStatus}</Text>
                    )}
                </View>

                {/* Recent Notifications */}
                <View className="bg-gray-800 rounded-lg p-4">
                    <Text className="text-white text-lg font-semibold mb-2">
                        Recent Notifications ({notifications.length})
                    </Text>

                    {notifications.length === 0 ? (
                        <Text className="text-gray-400 text-center py-4">
                            No notifications captured yet
                        </Text>
                    ) : (
                        notifications.slice(0, 5).map((notif, index) => (
                            <TouchableOpacity
                                key={index}
                                className="bg-gray-700 rounded-lg p-3 mb-2"
                                onPress={() => copyToClipboard(`${notif.title}: ${notif.body}`)}
                            >
                                <View className="flex-row justify-between items-start">
                                    <View className="flex-1">
                                        <Text className="text-white font-semibold">{notif.app}</Text>
                                        <Text className="text-gray-300">{notif.title}</Text>
                                        <Text className="text-gray-400 text-sm">{notif.body}</Text>
                                        <Text className="text-gray-500 text-xs mt-1">
                                            {new Date(notif.timestamp).toLocaleTimeString()}
                                        </Text>
                                    </View>
                                    {notif.callType && (
                                        <View className="ml-2">
                                            <Text className="text-blue-400 text-xs">
                                                {notif.callType}
                                            </Text>
                                            {notif.phoneNumber && (
                                                <TouchableOpacity
                                                    className="bg-green-600 rounded px-2 py-1 mt-1"
                                                    onPress={() => {
                                                        setDialNumber(notif.phoneNumber);
                                                        Alert.alert('Number Set', `${notif.phoneNumber} ready to dial`);
                                                    }}
                                                >
                                                    <Text className="text-white text-xs">Call Back</Text>
                                                </TouchableOpacity>
                                            )}
                                        </View>
                                    )}
                                </View>
                            </TouchableOpacity>
                        ))
                    )}
                </View>
            </ScrollView>

            {/* Render Modals */}
            {renderActiveCallInterface()}
            {renderCallHistory()}

            {/* QR Scanner Modal */}
            <Modal
                animationType="slide"
                transparent={false}
                visible={showQRScanner}
                onRequestClose={() => {
                    setShowQRScanner(false);
                    setScanned(false);
                }}
            >
                <View className="flex-1 bg-black">
                    <SafeAreaView className="flex-1">
                        <View className="flex-1">
                            <View className="bg-gray-900 p-4">
                                <View className="flex-row justify-between items-center">
                                    <Text className="text-white text-lg font-semibold">Scan Mac QR Code</Text>
                                    <TouchableOpacity
                                        onPress={() => {
                                            setShowQRScanner(false);
                                            setScanned(false);
                                        }}
                                        className="bg-gray-700 rounded-lg px-4 py-2"
                                    >
                                        <Text className="text-white">Cancel</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>

                            {hasPermission ? (
                                <CameraView
                                    style={{ flex: 1 }}
                                    facing="back"
                                    onBarcodeScanned={scanned ? undefined : handleQRCodeScanned}
                                    barcodeScannerSettings={{
                                        barcodeTypes: ["qr"],
                                    }}
                                />
                            ) : (
                                <View className="flex-1 justify-center items-center">
                                    <Text className="text-white text-center p-5">
                                        Camera permission required
                                    </Text>
                                </View>
                            )}
                        </View>
                    </SafeAreaView>
                </View>
            </Modal>

            {/* Floating Action Button for Quick Call */}
            {/* {!activeCall && (
                <TouchableOpacity
                    className="absolute bottom-24 right-6 bg-green-500 rounded-full p-4 shadow-lg"
                    style={{
                        elevation: 8,
                        shadowColor: '#000',
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.25,
                        shadowRadius: 3.84,
                    }}
                    onPress={() => {
                        // Quick access to dialer or last dialed number
                        if (dialNumber) {
                            makeCall(dialNumber);
                        } else if (callHistory.length > 0) {
                            const lastCall = callHistory[0];
                            makeCall(lastCall.phoneNumber);
                        } else {
                            Alert.alert('Quick Call', 'Enter a number in the dialer first');
                        }
                    }}
                >
                    <Text className="text-white text-2xl">📞</Text>
                </TouchableOpacity>
            )} */}
        </SafeAreaView>
    );
};

export default App;