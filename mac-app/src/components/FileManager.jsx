import React, { useState, useEffect } from 'react';

function FileManager({ settings }) {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedFiles, setSelectedFiles] = useState(new Set());
  const [sortBy, setSortBy] = useState('newest');
  const [viewMode, setViewMode] = useState('list'); // 'list' or 'grid'

  useEffect(() => {
    loadFiles();
  }, []);

  const loadFiles = async () => {
    try {
      setLoading(true);
      setError('');
      
      const response = await fetch('http://localhost:3002/files');
      const data = await response.json();
      
      if (data.success) {
        setFiles(data.files);
      } else {
        setError('Failed to load files');
      }
    } catch (err) {
      setError('Error connecting to file server');
    } finally {
      setLoading(false);
    }
  };

  const sortFiles = (files, sortBy) => {
    return [...files].sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.createdAt) - new Date(a.createdAt);
        case 'oldest':
          return new Date(a.createdAt) - new Date(b.createdAt);
        case 'name':
          return a.filename.localeCompare(b.filename);
        case 'size':
          return b.size - a.size;
        default:
          return new Date(b.createdAt) - new Date(a.createdAt);
      }
    });
  };

  const sortedFiles = sortFiles(files, sortBy);

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (filename) => {
    const ext = filename.split('.').pop().toLowerCase();
    const iconMap = {
      // Images
      jpg: '🖼️', jpeg: '🖼️', png: '🖼️', gif: '🖼️', bmp: '🖼️', svg: '🖼️',
      // Documents
      pdf: '📄', doc: '📝', docx: '📝', txt: '📝', rtf: '📝',
      // Spreadsheets
      xls: '📊', xlsx: '📊', csv: '📊',
      // Presentations
      ppt: '📊', pptx: '📊',
      // Audio
      mp3: '🎵', wav: '🎵', flac: '🎵', aac: '🎵',
      // Video
      mp4: '🎬', avi: '🎬', mov: '🎬', mkv: '🎬',
      // Archive
      zip: '📦', rar: '📦', '7z': '📦', tar: '📦',
      // Code
      js: '📝', jsx: '📝', ts: '📝', tsx: '📝', html: '📝', css: '📝',
      // Default
      default: '📄'
    };
    return iconMap[ext] || iconMap.default;
  };

  const handleFileSelect = (filename) => {
    const newSelected = new Set(selectedFiles);
    if (newSelected.has(filename)) {
      newSelected.delete(filename);
    } else {
      newSelected.add(filename);
    }
    setSelectedFiles(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedFiles.size === files.length) {
      setSelectedFiles(new Set());
    } else {
      setSelectedFiles(new Set(files.map(f => f.filename)));
    }
  };

  const downloadFile = (filename) => {
    const url = `http://localhost:3002/download/${encodeURIComponent(filename)}`;
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const openFile = async (filename) => {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.openFile(filename);
        if (!result.success) {
          console.error('Failed to open file:', result.error);
        }
      } else {
        console.log('electronAPI not available');
      }
    } catch (error) {
      console.error('Error opening file:', error);
    }
  };

  const openInFinder = async () => {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.openDownloadFolder();
        if (!result.success) {
          console.error('Failed to open folder:', result.error);
        }
      } else {
        console.log('electronAPI not available');
      }
    } catch (error) {
      console.error('Error opening folder:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin text-4xl mb-4">⏳</div>
          <p className="text-gray-400">Loading files...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-white">File Manager</h1>
            <p className="text-gray-400">
              {files.length} file{files.length !== 1 ? 's' : ''} received
              {selectedFiles.size > 0 && ` (${selectedFiles.size} selected)`}
            </p>
          </div>
          
          <div className="flex items-center space-x-2">
            <div className={`status-indicator ${
              settings.fileTransfer ? 'status-connected' : 'status-disconnected'
            }`} />
            <span className="text-sm text-gray-300">
              Transfer {settings.fileTransfer ? 'Enabled' : 'Disabled'}
            </span>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={loadFiles}
              className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm transition-colors duration-200"
            >
              🔄 Refresh
            </button>
            
            <button
              onClick={openInFinder}
              className="px-3 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg text-sm transition-colors duration-200"
            >
              📁 Open Folder
            </button>
            
            {selectedFiles.size > 0 && (
              <button
                onClick={() => {
                  selectedFiles.forEach(filename => downloadFile(filename));
                  setSelectedFiles(new Set());
                }}
                className="px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm transition-colors duration-200"
              >
                ⬇️ Download Selected
              </button>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="name">Name (A-Z)</option>
              <option value="size">Size (Large to Small)</option>
            </select>
            
            <div className="flex border border-gray-600 rounded-lg overflow-hidden">
              <button
                onClick={() => setViewMode('list')}
                className={`px-3 py-2 text-sm ${
                  viewMode === 'list'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                📋 List
              </button>
              <button
                onClick={() => setViewMode('grid')}
                className={`px-3 py-2 text-sm ${
                  viewMode === 'grid'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                ⊞ Grid
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-800 border border-red-700 rounded-lg p-4">
          <div className="flex items-center space-x-2">
            <span className="text-2xl">❌</span>
            <span className="text-red-100">{error}</span>
          </div>
        </div>
      )}

      {/* Files List/Grid */}
      {files.length === 0 ? (
        <div className="bg-gray-800 rounded-lg p-8 border border-gray-700 text-center">
          <div className="text-4xl mb-4">📁</div>
          <h3 className="text-lg font-medium text-white mb-2">No files received yet</h3>
          <p className="text-gray-400">
            Files sent from your Android device will appear here
          </p>
        </div>
      ) : (
        <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
          {/* Table Header (List View) */}
          {viewMode === 'list' && (
            <div className="bg-gray-700 px-6 py-3 border-b border-gray-600">
              <div className="flex items-center space-x-4">
                <input
                  type="checkbox"
                  checked={selectedFiles.size === files.length && files.length > 0}
                  onChange={handleSelectAll}
                  className="rounded border-gray-500 text-blue-600 focus:ring-blue-500 focus:ring-offset-gray-800"
                />
                <div className="flex-1 grid grid-cols-12 gap-4 text-sm font-medium text-gray-300">
                  <div className="col-span-5">Name</div>
                  <div className="col-span-2">Size</div>
                  <div className="col-span-3">Date</div>
                  <div className="col-span-2">Actions</div>
                </div>
              </div>
            </div>
          )}

          {/* Files */}
          <div className={viewMode === 'list' ? 'divide-y divide-gray-600' : 'p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4'}>
            {sortedFiles.map((file, index) => (
              viewMode === 'list' ? (
                <FileListItem
                  key={file.filename}
                  file={file}
                  isSelected={selectedFiles.has(file.filename)}
                  onSelect={() => handleFileSelect(file.filename)}
                  onDownload={() => downloadFile(file.filename)}
                  onOpen={() => openFile(file.filename)}
                  getFileIcon={getFileIcon}
                  formatFileSize={formatFileSize}
                />
              ) : (
                <FileGridItem
                  key={file.filename}
                  file={file}
                  isSelected={selectedFiles.has(file.filename)}
                  onSelect={() => handleFileSelect(file.filename)}
                  onDownload={() => downloadFile(file.filename)}
                  onOpen={() => openFile(file.filename)}
                  getFileIcon={getFileIcon}
                  formatFileSize={formatFileSize}
                />
              )
            ))}
          </div>
        </div>
      )}

      {/* Storage Info */}
      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
        <h2 className="text-lg font-semibold text-white mb-4">Storage Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-400">
              {files.length}
            </div>
            <div className="text-sm text-gray-400">Total Files</div>
          </div>
          
          <div className="text-center">
            <div className="text-2xl font-bold text-green-400">
              {formatFileSize(files.reduce((total, file) => total + file.size, 0))}
            </div>
            <div className="text-sm text-gray-400">Total Size</div>
          </div>
          
          <div className="text-center">
            <div className="text-2xl font-bold text-purple-400">
              {files.filter(f => {
                const today = new Date().toDateString();
                return new Date(f.createdAt).toDateString() === today;
              }).length}
            </div>
            <div className="text-sm text-gray-400">Today</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function FileListItem({ file, isSelected, onSelect, onDownload, onOpen, getFileIcon, formatFileSize }) {
  return (
    <div className="px-6 py-3 hover:bg-gray-700 transition-colors duration-200">
      <div className="flex items-center space-x-4">
        <input
          type="checkbox"
          checked={isSelected}
          onChange={onSelect}
          className="rounded border-gray-500 text-blue-600 focus:ring-blue-500 focus:ring-offset-gray-800"
        />
        
        <div className="flex-1 grid grid-cols-12 gap-4 items-center">
          <div className="col-span-5 flex items-center space-x-3 min-w-0">
            <span className="text-2xl">{getFileIcon(file.filename)}</span>
            <span className="text-white truncate" title={file.filename}>
              {file.filename}
            </span>
          </div>
          
          <div className="col-span-2 text-gray-400 text-sm">
            {formatFileSize(file.size)}
          </div>
          
          <div className="col-span-3 text-gray-400 text-sm">
            {new Date(file.createdAt).toLocaleDateString()}
          </div>
          
          <div className="col-span-2 flex space-x-2">
            <button
              onClick={onOpen}
              className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white text-sm rounded transition-colors duration-200"
            >
              Open
            </button>
            <button
              onClick={onDownload}
              className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded transition-colors duration-200"
            >
              Download
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function FileGridItem({ file, isSelected, onSelect, onDownload, onOpen, getFileIcon, formatFileSize }) {
  return (
    <div className="bg-gray-700 rounded-lg p-4 hover:bg-gray-600 transition-colors duration-200 relative">
      <input
        type="checkbox"
        checked={isSelected}
        onChange={onSelect}
        className="absolute top-2 right-2 rounded border-gray-500 text-blue-600 focus:ring-blue-500 focus:ring-offset-gray-700"
      />
      
      <div className="text-center">
        <div className="text-4xl mb-2">{getFileIcon(file.filename)}</div>
        <h3 className="text-white text-sm font-medium truncate mb-1" title={file.filename}>
          {file.filename}
        </h3>
        <p className="text-gray-400 text-xs mb-2">{formatFileSize(file.size)}</p>
        <p className="text-gray-400 text-xs mb-3">
          {new Date(file.createdAt).toLocaleDateString()}
        </p>
        <div className="space-y-2">
          <button
            onClick={onOpen}
            className="w-full px-3 py-1 bg-green-600 hover:bg-green-700 text-white text-sm rounded transition-colors duration-200"
          >
            Open
          </button>
          <button
            onClick={onDownload}
            className="w-full px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded transition-colors duration-200"
          >
            Download
          </button>
        </div>
      </div>
    </div>
  );
}

export default FileManager;
