import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import ExpoGoCallTestService from '../services/ExpoGoCallTestService';

const TestCallComponent = () => {
  const [serviceInfo, setServiceInfo] = useState(ExpoGoCallTestService.getServiceInfo());

  const updateServiceInfo = () => {
    setServiceInfo(ExpoGoCallTestService.getServiceInfo());
  };

  const handleTestIncomingCall = () => {
    Alert.alert(
      '📞 Test Incoming Call',
      'This will simulate an incoming call and send it to your Mac. Ready?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Test Now', 
          onPress: () => {
            ExpoGoCallTestService.triggerTestIncomingCall();
            updateServiceInfo();
          }
        }
      ]
    );
  };

  const handleTestOutgoingCall = () => {
    Alert.alert(
      '📲 Test Outgoing Call',
      'This will simulate an outgoing call and send it to your Mac. Ready?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Test Now', 
          onPress: () => {
            ExpoGoCallTestService.triggerTestOutgoingCall();
            updateServiceInfo();
          }
        }
      ]
    );
  };

  const handleTestCallAnswered = () => {
    ExpoGoCallTestService.triggerTestCallAnswered();
    updateServiceInfo();
  };

  const handleTestCallEnded = () => {
    ExpoGoCallTestService.triggerTestCallEnded();
    updateServiceInfo();
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>🧪 Call Detection Testing</Text>
        <Text style={styles.subtitle}>
          Since Expo Go can't detect real calls, use these buttons to test the call interface on your Mac
        </Text>
      </View>

      <View style={styles.serviceInfo}>
        <Text style={styles.infoTitle}>Service Status</Text>
        <Text style={styles.infoText}>Mode: {serviceInfo.mode}</Text>
        <Text style={styles.infoText}>Platform: {serviceInfo.platform}</Text>
        <Text style={styles.infoText}>Listening: {serviceInfo.isListening ? '✅ Yes' : '❌ No'}</Text>
        <Text style={styles.infoText}>Test Call Active: {serviceInfo.testCallInProgress ? '📞 Yes' : '📵 No'}</Text>
      </View>

      <View style={styles.buttonContainer}>
        <TouchableOpacity 
          style={[styles.button, styles.incomingButton]} 
          onPress={handleTestIncomingCall}
        >
          <Text style={styles.buttonText}>📞 Test Incoming Call</Text>
          <Text style={styles.buttonSubtext}>Simulates receiving a call</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.button, styles.outgoingButton]} 
          onPress={handleTestOutgoingCall}
        >
          <Text style={styles.buttonText}>📲 Test Outgoing Call</Text>
          <Text style={styles.buttonSubtext}>Simulates making a call</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.button, styles.answeredButton]} 
          onPress={handleTestCallAnswered}
        >
          <Text style={styles.buttonText}>✅ Test Call Answered</Text>
          <Text style={styles.buttonSubtext}>Simulates answering a call</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.button, styles.endedButton]} 
          onPress={handleTestCallEnded}
        >
          <Text style={styles.buttonText}>📵 Test Call Ended</Text>
          <Text style={styles.buttonSubtext}>Simulates ending a call</Text>
        </TouchableOpacity>
      </View>

      {/* <View style={styles.instructions}>
        <Text style={styles.instructionsTitle}>💡 How to Test:</Text>
        <Text style={styles.instructionText}>1. Make sure your Mac app is connected</Text>
        <Text style={styles.instructionText}>2. Tap "Test Incoming Call" to simulate receiving a call</Text>
        <Text style={styles.instructionText}>3. Check that the call appears on your Mac</Text>
        <Text style={styles.instructionText}>4. Try other buttons to test different call states</Text>
        <Text style={styles.instructionText}>5. Verify the Mac interface updates correctly</Text>
      </View> */}

      {/* <View style={styles.note}>
        <Text style={styles.noteTitle}>📝 Important Note:</Text>
        <Text style={styles.noteText}>
          This is a test interface for Expo Go. In a real device build, 
          the EnhancedCallService will automatically detect actual phone calls 
          without needing these test buttons.
        </Text>
      </View> */}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1f2937',
    padding: 16,
  },
  header: {
    marginBottom: 24,
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
    lineHeight: 20,
  },
  serviceInfo: {
    backgroundColor: '#374151',
    padding: 16,
    borderRadius: 8,
    marginBottom: 24,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#d1d5db',
    marginBottom: 4,
  },
  buttonContainer: {
    marginBottom: 24,
  },
  button: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    alignItems: 'center',
  },
  incomingButton: {
    backgroundColor: '#059669',
  },
  outgoingButton: {
    backgroundColor: '#2563eb',
  },
  answeredButton: {
    backgroundColor: '#d97706',
  },
  endedButton: {
    backgroundColor: '#dc2626',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 4,
  },
  buttonSubtext: {
    fontSize: 12,
    color: '#e5e7eb',
  },
  instructions: {
    backgroundColor: '#1e40af',
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
  },
  instructionsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 8,
  },
  instructionText: {
    fontSize: 14,
    color: '#bfdbfe',
    marginBottom: 4,
  },
  note: {
    backgroundColor: '#78350f',
    padding: 16,
    borderRadius: 8,
    marginBottom: 24,
  },
  noteTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fbbf24',
    marginBottom: 8,
  },
  noteText: {
    fontSize: 13,
    color: '#fcd34d',
    lineHeight: 18,
  },
});

export default TestCallComponent;
