class FileTransferService {
  static async sendFile(fileInfo, macIP, filePort = 3002) {
    try {
      console.log('Starting file transfer...');
      console.log('File details:', fileInfo);
      
      // First, let's test if the server is reachable
      const healthUrl = `http://${macIP}:${filePort}/health`;
      console.log('Testing server connectivity:', healthUrl);
      
      try {
        const healthResponse = await fetch(healthUrl, {
          method: 'GET',
          timeout: 10000,
        });
        console.log('Health check response:', healthResponse.status);
        if (!healthResponse.ok) {
          throw new Error(`Server not responding. Status: ${healthResponse.status}`);
        }
      } catch (healthError) {
        console.error('Health check failed:', healthError);
        throw new Error(`Cannot reach file server at ${macIP}:${filePort}. Make sure the Mac app is running.`);
      }

      const formData = new FormData();
      
      // Prepare file object for React Native
      const fileObject = {
        uri: fileInfo.uri,
        type: fileInfo.mimeType || fileInfo.type || 'application/octet-stream',
        name: fileInfo.name,
      };
      
      console.log('Prepared file object:', fileObject);
      
      // Add file to form data
      formData.append('file', fileObject);
      
      // Add metadata
      const metadata = {
        originalName: fileInfo.name,
        size: fileInfo.size,
        type: fileObject.type,
        timestamp: Date.now(),
      };
      
      formData.append('metadata', JSON.stringify(metadata));
      console.log('Added metadata:', metadata);

      const uploadUrl = `http://${macIP}:${filePort}/upload`;
      console.log('Uploading file to:', uploadUrl);

      const response = await fetch(uploadUrl, {
        method: 'POST',
        body: formData,
        // Don't set Content-Type header - let React Native handle it automatically
        timeout: 60000, // 60 second timeout
      });

      console.log('Response status:', response.status);
      console.log('Response ok:', response.ok);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Server error response:', errorText);
        throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
      }

      const result = await response.json();
      console.log('File transfer successful:', result);
      
      return result;
    } catch (error) {
      console.error('File transfer error:', error);
      throw error;
    }
  }

  static async sendMultipleFiles(files, macIP, filePort = 3002, onProgress) {
    const results = [];
    
    for (let i = 0; i < files.length; i++) {
      try {
        const result = await this.sendFile(files[i], macIP, filePort);
        results.push(result);
        
        if (onProgress) {
          onProgress(i + 1, files.length);
        }
      } catch (error) {
        console.error(`Failed to send file ${files[i].name}:`, error);
        results.push({ error: error.message, file: files[i].name });
      }
    }
    
    return results;
  }

  static validateFileSize(fileInfo, maxSizeMB = 100) {
    const maxSizeBytes = maxSizeMB * 1024 * 1024;
    return fileInfo.size <= maxSizeBytes;
  }

  static validateFileType(fileInfo, allowedTypes = null) {
    if (!allowedTypes) {
      return true; // Allow all types if no restriction
    }
    
    return allowedTypes.some(type => fileInfo.type?.includes(type));
  }

  static formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}

export default FileTransferService;
