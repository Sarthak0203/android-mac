/**
 * Mac Audio Service for Call Audio Routing
 * 
 * This service handles audio routing from Android calls to Mac speakers/microphone
 * to enable seamless call management like Apple's ecosystem.
 */

const { app, ipcMain } = require('electron');
const WebSocket = require('ws');
const dgram = require('dgram');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

class MacAudioService {
  constructor() {
    this.isEnabled = false;
    this.audioProcess = null;
    this.audioSocket = null;
    this.audioPort = 8081;
    this.androidIP = null;
    this.audioQuality = 'medium'; // low, medium, high
    this.volume = 0.8;
    this.isReceiving = false;
    this.isMuted = false;
    this.audioBuffer = [];
    this.sampleRate = 44100;
  }

  /**
   * Initialize audio service
   */
  async initialize() {
    console.log('🔊 Initializing Mac Audio Service...');
    
    try {
      this.setupIPCHandlers();
      await this.setupAudioReceiver();
      
      console.log('🔊 Mac Audio Service initialized successfully');
      return { success: true };
    } catch (error) {
      console.error('🔊 Audio service initialization failed:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Setup IPC handlers for renderer communication
   */
  setupIPCHandlers() {
    ipcMain.handle('audio-enable', async (event, androidIP) => {
      return await this.enableAudioRouting(androidIP);
    });

    ipcMain.handle('audio-disable', async () => {
      return await this.disableAudioRouting();
    });

    ipcMain.handle('audio-set-volume', async (event, volume) => {
      return this.setVolume(volume);
    });

    ipcMain.handle('audio-set-quality', async (event, quality) => {
      return this.setAudioQuality(quality);
    });

    ipcMain.handle('audio-toggle-mute', async () => {
      return this.toggleMute();
    });

    ipcMain.handle('audio-get-status', async () => {
      return this.getAudioStatus();
    });
  }

  /**
   * Setup UDP audio receiver
   */
  async setupAudioReceiver() {
    return new Promise((resolve, reject) => {
      try {
        this.audioSocket = dgram.createSocket('udp4');
        
        this.audioSocket.on('listening', () => {
          const address = this.audioSocket.address();
          console.log(`🔊 Audio receiver listening on ${address.address}:${address.port}`);
          resolve();
        });

        this.audioSocket.on('message', (msg, rinfo) => {
          this.handleAudioData(msg, rinfo);
        });

        this.audioSocket.on('error', (err) => {
          console.error('🔊 Audio socket error:', err);
          reject(err);
        });

        this.audioSocket.bind(this.audioPort);
        
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Enable audio routing from Android
   */
  async enableAudioRouting(androidIP) {
    console.log('🔊 Enabling audio routing from Android:', androidIP);
    
    try {
      this.androidIP = androidIP;
      this.isEnabled = true;
      this.isReceiving = true;
      
      // Start audio playback process
      await this.startAudioPlayback();
      
      // Start microphone capture and send to Android
      await this.startMicrophoneCapture();
      
      // Send audio routing request to Android
      this.sendAudioRoutingRequest();
      
      return { 
        success: true, 
        port: this.audioPort,
        message: 'Audio routing enabled' 
      };
      
    } catch (error) {
      console.error('🔊 Audio routing enable failed:', error);
      this.isEnabled = false;
      this.isReceiving = false;
      return { success: false, error: error.message };
    }
  }

  /**
   * Disable audio routing
   */
  async disableAudioRouting() {
    console.log('🔊 Disabling audio routing');
    
    try {
      this.isEnabled = false;
      this.isReceiving = false;
      this.androidIP = null;
      
      // Stop audio processes
      this.stopAudioPlayback();
      this.stopMicrophoneCapture();
      
      return { success: true, message: 'Audio routing disabled' };
      
    } catch (error) {
      console.error('🔊 Audio routing disable failed:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Start audio playback using system audio
   */
  async startAudioPlayback() {
    try {
      // Use SoX (if available) or afplay for audio playback
      const audioCommand = this.getAudioPlaybackCommand();
      
      if (audioCommand) {
        this.audioProcess = spawn(audioCommand.command, audioCommand.args, {
          stdio: ['pipe', 'ignore', 'ignore']
        });
        
        this.audioProcess.on('error', (error) => {
          console.error('🔊 Audio playback process error:', error);
        });
        
        console.log('🔊 Audio playback process started');
      } else {
        console.warn('🔊 No suitable audio playback command found');
      }
      
    } catch (error) {
      console.error('🔊 Audio playback start failed:', error);
      throw error;
    }
  }

  /**
   * Stop audio playback
   */
  stopAudioPlayback() {
    if (this.audioProcess) {
      this.audioProcess.kill();
      this.audioProcess = null;
      console.log('🔊 Audio playback stopped');
    }
  }

  /**
   * Start microphone capture
   */
  async startMicrophoneCapture() {
    try {
      // Use SoX or similar for microphone capture
      const micCommand = this.getMicrophoneCaptureCommand();
      
      if (micCommand) {
        this.micProcess = spawn(micCommand.command, micCommand.args, {
          stdio: ['ignore', 'pipe', 'ignore']
        });
        
        this.micProcess.stdout.on('data', (data) => {
          this.sendAudioToAndroid(data);
        });
        
        this.micProcess.on('error', (error) => {
          console.error('🔊 Microphone capture error:', error);
        });
        
        console.log('🔊 Microphone capture started');
      } else {
        console.warn('🔊 No suitable microphone capture command found');
      }
      
    } catch (error) {
      console.error('🔊 Microphone capture start failed:', error);
      throw error;
    }
  }

  /**
   * Stop microphone capture
   */
  stopMicrophoneCapture() {
    if (this.micProcess) {
      this.micProcess.kill();
      this.micProcess = null;
      console.log('🔊 Microphone capture stopped');
    }
  }

  /**
   * Handle incoming audio data from Android
   */
  handleAudioData(data, rinfo) {
    if (!this.isEnabled || !this.isReceiving || this.isMuted) {
      return;
    }

    try {
      // Apply volume adjustment
      const adjustedData = this.adjustVolume(data);
      
      // Send to audio playback process
      if (this.audioProcess && this.audioProcess.stdin.writable) {
        this.audioProcess.stdin.write(adjustedData);
      }
      
      // Buffer audio for processing if needed
      this.audioBuffer.push(adjustedData);
      
      // Keep buffer size manageable
      if (this.audioBuffer.length > 100) {
        this.audioBuffer.shift();
      }
      
    } catch (error) {
      console.error('🔊 Audio data handling error:', error);
    }
  }

  /**
   * Send audio data to Android
   */
  sendAudioToAndroid(audioData) {
    if (!this.isEnabled || !this.androidIP) {
      return;
    }

    try {
      // Send audio data to Android via UDP
      const androidPort = 8082; // Port for Android audio receiver
      
      this.audioSocket.send(audioData, androidPort, this.androidIP, (error) => {
        if (error) {
          console.error('🔊 Send audio to Android failed:', error);
        }
      });
      
    } catch (error) {
      console.error('🔊 Send audio error:', error);
    }
  }

  /**
   * Send audio routing request to Android
   */
  sendAudioRoutingRequest() {
    // This would be sent via WebSocket to request Android to route audio
    if (this.androidIP) {
      console.log('🔊 Sending audio routing request to Android');
      // Implementation would depend on WebSocket service integration
    }
  }

  /**
   * Get audio playback command based on available tools
   */
  getAudioPlaybackCommand() {
    // Check for available audio tools
    if (this.commandExists('sox')) {
      return {
        command: 'sox',
        args: ['-t', 'raw', '-r', this.sampleRate.toString(), '-e', 'signed', '-b', '16', '-c', '1', '-', '-d']
      };
    } else if (this.commandExists('afplay')) {
      return {
        command: 'afplay',
        args: ['-']
      };
    } else {
      console.warn('🔊 No suitable audio playback tool found');
      return null;
    }
  }

  /**
   * Get microphone capture command
   */
  getMicrophoneCaptureCommand() {
    if (this.commandExists('sox')) {
      return {
        command: 'sox',
        args: ['-d', '-t', 'raw', '-r', this.sampleRate.toString(), '-e', 'signed', '-b', '16', '-c', '1', '-']
      };
    } else {
      console.warn('🔊 No suitable microphone capture tool found');
      return null;
    }
  }

  /**
   * Check if command exists
   */
  commandExists(command) {
    try {
      require('child_process').execSync(`which ${command}`, { stdio: 'ignore' });
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Adjust audio volume
   */
  adjustVolume(audioData) {
    if (this.volume === 1.0) {
      return audioData;
    }

    // Simple volume adjustment for 16-bit audio
    const buffer = Buffer.from(audioData);
    for (let i = 0; i < buffer.length; i += 2) {
      const sample = buffer.readInt16LE(i);
      const adjustedSample = Math.round(sample * this.volume);
      buffer.writeInt16LE(Math.max(-32768, Math.min(32767, adjustedSample)), i);
    }
    
    return buffer;
  }

  /**
   * Set audio volume
   */
  setVolume(volume) {
    this.volume = Math.max(0, Math.min(1, volume));
    console.log('🔊 Volume set to:', this.volume);
    return { success: true, volume: this.volume };
  }

  /**
   * Set audio quality
   */
  setAudioQuality(quality) {
    const qualities = {
      'low': 22050,
      'medium': 44100,
      'high': 48000
    };
    
    if (qualities[quality]) {
      this.audioQuality = quality;
      this.sampleRate = qualities[quality];
      console.log('🔊 Audio quality set to:', quality, 'Sample rate:', this.sampleRate);
      return { success: true, quality: this.audioQuality, sampleRate: this.sampleRate };
    }
    
    return { success: false, error: 'Invalid quality setting' };
  }

  /**
   * Toggle mute
   */
  toggleMute() {
    this.isMuted = !this.isMuted;
    console.log('🔊 Audio muted:', this.isMuted);
    return { success: true, muted: this.isMuted };
  }

  /**
   * Get audio status
   */
  getAudioStatus() {
    return {
      enabled: this.isEnabled,
      receiving: this.isReceiving,
      muted: this.isMuted,
      volume: this.volume,
      quality: this.audioQuality,
      sampleRate: this.sampleRate,
      androidIP: this.androidIP,
      port: this.audioPort
    };
  }

  /**
   * Install audio dependencies (optional)
   */
  async installAudioDependencies() {
    console.log('🔊 Checking for audio dependencies...');
    
    // Check if SoX is available
    if (!this.commandExists('sox')) {
      console.log('🔊 SoX not found. Audio quality may be limited.');
      console.log('🔊 Install SoX for better audio support: brew install sox');
    }
    
    return { success: true };
  }

  /**
   * Cleanup audio service
   */
  cleanup() {
    console.log('🔊 Cleaning up Mac Audio Service...');
    
    this.disableAudioRouting();
    
    if (this.audioSocket) {
      this.audioSocket.close();
      this.audioSocket = null;
    }
    
    this.audioBuffer = [];
  }
}

module.exports = MacAudioService;
