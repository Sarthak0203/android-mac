/**
 * App Configuration for Android-Mac Bridge
 * 
 * This file contains configuration settings and feature flags
 * based on the current runtime environment.
 */

import { Platform, NativeModules } from 'react-native';

// Check for native modules availability
const hasNativeTelecomManager = () => {
  try {
    return !!NativeModules.TelecomManager;
  } catch {
    return false;
  }
};

const hasNativeCallManager = () => {
  try {
    return !!NativeModules.CallManager;
  } catch {
    return false;
  }
};

// Runtime environment detection
const isExpoGo = () => {
  try {
    // Check for Expo Go specific environment variables
    return !!(
      global.__expo || 
      global.expo || 
      (typeof window !== 'undefined' && window.expo) ||
      (global.navigator && global.navigator.product === 'ReactNative' && !hasNativeTelecomManager())
    );
  } catch {
    return true; // Default to Expo Go if uncertain
  }
};

const isDevelopmentBuild = () => {
  return hasNativeTelecomManager() || hasNativeCallManager();
};

export const AppConfig = {
  // Environment info
  platform: Platform.OS,
  isExpoGo: isExpoGo(),
  isDevelopmentBuild: isDevelopmentBuild(),
  
  // Feature capabilities
  features: {
    // Call features
    canMakeDirectCalls: isDevelopmentBuild(),
    canAnswerCalls: isDevelopmentBuild(),
    canRejectCalls: isDevelopmentBuild(),
    canDetectCallState: isDevelopmentBuild(),
    
    // Fallback features (available in Expo Go)
    canOpenDialer: true,
    canDetectBasicCallEvents: Platform.OS === 'android',
    
    // File transfer
    canTransferFiles: true,
    
    // Notifications
    canSendNotifications: true,
    canReceiveNotifications: true,
    
    // Clipboard
    canAccessClipboard: true,
    
    // Camera/QR
    canScanQR: true,
    
    // Network
    canCreateWebSocket: true,
    canCreateFileServer: true
  },
  
  // User-friendly messages
  messages: {
    callLimitation: 'Full call control requires a development build. You can still open the phone dialer.',
    expoGoInfo: 'Some features are limited in Expo Go. For full functionality, use a development build.',
    developmentBuildInfo: 'All features are available in development build mode.'
  },
  
  // Get current capabilities summary
  getCapabilitiesSummary() {
    return {
      environment: this.isDevelopmentBuild ? 'Development Build' : (this.isExpoGo ? 'Expo Go' : 'Standalone'),
      callFeatures: this.features.canMakeDirectCalls ? 'Full' : 'Limited (Dialer only)',
      allFeaturesAvailable: this.isDevelopmentBuild
    };
  }
};

// Log current configuration on app start
console.log('📱 App Configuration:', AppConfig.getCapabilitiesSummary());

export default AppConfig;
