import React, { useState, useRef, useEffect } from 'react';
import Webcam from 'react-webcam';
import jsQR from 'jsqr';

function QRScanner({ onQRScan, connectionStatus }) {
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [manualKey, setManualKey] = useState('05e80875c9760217b6fcb0984ad43462cf82287391eb3791314af5e93a18760e');
  const [manualIP, setManualIP] = useState('10.180.30.163');
  const webcamRef = useRef(null);
  const canvasRef = useRef(null);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (scanning) {
      startScanning();
    } else {
      stopScanning();
    }

    return () => stopScanning();
  }, [scanning]);

  const startScanning = () => {
    if (intervalRef.current) return;
    
    intervalRef.current = setInterval(() => {
      captureAndScan();
    }, 100);
  };

  const stopScanning = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const captureAndScan = () => {
    const webcam = webcamRef.current;
    const canvas = canvasRef.current;
    
    if (!webcam || !canvas || !webcam.video) {
      console.log('Missing webcam or canvas references');
      return;
    }

    const video = webcam.video;
    if (video.readyState !== video.HAVE_ENOUGH_DATA) {
      console.log('Video not ready, readyState:', video.readyState);
      return;
    }

    try {
      const context = canvas.getContext('2d');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height);
      
      if (code) {
        console.log('QR Code found:', code.data);
        handleQRCodeDetected(code.data);
      }
    } catch (error) {
      console.error('Error during QR scanning:', error);
      setError(`Scanning error: ${error.message}`);
    }
  };

  const handleQRCodeDetected = async (qrData) => {
    setScanning(false);
    setError('');
    setSuccess('');
    
    console.log('QR Code detected:', qrData);
    
    try {
      // Add a processing message
      setSuccess('Processing QR code...');
      
      const result = await onQRScan(qrData);
      
      console.log('QR processing result:', result);
      
      if (result && result.success) {
        setSuccess(result.message || 'Successfully processed QR code!');
        setTimeout(() => setSuccess(''), 8000);
      } else {
        const errorMsg = result?.error || 'Failed to process QR code';
        console.error('QR processing failed:', errorMsg);
        setError(errorMsg);
        setTimeout(() => setError(''), 10000);
      }
    } catch (err) {
      console.error('Error processing QR code:', err);
      const errorMsg = err?.message || err?.toString() || 'Unknown QR processing error';
      setError(`Error processing QR code: ${errorMsg}`);
      setTimeout(() => setError(''), 10000);
    }
  };

  const handleManualConnect = async () => {
    if (!manualIP || !manualKey) {
      setError('Please enter both IP address and secret key');
      setTimeout(() => setError(''), 5000);
      return;
    }

    setError('');
    setSuccess('');
    
    try {
      // Add a connecting message
      setSuccess('Registering Android device...');
      
      const qrData = JSON.stringify({
        ip: manualIP.trim(),
        key: manualKey.trim(),
        port: 8080,
      });
      
      console.log('Manual connect attempt:', { ip: manualIP.trim(), key: manualKey.trim() });
      
      const result = await onQRScan(qrData);
      
      console.log('Connection result:', result);
      
      if (result && result.success) {
        setSuccess(result.message || 'Successfully registered Android device!');
        setManualIP('');
        setManualKey('');
        setTimeout(() => setSuccess(''), 8000);
      } else {
        const errorMsg = result?.error || 'Unknown error occurred';
        console.error('Connection failed with error:', errorMsg);
        setError(`Registration failed: ${errorMsg}`);
        setTimeout(() => setError(''), 10000);
      }
    } catch (err) {
      console.error('Error during manual connect:', err);
      const errorMsg = err?.message || err?.toString() || 'Unknown connection error';
      setError(`Error registering device: ${errorMsg}`);
      setTimeout(() => setError(''), 10000);
    }
  };

  const toggleScanning = async () => {
    if (!scanning) {
      // Check camera permissions before starting
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        stream.getTracks().forEach(track => track.stop()); // Stop the test stream
        setScanning(true);
        setError('');
        setSuccess('');
      } catch (err) {
        console.error('Camera permission error:', err);
        if (err.name === 'NotAllowedError') {
          setError('Camera access denied. Please allow camera access in your browser settings.');
        } else if (err.name === 'NotFoundError') {
          setError('No camera found. Please connect a camera and try again.');
        } else {
          setError(`Camera error: ${err.message}`);
        }
        setTimeout(() => setError(''), 10000);
      }
    } else {
      setScanning(false);
      setError('');
      setSuccess('');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
        <h1 className="text-2xl font-bold text-white mb-2">Device Connection</h1>
        <p className="text-gray-400">
          This Mac is running a WebSocket server on port 8080. Android devices can scan the QR code from the Dashboard or connect manually using the details below.
        </p>
      </div>

      {/* Connection Status */}
      {connectionStatus.connectedDevice && (
        <div className="bg-blue-800 border border-blue-700 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="status-indicator status-connected" />
              <div>
                <span className="text-blue-100 font-medium block">
                  Android device registered: {connectionStatus.connectedDevice.ip}
                </span>
                <span className="text-blue-200 text-sm">
                  Waiting for device to connect to WebSocket server...
                </span>
              </div>
            </div>
            <button
              onClick={() => {
                // Add disconnect functionality if onDisconnect prop is passed
                if (window.location.pathname === '/') {
                  // Navigate to home and trigger disconnect there
                  window.location.href = '/';
                }
              }}
              className="text-blue-200 hover:text-white text-sm underline"
            >
              Clear Registration
            </button>
          </div>
        </div>
      )}

      {/* Error and Success Messages */}
      {error && (
        <div className="bg-red-800 border border-red-700 rounded-lg p-4">
          <div className="flex items-center space-x-2">
            <span className="text-2xl">❌</span>
            <span className="text-red-100">{error}</span>
          </div>
        </div>
      )}

      {success && (
        <div className="bg-green-800 border border-green-700 rounded-lg p-4">
          <div className="flex items-center space-x-2">
            <span className="text-2xl">✅</span>
            <span className="text-green-100">{success}</span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* QR Scanner */}
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <h2 className="text-xl font-semibold text-white mb-4">QR Code Scanner</h2>
          
          <div className="space-y-4">
            <div className="relative bg-black rounded-lg overflow-hidden">
              {scanning ? (
                <div className="relative">
                  <Webcam
                    ref={webcamRef}
                    audio={false}
                    screenshotFormat="image/jpeg"
                    videoConstraints={{
                      width: 640,
                      height: 480,
                      facingMode: 'user'
                    }}
                    className="w-full h-64 object-cover"
                    onUserMediaError={(error) => {
                      console.error('Webcam error:', error);
                      setError('Camera error: ' + error.message);
                      setScanning(false);
                    }}
                  />
                  
                  {/* Scanning overlay */}
                  <div className="absolute inset-0 border-2 border-blue-500 border-dashed rounded-lg animate-pulse">
                    <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-white bg-black bg-opacity-50 px-3 py-1 rounded">
                      Scanning for QR code...
                    </div>
                  </div>
                </div>
              ) : (
                <div className="w-full h-64 flex items-center justify-center text-gray-400">
                  <div className="text-center">
                    <div className="text-4xl mb-2">📷</div>
                    <p>Camera disabled</p>
                    <p className="text-sm">Click "Start Scanning" to begin</p>
                  </div>
                </div>
              )}
            </div>
            
            <canvas ref={canvasRef} className="hidden" />
            
            <button
              onClick={toggleScanning}
              className={`w-full py-3 px-4 rounded-lg font-medium transition-colors duration-200 ${
                scanning
                  ? 'bg-red-600 hover:bg-red-700 text-white'
                  : 'bg-blue-600 hover:bg-blue-700 text-white'
              }`}
            >
              {scanning ? 'Stop Scanning' : 'Start Scanning'}
            </button>
          </div>
        </div>

        {/* Manual Connection */}
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <h2 className="text-xl font-semibold text-white mb-4">Enter Android Device Info</h2>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Android Device IP Address
              </label>
              <input
                type="text"
                value={manualIP}
                onChange={(e) => setManualIP(e.target.value)}
                placeholder="192.168.1.100"
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <p className="text-xs text-gray-400 mt-1">
                IP address of the Android device (for reference only)
              </p>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Secret Key
              </label>
              <input
                type="text"
                value={manualKey}
                onChange={(e) => setManualKey(e.target.value)}
                placeholder="Enter the secret key from Android app"
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <p className="text-xs text-gray-400 mt-1">
                Authentication key from the Android app
              </p>
            </div>
            
            <button
              onClick={handleManualConnect}
              disabled={!manualIP || !manualKey}
              className="w-full py-3 px-4 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-colors duration-200"
            >
              Register Android Device
            </button>
          </div>
        </div>
      </div>

      {/* Instructions */}
      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
        <h2 className="text-xl font-semibold text-white mb-4">Setup Instructions</h2>
        
        <div className="space-y-4">
          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0 w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-bold">
              1
            </div>
            <div>
              <h3 className="font-medium text-white">Install Android App</h3>
              <p className="text-gray-400 text-sm">
                Download and install the Android-Mac Bridge app on your Android device
              </p>
            </div>
          </div>
          
          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0 w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-bold">
              2
            </div>
            <div>
              <h3 className="font-medium text-white">Connect to Same Network</h3>
              <p className="text-gray-400 text-sm">
                Ensure both devices are connected to the same WiFi network
              </p>
            </div>
          </div>
          
          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0 w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-bold">
              3
            </div>
            <div>
              <h3 className="font-medium text-white">Scan QR Code</h3>
              <p className="text-gray-400 text-sm">
                Open the Android app and scan the QR code it displays, or enter connection details manually
              </p>
            </div>
          </div>
          
          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0 w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-bold">
              4
            </div>
            <div>
              <h3 className="font-medium text-white">Start Syncing</h3>
              <p className="text-gray-400 text-sm">
                Once connected, notifications, files, and clipboard content will sync automatically
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default QRScanner;
