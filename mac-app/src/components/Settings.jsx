import React, { useState } from 'react';

function Settings({ settings, onSettingsChange, connectionStatus }) {
  const [localSettings, setLocalSettings] = useState(settings);
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState('');

  const handleSettingChange = (key, value) => {
    setLocalSettings(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveStatus('');
    
    try {
      const result = await onSettingsChange(localSettings);
      if (result.success) {
        setSaveStatus('Settings saved successfully!');
        setTimeout(() => setSaveStatus(''), 3000);
      } else {
        setSaveStatus('Failed to save settings');
      }
    } catch (error) {
      setSaveStatus('Error saving settings');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setLocalSettings(settings);
    setSaveStatus('');
  };

  const selectFolder = () => {
    // This would need to be implemented in the main process
    console.log('Folder selection would be implemented via IPC');
  };

  const hasChanges = JSON.stringify(localSettings) !== JSON.stringify(settings);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
        <h1 className="text-2xl font-bold text-white mb-2">Settings</h1>
        <p className="text-gray-400">
          Configure your Android-Mac Bridge preferences
        </p>
        
        {saveStatus && (
          <div className={`mt-4 p-3 rounded-lg ${
            saveStatus.includes('success') 
              ? 'bg-green-800 border border-green-700 text-green-100'
              : 'bg-red-800 border border-red-700 text-red-100'
          }`}>
            {saveStatus}
          </div>
        )}
      </div>

      {/* Sync Settings */}
      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
        <h2 className="text-xl font-semibold text-white mb-4">Sync Features</h2>
        
        <div className="space-y-4">
          <SettingToggle
            title="Notification Sync"
            description="Receive notifications from your Android device"
            enabled={localSettings.notifications}
            onChange={(value) => handleSettingChange('notifications', value)}
            icon="🔔"
          />
          
          <SettingToggle
            title="Clipboard Sync"
            description="Automatically sync clipboard content between devices"
            enabled={localSettings.clipboard}
            onChange={(value) => handleSettingChange('clipboard', value)}
            icon="📋"
          />
          
          <SettingToggle
            title="File Transfer"
            description="Allow receiving files from your Android device"
            enabled={localSettings.fileTransfer}
            onChange={(value) => handleSettingChange('fileTransfer', value)}
            icon="📁"
          />
        </div>
      </div>

      {/* File Settings */}
      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
        <h2 className="text-xl font-semibold text-white mb-4">File Transfer Settings</h2>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Download Folder
            </label>
            <div className="flex space-x-2">
              <input
                type="text"
                value={localSettings.downloadFolder}
                onChange={(e) => handleSettingChange('downloadFolder', e.target.value)}
                className="flex-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Select download folder..."
              />
              <button
                onClick={selectFolder}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors duration-200"
              >
                Browse
              </button>
            </div>
            <p className="text-xs text-gray-400 mt-1">
              Files received from your Android device will be saved here
            </p>
          </div>
        </div>
      </div>

      {/* Connection Information */}
      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
        <h2 className="text-xl font-semibold text-white mb-4">Connection Status</h2>
        
        <div className="space-y-3">
          <ConnectionStatusItem
            label="WebSocket Server"
            status={connectionStatus.webSocket}
            details={`Handles real-time communication (Port ${connectionStatus.ports?.webSocket || 8080})`}
          />
          
          <ConnectionStatusItem
            label="File Transfer Server"
            status={connectionStatus.fileServer}
            details={`Handles file uploads (Port ${connectionStatus.ports?.fileServer || 3002})`}
          />
          
          <ConnectionStatusItem
            label="Connected Device"
            status={!!connectionStatus.connectedDevice}
            details={connectionStatus.connectedDevice 
              ? `Device at ${connectionStatus.connectedDevice.ip}`
              : "No device connected"
            }
          />
        </div>

        {connectionStatus.connectedDevice&& console.log("Secret key: ", connectionStatus.connectedDevice.key)}
        
        {connectionStatus.connectedDevice && (

          <div className="mt-4 p-3 bg-gray-700 rounded-lg">
            <h3 className="font-medium text-white mb-2">Device Information</h3>
            <div className="text-sm text-gray-300 space-y-1">
              <div>IP Address: {connectionStatus.connectedDevice.ip}</div>
              <div>Port: {connectionStatus.connectedDevice.port}</div>
              <div>Secret Key: {connectionStatus.connectedDevice.key}</div>
            </div>
          </div>
        )}
      </div>

      {/* Security Information */}
      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
        <h2 className="text-xl font-semibold text-white mb-4">Security & Privacy</h2>
        
        <div className="space-y-4">
          <div className="flex items-start space-x-3">
            <div className="text-2xl">🔒</div>
            <div>
              <h3 className="font-medium text-white">Local Network Only</h3>
              <p className="text-sm text-gray-400">
                All communication happens only on your local network. No data is sent to external servers.
              </p>
            </div>
          </div>
          
          <div className="flex items-start space-x-3">
            <div className="text-2xl">🔐</div>
            <div>
              <h3 className="font-medium text-white">End-to-End Encryption</h3>
              <p className="text-sm text-gray-400">
                All messages and files are encrypted using AES encryption with your unique secret key.
              </p>
            </div>
          </div>
          
          <div className="flex items-start space-x-3">
            <div className="text-2xl">🏠</div>
            <div>
              <h3 className="font-medium text-white">Local Storage</h3>
              <p className="text-sm text-gray-400">
                All data is stored locally on your devices. No cloud storage or external dependencies.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Advanced Settings */}
      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
        <h2 className="text-xl font-semibold text-white mb-4">Advanced</h2>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between p-3 bg-gray-700 rounded-lg">
            <div>
              <h3 className="font-medium text-white">Debug Mode</h3>
              <p className="text-sm text-gray-400">Enable detailed logging for troubleshooting</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                className="sr-only peer"
                checked={false}
                onChange={() => {}}
              />
              <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>
          
          <div className="flex items-center justify-between p-3 bg-gray-700 rounded-lg">
            <div>
              <h3 className="font-medium text-white">Auto-connect</h3>
              <p className="text-sm text-gray-400">Automatically connect to previously paired devices</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                className="sr-only peer"
                checked={true}
                onChange={() => {}}
              />
              <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>
        </div>
      </div>

      {/* Save/Reset Buttons */}
      {hasChanges && (
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <div className="flex items-center justify-between">
            <p className="text-gray-400">You have unsaved changes</p>
            <div className="flex space-x-3">
              <button
                onClick={handleReset}
                disabled={saving}
                className="px-4 py-2 bg-gray-600 hover:bg-gray-700 disabled:opacity-50 text-white rounded-lg transition-colors duration-200"
              >
                Reset
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg transition-colors duration-200 flex items-center space-x-2"
              >
                {saving && <div className="animate-spin text-sm">⏳</div>}
                <span>Save Changes</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SettingToggle({ title, description, enabled, onChange, icon }) {
  return (
    <div className="flex items-center justify-between p-4 bg-gray-700 rounded-lg">
      <div className="flex items-center space-x-3">
        <div className="text-2xl">{icon}</div>
        <div>
          <h3 className="font-medium text-white">{title}</h3>
          <p className="text-sm text-gray-400">{description}</p>
        </div>
      </div>
      
      <label className="relative inline-flex items-center cursor-pointer">
        <input
          type="checkbox"
          className="sr-only peer"
          checked={enabled}
          onChange={(e) => onChange(e.target.checked)}
        />
        <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
      </label>
    </div>
  );
}

function ConnectionStatusItem({ label, status, details }) {
  return (
    <div className="flex items-center justify-between p-3 bg-gray-700 rounded-lg">
      <div className="flex items-center space-x-3">
        <div className={`status-indicator ${
          status ? 'status-connected' : 'status-disconnected'
        }`} />
        <div>
          <span className="text-white font-medium">{label}</span>
          <p className="text-sm text-gray-400">{details}</p>
        </div>
      </div>
      
      <span className={`text-sm font-medium ${
        status ? 'text-green-400' : 'text-red-400'
      }`}>
        {status ? 'Active' : 'Inactive'}
      </span>
    </div>
  );
}

export default Settings;
