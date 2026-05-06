'use client';

import React, { useState, useCallback } from 'react';

interface DataImportProps {
  onImportComplete?: (data: any) => void;
  onClose?: () => void;
}

export default function DataImport({ onImportComplete, onClose }: DataImportProps) {
  const [activeTab, setActiveTab] = useState<'file' | 'connection'>('file');
  const [isDragging, setIsDragging] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle');
  const [fileName, setFileName] = useState<string | null>(null);

  const [connParams, setConnParams] = useState({
    host: '',
    port: '5432',
    database: '',
    user: '',
    password: '',
    ssl: true
  });

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleFileSelect = (file: File) => {
    const validExtensions = ['.sql', '.xlsx', '.csv', '.db'];
    const extension = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
    
    if (validExtensions.includes(extension)) {
      setFileName(file.name);
      simulateUpload();
    } else {
      alert('Invalid file type. Please upload .sql, .xlsx, .csv, or .db');
    }
  };

  const simulateUpload = () => {
    setUploadStatus('uploading');
    setTimeout(() => {
      setUploadStatus('success');
      if (onImportComplete) onImportComplete({ type: 'file', name: fileName });
    }, 2000);
  };

  const handleConnect = (e: React.FormEvent) => {
    e.preventDefault();
    setUploadStatus('uploading');
    setTimeout(() => {
      setUploadStatus('success');
      if (onImportComplete) onImportComplete({ type: 'connection', params: connParams });
    }, 2000);
  };

  return (
    <div className="data-import-overlay fade-in">
      <div className="data-import-modal">
        <div className="modal-header">
            <div>
              <h2 className="modal-title">Connect Data Source</h2>
              <p className="modal-subtitle">Import your database to start analyzing with AI</p>
            </div>
          </div>
          <button className="modal-close" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="modal-tabs">
          <button 
            className={`modal-tab ${activeTab === 'file' ? 'active' : ''}`}
            onClick={() => setActiveTab('file')}
          >
            Upload File
          </button>
          <button 
            className={`modal-tab ${activeTab === 'connection' ? 'active' : ''}`}
            onClick={() => setActiveTab('connection')}
          >
            Database Connection
          </button>
        </div>

        <div className="modal-content">
          {activeTab === 'file' ? (
            <div 
              className={`upload-zone ${isDragging ? 'dragging' : ''} ${uploadStatus === 'success' ? 'success' : ''}`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <input 
                type="file" 
                id="file-upload" 
                className="hidden-input" 
                onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
                accept=".sql,.xlsx,.csv,.db"
              />
              
              {uploadStatus === 'idle' || uploadStatus === 'uploading' ? (
                <label htmlFor="file-upload" className="upload-label">
                  <div className="upload-icon-container">
                    {uploadStatus === 'uploading' && (
                      <div className="spinner-large"></div>
                    )}
                  </div>
                  <div className="upload-text">
                    {uploadStatus === 'uploading' ? 'Uploading your data...' : (
                      <>
                        <strong>Click to upload</strong> or drag and drop
                        <span>SQL, XLSX, CSV, or SQLite DB</span>
                      </>
                    )}
                  </div>
                </label>
              ) : uploadStatus === 'success' ? (
                <div className="upload-success">
                  <h3>Successfully Connected!</h3>
                  <p>{fileName} has been parsed and indexed.</p>
                  <button className="btn-finish" onClick={onClose}>Continue to Dashboard</button>
                </div>
              ) : null}
            </div>
          ) : (
            <form className="connection-form" onSubmit={handleConnect}>
              <div className="form-grid">
                <div className="form-group full">
                  <label>Database Type</label>
                  <select className="form-input">
                    <option>PostgreSQL</option>
                    <option>MySQL</option>
                    <option>SQL Server</option>
                    <option>Oracle</option>
                  </select>
                </div>
                <div className="form-group grow">
                  <label>Host</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="localhost" 
                    value={connParams.host}
                    onChange={e => setConnParams({...connParams, host: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group width-sm">
                  <label>Port</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="5432" 
                    value={connParams.port}
                    onChange={e => setConnParams({...connParams, port: e.target.value})}
                  />
                </div>
                <div className="form-group half">
                  <label>Database Name</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="my_database"
                    value={connParams.database}
                    onChange={e => setConnParams({...connParams, database: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group half">
                  <label>Username</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="postgres"
                    value={connParams.user}
                    onChange={e => setConnParams({...connParams, user: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group full">
                  <label>Password</label>
                  <input 
                    type="password" 
                    className="form-input" 
                    placeholder="••••••••"
                    value={connParams.password}
                    onChange={e => setConnParams({...connParams, password: e.target.value})}
                    required
                  />
                </div>
              </div>
              
              <div className="form-footer">
                <div className="ssl-toggle">
                  <input 
                    type="checkbox" 
                    id="ssl" 
                    checked={connParams.ssl}
                    onChange={e => setConnParams({...connParams, ssl: e.target.checked})}
                  />
                  <label htmlFor="ssl">Use SSL connection</label>
                </div>
                <button type="submit" className="btn-connect" disabled={uploadStatus === 'uploading'}>
                  {uploadStatus === 'uploading' ? (
                    <><div className="spinner"></div> Connecting...</>
                  ) : 'Connect Database'}
                </button>
              </div>
            </form>
          )}
        </div>
        
        <div className="modal-footer">
          <p className="security-note">
            Your credentials are encrypted and never stored on our servers.
          </p>
        </div>
      </div>
    </div>
  );
}
