import React, { useState } from 'react';

function TestCallButtons() {
  const [testingCall, setTestingCall] = useState(false);

  const handleTestIncomingCall = async () => {
    try {
      setTestingCall(true);
      console.log('🧪 Testing incoming call...');
      
      const result = await window.electronAPI.simulateTestCall('incoming');
      if (result.success) {
        console.log('✅ Test incoming call simulated successfully');
      } else {
        console.error('❌ Failed to simulate test call:', result.error);
      }
    } catch (error) {
      console.error('❌ Error testing incoming call:', error);
    } finally {
      setTimeout(() => setTestingCall(false), 2000);
    }
  };

  const handleTestOutgoingCall = async () => {
    try {
      setTestingCall(true);
      console.log('🧪 Testing outgoing call...');
      
      const result = await window.electronAPI.simulateTestCall('outgoing');
      if (result.success) {
        console.log('✅ Test outgoing call simulated successfully');
      } else {
        console.error('❌ Failed to simulate test call:', result.error);
      }
    } catch (error) {
      console.error('❌ Error testing outgoing call:', error);
    } finally {
      setTimeout(() => setTestingCall(false), 2000);
    }
  };

  const handleTestCallAnswered = async () => {
    try {
      setTestingCall(true);
      console.log('🧪 Testing call answered...');
      
      const result = await window.electronAPI.simulateCallAnswered();
      if (result.success) {
        console.log('✅ Test call answered simulated successfully');
      } else {
        console.error('❌ Failed to simulate call answered:', result.error);
      }
    } catch (error) {
      console.error('❌ Error testing call answered:', error);
    } finally {
      setTimeout(() => setTestingCall(false), 2000);
    }
  };

  const handleTestCallEnded = async () => {
    try {
      setTestingCall(true);
      console.log('🧪 Testing call ended...');
      
      const result = await window.electronAPI.simulateCallEnded();
      if (result.success) {
        console.log('✅ Test call ended simulated successfully');
      } else {
        console.error('❌ Failed to simulate call ended:', result.error);
      }
    } catch (error) {
      console.error('❌ Error testing call ended:', error);
    } finally {
      setTimeout(() => setTestingCall(false), 2000);
    }
  };

  return (
    <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
      <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
        🧪 Test Call Detection
        <span className="ml-2 text-sm text-gray-400">(For Expo Go Testing)</span>
      </h3>
      
      <div className="space-y-4">
        <div className="text-sm text-gray-300 mb-4">
          Since Expo Go cannot detect real phone calls, use these buttons to test the call interface:
        </div>
        
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={handleTestIncomingCall}
            disabled={testingCall}
            className="flex items-center justify-center px-4 py-3 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white rounded-lg font-medium transition-colors"
          >
            📞 Test Incoming Call
          </button>
          
          <button
            onClick={handleTestOutgoingCall}
            disabled={testingCall}
            className="flex items-center justify-center px-4 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white rounded-lg font-medium transition-colors"
          >
            📲 Test Outgoing Call
          </button>
          
          <button
            onClick={handleTestCallAnswered}
            disabled={testingCall}
            className="flex items-center justify-center px-4 py-3 bg-yellow-600 hover:bg-yellow-700 disabled:bg-gray-600 text-white rounded-lg font-medium transition-colors"
          >
            ✅ Test Call Answered
          </button>
          
          <button
            onClick={handleTestCallEnded}
            disabled={testingCall}
            className="flex items-center justify-center px-4 py-3 bg-red-600 hover:bg-red-700 disabled:bg-gray-600 text-white rounded-lg font-medium transition-colors"
          >
            📵 Test Call Ended
          </button>
        </div>
        
        {testingCall && (
          <div className="flex items-center justify-center py-2">
            <div className="text-blue-400 text-sm">Testing...</div>
          </div>
        )}
        
        {/* <div className="mt-4 p-3 bg-gray-900 rounded border border-gray-600">
          <h4 className="text-sm font-medium text-gray-300 mb-2">💡 How to Test:</h4>
          <div className="text-xs text-gray-400 space-y-1">
            <div>1. Click "Test Incoming Call" to simulate receiving a call</div>
            <div>2. Click "Test Call Answered" to simulate answering the call</div>
            <div>3. Click "Test Call Ended" to simulate ending the call</div>
            <div>4. Check that the call interface appears and updates correctly</div>
          </div>
        </div> */}
        
        <div className="mt-3 p-3 bg-yellow-900/20 rounded border border-yellow-600/30">
          <div className="text-xs text-yellow-300">
            <strong>Note:</strong> These are test simulations. In a real device build, the EnhancedCallService will detect actual phone calls automatically.
          </div>
        </div>
      </div>
    </div>
  );
}

export default TestCallButtons;
