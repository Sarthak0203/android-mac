import CryptoJS from 'crypto-js';
import * as ExpoCrypto from 'expo-crypto';
import { Buffer } from 'buffer';

class EncryptionService {
  static async generateSecretKey() {
    // 32 bytes = 256 bits
    const randomBytes = await ExpoCrypto.getRandomBytesAsync(32);
    return Buffer.from(randomBytes).toString('hex');
  }

  static async generateRandomBytes(length = 32) {
    const randomBytes = await ExpoCrypto.getRandomBytesAsync(length);
    return Buffer.from(randomBytes).toString('hex');
  }

  static encrypt(plaintext, secretKey) {
    try {
      const encrypted = CryptoJS.AES.encrypt(plaintext, secretKey).toString();
      return encrypted;
    } catch (error) {
      console.error('Encryption error:', error);
      throw error;
    }
  }

  static decrypt(ciphertext, secretKey) {
    try {
      const bytes = CryptoJS.AES.decrypt(ciphertext, secretKey);
      const decrypted = bytes.toString(CryptoJS.enc.Utf8);
      
      if (!decrypted) {
        throw new Error('Decryption failed - invalid key or corrupted data');
      }
      
      return decrypted;
    } catch (error) {
      console.error('Decryption error:', error);
      throw error;
    }
  }

  static hashString(input) {
    return CryptoJS.SHA256(input).toString();
  }

  static generateHMAC(message, secretKey) {
    return CryptoJS.HmacSHA256(message, secretKey).toString();
  }

  static verifyHMAC(message, hmac, secretKey) {
    const expectedHmac = this.generateHMAC(message, secretKey);
    return expectedHmac === hmac;
  }

  static encryptWithIntegrity(plaintext, secretKey) {
    try {
      const encrypted = this.encrypt(plaintext, secretKey);
      const hmac = this.generateHMAC(encrypted, secretKey);
      
      return {
        encrypted,
        hmac,
        timestamp: Date.now(),
      };
    } catch (error) {
      console.error('Encryption with integrity error:', error);
      throw error;
    }
  }

  static decryptWithIntegrity(encryptedData, secretKey) {
    try {
      const { encrypted, hmac, timestamp } = encryptedData;
      
      // Verify HMAC for integrity
      if (!this.verifyHMAC(encrypted, hmac, secretKey)) {
        throw new Error('HMAC verification failed - data may be corrupted');
      }
      
      // Check timestamp (optional - prevent replay attacks)
      const now = Date.now();
      const maxAge = 5 * 60 * 1000; // 5 minutes
      
      if (now - timestamp > maxAge) {
        throw new Error('Message too old - possible replay attack');
      }
      
      return this.decrypt(encrypted, secretKey);
    } catch (error) {
      console.error('Decryption with integrity error:', error);
      throw error;
    }
  }

  static isValidKey(key) {
    return key && typeof key === 'string' && key.length >= 16;
  }

  static deriveKeyFromPassword(password, salt) {
    return CryptoJS.PBKDF2(password, salt, {
      keySize: 256/32,
      iterations: 10000,
    }).toString();
  }
}

export default EncryptionService;
