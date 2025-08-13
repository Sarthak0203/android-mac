import React, { useState, useEffect } from 'react';

function CallInterface({ call, onAnswer, onDecline, onHangup, isVisible, onClose }) {
  const [callDuration, setCallDuration] = useState(0);
  const [isAnswered, setIsAnswered] = useState(false);

  // Reset state when a new call comes in
  useEffect(() => {
    if (call && isVisible) {
      setCallDuration(0);
      setIsAnswered(false);
    }
  }, [call?.timestamp, isVisible]);

  useEffect(() => {
    let interval;
    if (isAnswered) {
      interval = setInterval(() => {
        setCallDuration(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isAnswered]);

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleAnswer = async () => {
    console.log('📞 User clicked answer - showing instruction to answer on Android device');
    setIsAnswered(true);
    // Just update UI state, actual call control happens on Android device
    if (onAnswer) {
      onAnswer(call);
    }
  };

  const handleDecline = async () => {
    console.log('📵 User clicked decline - showing instruction to decline on Android device');
    // Just close interface, actual call control happens on Android device
    if (onDecline) {
      onDecline(call);
    }
    onClose();
  };

  const handleHangup = async () => {
    console.log('📵 User clicked hangup - showing instruction to end call on Android device');
    // Just close interface, actual call control happens on Android device
    if (onHangup) {
      onHangup(call);
    }
    onClose();
  };

  if (!isVisible || !call) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-80">
      {/* Call Interface Window */}
      <div className="bg-gray-900 rounded-2xl p-8 w-96 shadow-2xl border border-gray-700">
        {/* Contact Info */}
        <div className="text-center mb-6">
          {/* Contact Avatar */}
          <div className="w-24 h-24 bg-blue-500 rounded-full mx-auto mb-4 flex items-center justify-center text-3xl">
            👤
          </div>
          
          {/* Contact Name */}
          <h2 className="text-2xl font-semibold text-white mb-1">
            {call.contactName || 'Unknown Contact'}
          </h2>
          
          {/* Phone Number */}
          <p className="text-gray-400 text-lg">
            {call.phoneNumber || 'Unknown Number'}
          </p>
          
          {/* Call Status */}
          <div className="mt-3">
            {!isAnswered ? (
              <p className="text-blue-400 text-sm animate-pulse">
                {call.callType === 'incoming' ? 'Incoming call...' : 'Calling...'}
              </p>
            ) : (
              <div className="text-green-400 text-sm space-y-1">
                <p>Call connected on phone</p>
                <p className="font-mono text-lg">{formatDuration(callDuration)}</p>
              </div>
            )}
          </div>
        </div>

        {/* Call Actions */}
        <div className="flex justify-center space-x-4">
          {!isAnswered ? (
            <>
              {/* Answer Button (for incoming calls) - shows instruction */}
              {call.callType === 'incoming' && (
                <button
                  onClick={handleAnswer}
                  className="w-16 h-16 bg-green-500 hover:bg-green-600 rounded-full flex items-center justify-center text-white text-2xl transition-colors"
                  title="Show Answer Instructions"
                >
                  📞
                </button>
              )}
              
              {/* Decline Button - shows instruction */}
              <button
                onClick={handleDecline}
                className="w-16 h-16 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center text-white text-2xl transition-colors"
                title={call.callType === 'incoming' ? 'Show Decline Instructions' : 'Show Cancel Instructions'}
              >
                📵
              </button>
            </>
          ) : (
            <>
              {/* Hangup Button - shows instruction */}
              <button
                onClick={handleHangup}
                className="w-16 h-16 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center text-white text-2xl transition-colors"
                title="Show End Call Instructions"
              >
                �
              </button>
              
              {/* Close Button */}
              <button
                onClick={onClose}
                className="w-14 h-14 bg-gray-600 hover:bg-gray-700 rounded-full flex items-center justify-center text-white text-lg transition-colors"
                title="Close Interface"
              >
                ✕
              </button>
            </>
          )}
        </div>

        {/* Additional Info */}
        <div className="mt-4 text-center">
          <p className="text-xs text-gray-500">
            {isAnswered 
              ? '📱 Call active on your Android device'
              : 'Use your Android device to answer/decline the call'
            }
          </p>
        </div>
      </div>
    </div>
  );
}

export default CallInterface;
