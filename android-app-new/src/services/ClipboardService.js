import * as Clipboard from 'expo-clipboard';
import { AppState } from 'react-native';

class ClipboardService {
  static appStateListener = null;
  static onClipboardChangeCallback = null;
  static lastClipboardContent = '';
  static isMonitoring = false;
  static pollingInterval = null;
  static focusCheckTimeout = null;
  static ignoringNextChange = false;

  static async initialize(callback) {
    this.onClipboardChangeCallback = callback;
    await this.startMonitoring();
  }

  static async startMonitoring() {
    if (this.isMonitoring) return;
    
    this.isMonitoring = true;
    
    // Get initial clipboard content
    try {
      this.lastClipboardContent = await Clipboard.getStringAsync();
    } catch (error) {
      console.error('Error getting initial clipboard content:', error);
    }
    
    // Start polling for clipboard changes using AppState
    this.appStateListener = AppState.addEventListener('change', this.handleAppStateChange.bind(this));
    
    // Start polling for clipboard changes
    this.startPolling();
  }

  static async handleAppStateChange(nextAppState) {
    if (nextAppState === 'active') {
      // AGGRESSIVE clipboard checking when app becomes active
      console.log('� App became active - AGGRESSIVE clipboard checking!');
      
      // Clear any pending focus check
      if (this.focusCheckTimeout) {
        clearTimeout(this.focusCheckTimeout);
      }
      
      // Check immediately multiple times with very short intervals
      for (let i = 0; i < 10; i++) {
        setTimeout(async () => {
          await this.checkClipboard();
        }, i * 50); // Check every 50ms for the first 500ms
      }
      
      // Continue checking aggressively for the next 2 seconds
      for (let i = 0; i < 20; i++) {
        setTimeout(async () => {
          await this.checkClipboard();
        }, 500 + (i * 100)); // Check every 100ms for 2 more seconds
      }
    }
  }

  static startPolling() {
    console.log('📋 Clipboard polling disabled in Expo Go - use manual sync instead');
    // Disable automatic polling in Expo Go as it's unreliable
    // this.pollingInterval = setInterval(async () => {
    //   await this.checkClipboard();
    // }, 50);
  }

  static async checkClipboard() {
    try {
      const currentContent = await Clipboard.getStringAsync();
      
      // Skip if we're ignoring changes (to prevent echo from our own setClipboardContent)
      if (this.ignoringNextChange) {
        return;
      }
      
      // Fast comparison - only check if content actually changed
      if (currentContent !== this.lastClipboardContent && currentContent && currentContent.trim().length > 0) {
        console.log('🔥 CLIPBOARD CHANGED DETECTED!');
        console.log('📋 New content:', currentContent.substring(0, 50) + (currentContent.length > 50 ? '...' : ''));
        
        this.lastClipboardContent = currentContent;
        this.handleClipboardChange({ content: currentContent });
      }
    } catch (error) {
      console.error('Error checking clipboard:', error);
    }
  }

  static handleClipboardChange(event) {
    if (this.onClipboardChangeCallback && event.content) {
      // Only process text content for now
      if (typeof event.content === 'string' && event.content.trim().length > 0) {
        console.log('📋 Processing clipboard change on Android:', event.content.substring(0, 50) + (event.content.length > 50 ? '...' : ''));
        console.log('📋 Callback available:', !!this.onClipboardChangeCallback);
        this.onClipboardChangeCallback(event.content);
      } else {
        console.log('📋 Clipboard content ignored (empty or invalid):', typeof event.content, event.content?.length);
      }
    } else {
      console.log('📋 Clipboard change ignored - no callback or content:', {
        hasCallback: !!this.onClipboardChangeCallback,
        hasContent: !!event.content
      });
    }
  }

  static async setClipboardContent(content) {
    try {
      // Set a flag to ignore the next change (to prevent echo)
      this.ignoringNextChange = true;
      
      await Clipboard.setStringAsync(content);
      // Update our tracking immediately to prevent echo
      this.lastClipboardContent = content;
      console.log('📋 Successfully set clipboard content:', content.substring(0, 50) + (content.length > 50 ? '...' : ''));
      
      // Clear the ignore flag after a shorter delay for faster response
      setTimeout(() => {
        this.ignoringNextChange = false;
      }, 300);
      
      return true;
    } catch (error) {
      console.error('Error setting clipboard content:', error);
      this.ignoringNextChange = false;
      return false;
    }
  }

  static async getClipboardContent() {
    try {
      return await Clipboard.getStringAsync();
    } catch (error) {
      console.error('Error getting clipboard content:', error);
      return null;
    }
  }

  static async forceCheck() {
    console.log('📋 Force checking clipboard...');
    await this.checkClipboard();
  }

  static getLastClipboardContent() {
    return this.lastClipboardContent;
  }

  static setLastClipboardContent(content) {
    this.lastClipboardContent = content;
  }

  static stopMonitoring() {
    this.isMonitoring = false;
    
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = null;
    }
    
    if (this.focusCheckTimeout) {
      clearTimeout(this.focusCheckTimeout);
      this.focusCheckTimeout = null;
    }
    
    if (this.appStateListener) {
      this.appStateListener.remove();
      this.appStateListener = null;
    }
  }

  static cleanup() {
    this.stopMonitoring();
    this.onClipboardChangeCallback = null;
    
    if (this.focusCheckTimeout) {
      clearTimeout(this.focusCheckTimeout);
      this.focusCheckTimeout = null;
    }
  }
}

export default ClipboardService;
