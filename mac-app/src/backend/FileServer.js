const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const os = require('os');

class FileServer {
  constructor() {
    this.app = express();
    this.server = null;
    this.running = false;
    this.downloadFolder = path.join(os.homedir(), 'Downloads', 'Android-Bridge');
  }

  setupMiddleware() {
    // Enable CORS for local network
    this.app.use(cors({
      origin: true,
      credentials: true,
    }));

    // Parse JSON bodies
    this.app.use(express.json());

    // Setup download folder
    this.ensureDownloadFolder();

    // Configure multer for file uploads
    const storage = multer.diskStorage({
      destination: (req, file, cb) => {
        cb(null, this.downloadFolder);
      },
      filename: (req, file, cb) => {
        // Generate unique filename with timestamp
        const timestamp = Date.now();
        const ext = path.extname(file.originalname);
        const name = path.basename(file.originalname, ext);
        const uniqueName = `${name}_${timestamp}${ext}`;
        cb(null, uniqueName);
      }
    });

    this.upload = multer({
      storage,
      limits: {
        fileSize: 10000 * 1024 * 1024, // 100MB limit
      },
      fileFilter: (req, file, cb) => {
        // Allow all file types for now
        cb(null, true);
      }
    });
  }

  setupRoutes() {
    // Health check endpoint
    this.app.get('/health', (req, res) => {
      res.json({
        status: 'ok',
        timestamp: Date.now(),
        downloadFolder: this.downloadFolder,
      });
    });

    // File upload endpoint
    this.app.post('/upload', this.upload.single('file'), (req, res) => {
      try {
        if (!req.file) {
          return res.status(400).json({
            success: false,
            error: 'No file provided',
          });
        }

        const metadata = req.body.metadata ? JSON.parse(req.body.metadata) : {};
        
        const fileInfo = {
          success: true,
          filename: req.file.filename,
          originalName: req.file.originalname,
          size: req.file.size,
          path: req.file.path,
          uploadedAt: new Date().toISOString(),
          metadata,
        };

        console.log('File received:', fileInfo);

        // Log the transfer
        this.logFileTransfer(fileInfo);

        res.json(fileInfo);
      } catch (error) {
        console.error('File upload error:', error);
        res.status(500).json({
          success: false,
          error: error.message,
        });
      }
    });

    // Multiple file upload endpoint
    this.app.post('/upload-multiple', this.upload.array('files', 10), (req, res) => {
      try {
        if (!req.files || req.files.length === 0) {
          return res.status(400).json({
            success: false,
            error: 'No files provided',
          });
        }

        const files = req.files.map(file => ({
          filename: file.filename,
          originalName: file.originalname,
          size: file.size,
          path: file.path,
        }));

        res.json({
          success: true,
          files,
          uploadedAt: new Date().toISOString(),
        });
      } catch (error) {
        console.error('Multiple file upload error:', error);
        res.status(500).json({
          success: false,
          error: error.message,
        });
      }
    });

    // List uploaded files endpoint
    this.app.get('/files', (req, res) => {
      try {
        const files = fs.readdirSync(this.downloadFolder).map(filename => {
          const filePath = path.join(this.downloadFolder, filename);
          const stats = fs.statSync(filePath);
          
          return {
            filename,
            size: stats.size,
            createdAt: stats.birthtime,
            modifiedAt: stats.mtime,
          };
        });

        res.json({
          success: true,
          files,
          downloadFolder: this.downloadFolder,
        });
      } catch (error) {
        console.error('Error listing files:', error);
        res.status(500).json({
          success: false,
          error: error.message,
        });
      }
    });

    // Download file endpoint
    this.app.get('/download/:filename', (req, res) => {
      try {
        const filename = req.params.filename;
        const filePath = path.join(this.downloadFolder, filename);

        if (!fs.existsSync(filePath)) {
          return res.status(404).json({
            success: false,
            error: 'File not found',
          });
        }

        res.download(filePath, filename);
      } catch (error) {
        console.error('Error downloading file:', error);
        res.status(500).json({
          success: false,
          error: error.message,
        });
      }
    });

    // Error handling middleware
    this.app.use((error, req, res, next) => {
      console.error('Express error:', error);
      
      if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({
            success: false,
            error: 'File too large (max 100MB)',
          });
        }
      }

      res.status(500).json({
        success: false,
        error: 'Internal server error',
      });
    });
  }

  ensureDownloadFolder() {
    if (!fs.existsSync(this.downloadFolder)) {
      fs.mkdirSync(this.downloadFolder, { recursive: true });
      console.log(`Created download folder: ${this.downloadFolder}`);
    }
  }

  logFileTransfer(fileInfo) {
    const logEntry = {
      timestamp: new Date().toISOString(),
      filename: fileInfo.filename,
      originalName: fileInfo.originalName,
      size: fileInfo.size,
      metadata: fileInfo.metadata,
    };

    const logFile = path.join(this.downloadFolder, 'transfer_log.json');
    
    try {
      let logs = [];
      if (fs.existsSync(logFile)) {
        const logData = fs.readFileSync(logFile, 'utf8');
        logs = JSON.parse(logData);
      }
      
      logs.push(logEntry);
      
      // Keep only last 100 entries
      if (logs.length > 100) {
        logs = logs.slice(-100);
      }
      
      fs.writeFileSync(logFile, JSON.stringify(logs, null, 2));
    } catch (error) {
      console.error('Error writing transfer log:', error);
    }
  }

  async start(port = 3001) {
    return new Promise((resolve, reject) => {
      try {
        this.setupMiddleware();
        this.setupRoutes();

        this.server = this.app.listen(port, '0.0.0.0', () => {
          this.running = true;
          console.log(`File server started on port ${port}`);
          console.log(`Download folder: ${this.downloadFolder}`);
          resolve();
        });

        this.server.on('error', (error) => {
          reject(error);
        });

      } catch (error) {
        reject(error);
      }
    });
  }

  isRunning() {
    return this.running;
  }

  setDownloadFolder(folder) {
    this.downloadFolder = folder;
    this.ensureDownloadFolder();
  }

  getDownloadFolder() {
    return this.downloadFolder;
  }

  stop() {
    if (this.server) {
      this.server.close();
      this.server = null;
    }
    this.running = false;
    console.log('File server stopped');
  }
}

module.exports = FileServer;
