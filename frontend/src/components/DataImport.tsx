'use client';

import React, { useState, useEffect } from 'react';
import { createConnection, updateConnection, testConnection, deleteConnection } from '@/lib/api';

import { useToast } from '@/context/ToastContext';


interface DataImportProps {
  onImportComplete?: (data: any) => void;
  onClose?: () => void;
  initialConnection?: any;
}

export default function DataImport({ onImportComplete, onClose, initialConnection }: DataImportProps) {
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'file' | 'connection'>('connection');
  const [isDragging, setIsDragging] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(initialConnection?.id || null);
  
  // Helper to detect if it's MongoDB
  const isActuallyMongo = (conn: any) => {
    if (!conn) return false;
    const dbType = conn?.db_type || '';
    const host = conn?.host || '';
    const uri = (conn?.settings?.uri || '').toLowerCase();
    const result = dbType === 'mongodb' || host.toLowerCase().includes('mongo') || uri.startsWith('mongodb');
    return result;
  };

  const [connParams, setConnParams] = useState(() => {
    const isMongo = isActuallyMongo(initialConnection);
    const dbType = isMongo ? 'mongodb' : (initialConnection?.db_type || 'postgresql');
    return {
      name: initialConnection?.name || '',
      db_type: dbType,
      host: initialConnection?.host || '',
      port: initialConnection?.port?.toString() || (isMongo ? '27017' : '5432'),
      database_name: initialConnection?.database_name || '',
      username: initialConnection?.username || '',
      password: '',
      ssl_enabled: initialConnection?.ssl_enabled ?? true,
      uri: initialConnection?.settings?.uri || ''
    };
  });

  const [useUri, setUseUri] = useState(() => isActuallyMongo(initialConnection) || !!initialConnection?.settings?.uri);

  useEffect(() => {
    if (initialConnection) {
      console.log('[DataImport] initialConnection:', initialConnection);
      const isMongo = isActuallyMongo(initialConnection);
      console.log('[DataImport] isActuallyMongo:', isMongo);
      
      setEditId(initialConnection.id);
      
      const host = initialConnection.host || '';
      let displayUri = initialConnection.settings?.uri || '';
      if (!displayUri && isMongo && host) {
        const port = initialConnection.port || 27017;
        const user = initialConnection.username || '';
        const db = initialConnection.database_name || '';
        displayUri = `mongodb://${user}:****@${host}:${port}/${db}`;
      }

      const finalDbType = isMongo ? 'mongodb' : (initialConnection.db_type || 'postgresql');

      setConnParams({
        name: initialConnection.name || '',
        db_type: finalDbType,
        host: host,
        port: initialConnection.port?.toString() || (isMongo ? '27017' : '5432'),
        database_name: initialConnection.database_name || '',
        username: initialConnection.username || '',
        password: '', 
        ssl_enabled: initialConnection.ssl_enabled ?? true,
        uri: displayUri
      });
      
      setUseUri(isMongo || !!initialConnection.settings?.uri);
      setActiveTab('connection');
    }
 else {
      // RESET to defaults for "Add New" mode
      setEditId(null);
      setConnParams({
        name: '',
        db_type: 'postgresql',
        host: '',
        port: '5432',
        database_name: '',
        username: '',
        password: '',
        ssl_enabled: true,
        uri: ''
      });
      setUseUri(false);
      setActiveTab('connection');
    }
  }, [initialConnection]);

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

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadStatus('uploading');
    setError(null);

    try {
      // Robust URI parsing if using URI
      let finalParams = { ...connParams };
      
      if (useUri && finalParams.uri) {
        try {
          let processedUri = finalParams.uri;
          
          // Auto URL-encode username and password to handle special chars like '@'
          const protocolMatch = processedUri.match(/^([a-zA-Z+]+:\/\/)(.*)$/);
          if (protocolMatch) {
            const protocol = protocolMatch[1];
            const rest = protocolMatch[2];
            
            const pathIndexMatch = rest.match(/[\/\?]/);
            const pathIndex = pathIndexMatch ? pathIndexMatch.index : rest.length;
            
            const authAndHost = rest.substring(0, pathIndex);
            const pathAndQuery = rest.substring(pathIndex);
            
            const lastAt = authAndHost.lastIndexOf('@');
            if (lastAt !== -1) {
              const auth = authAndHost.substring(0, lastAt);
              const hostInfo = authAndHost.substring(lastAt + 1);
              
              const firstColon = auth.indexOf(':');
              if (firstColon !== -1) {
                const user = auth.substring(0, firstColon);
                const pass = auth.substring(firstColon + 1);
                
                const safeDecode = (str: string) => {
                  try { return decodeURIComponent(str); } catch(e) { return str; }
                };
                
                const encUser = encodeURIComponent(safeDecode(user));
                const encPass = encodeURIComponent(safeDecode(pass));
                
                processedUri = `${protocol}${encUser}:${encPass}@${hostInfo}${pathAndQuery}`;
              }
            }
          }

          const url = new URL(processedUri);
          finalParams.host = url.hostname;
          finalParams.port = url.port || (finalParams.db_type === 'mongodb' ? '27017' : '5432');
          
          const safeDecodeParam = (str: string) => {
            try { return decodeURIComponent(str); } catch(e) { return str; }
          };
          
          finalParams.username = safeDecodeParam(url.username);
          const parsedPassword = safeDecodeParam(url.password);
          // If password is the placeholder '****', don't use it
          finalParams.password = parsedPassword === '****' ? '' : parsedPassword;
          
          const uriDb = url.pathname.replace(/^\//, '');
          finalParams.database_name = connParams.database_name || uriDb || 'default';
          finalParams.uri = processedUri; 
        } catch (e) {
          console.warn("Could not parse URI, sending as is", e);
        }
      }

      // 1. Create or Update connection
      let response;
      const payload = {
        name: finalParams.name,
        db_type: finalParams.db_type,
        host: finalParams.host || 'unknown',
        port: parseInt(finalParams.port) || 5432,
        database_name: finalParams.database_name || 'unknown',
        username: finalParams.username || 'unknown',
        password: finalParams.password || '',
        ssl_enabled: finalParams.ssl_enabled,
        settings: { uri: finalParams.uri }
      };

      if (editId) {
        // If editing, only include password if it's not empty
        const updatePayload = { ...payload };
        if (!updatePayload.password) delete (updatePayload as any).password;
        response = await updateConnection(editId, updatePayload);
      } else {
        response = await createConnection(payload);
      }

      if (!response.success || !response.connection) {
        throw new Error(response.error || `Failed to ${editId ? 'update' : 'create'} connection`);
      }

      const connectionId = response.connection.id;

      // 2. Test connection
      const testResult = await testConnection(connectionId);
      if (!testResult.success) {
        // If it was a new connection and the test failed, delete it so it doesn't clutter the list
        if (!editId) {
          await deleteConnection(connectionId);
        }
        throw new Error(testResult.error || 'Connection test failed');
      }

      // 3. Set as active connection
      localStorage.setItem('selected_connection_id', connectionId);
      localStorage.setItem('selected_connection_name', response.connection.name);

      setUploadStatus('success');
      showToast(editId ? 'Connection updated!' : 'Successfully connected to database!', 'success');
      if (onImportComplete) onImportComplete(response.connection);
      if (onClose) onClose(); // Auto-close modal

    } catch (err: any) {
      logger.error('Import failed', err);
      setUploadStatus('error');
      setError(err.message);
      showToast(err.message || 'Failed to connect to database', 'error');
    }

  };

  return (
    <div className="data-import-overlay fade-in">
      <div className="data-import-modal">
        <div className="modal-header">
          <div className="modal-header-content">
            <div>
              <h2 className="modal-title">{editId ? 'Edit Connection' : 'Connect Data Source'}</h2>
              <p className="modal-subtitle">
                {editId ? 'Update your database connection details' : 'Import your database to start analyzing with AI'}
              </p>
            </div>
          </div>
          <button className="modal-close" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="modal-tabs">
          <button 
            className={`modal-tab ${activeTab === 'file' ? 'active' : ''}`}
            onClick={() => setActiveTab('file')}
            disabled
            title="File upload coming soon"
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
          <div className="modal-form-area">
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
                <div className="form-group full">
                  <label>Database Type</label>
                  <div className="db-type-selector">
                    {editId ? (
                      // Only show the current type in edit mode
                      isActuallyMongo(initialConnection) || connParams.db_type === 'mongodb' ? (
                        <div className="db-type-badge active">
                          <img src="https://upload.wikimedia.org/wikipedia/commons/9/93/MongoDB_Logo.svg" alt="MongoDB" />
                          MongoDB
                        </div>
                      ) : (
                        <div className="db-type-badge active">
                          <img src="https://supabase.com/favicon/favicon-32x32.png" alt="Supabase" />
                          Supabase
                        </div>
                      )
                    ) : (
                      // Show selector for new connections
                      <>
                        <button 
                          type="button" 
                          className={`db-type-btn ${connParams.db_type === 'postgresql' ? 'active' : ''}`}
                          onClick={() => {
                            setConnParams({...connParams, db_type: 'postgresql', port: '5432'});
                          }}
                        >
                          <img src="https://supabase.com/favicon/favicon-32x32.png" alt="Supabase" />
                          Supabase
                        </button>
                        <button 
                          type="button" 
                          className={`db-type-btn ${connParams.db_type === 'mongodb' ? 'active' : ''}`}
                          onClick={() => {
                            setConnParams({...connParams, db_type: 'mongodb', port: '27017'});
                            setUseUri(true);
                          }}
                        >
                          <img src="https://upload.wikimedia.org/wikipedia/commons/9/93/MongoDB_Logo.svg" alt="MongoDB" />
                          MongoDB
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="form-grid">
                  <div className="form-group full">
                    <label>Connection Nickname</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder="e.g. Production DB" 
                      value={connParams.name}
                      onChange={e => setConnParams({...connParams, name: e.target.value})}
                      required
                    />
                  </div>
                  
                  <div className="form-group full">
                    <div className="flex-between">
                      <label>Connection Method</label>
                      <button 
                        type="button" 
                        className="btn-link"
                        onClick={() => setUseUri(!useUri)}
                      >
                        {useUri ? 'Use standard form' : 'Use connection string (URI)'}
                      </button>
                    </div>
                  </div>

                  {useUri ? (
                    <>
                      <div className="form-group full">
                        <label>Connection String (URI)</label>
                        <input 
                          type="text" 
                          className="form-input" 
                          placeholder={connParams.db_type === 'mongodb' ? 'mongodb+srv://<user>:<password>@cluster.mongodb.net/test' : 'postgresql://user:password@localhost:5432/db'}
                          value={connParams.uri}
                          onChange={e => setConnParams({...connParams, uri: e.target.value})}
                          required={useUri}
                        />
                        <p className="field-hint">Your password will be encrypted before saving.</p>
                      </div>

                      <div className="form-group full">
                        <label>Database Name (Optional)</label>
                        <input 
                          type="text" 
                          className="form-input" 
                          placeholder={connParams.db_type === 'mongodb' ? 'e.g. test, book, production' : 'e.g. postgres, my_db'}
                          value={connParams.database_name}
                          onChange={e => setConnParams({...connParams, database_name: e.target.value})}
                        />
                        <p className="field-hint">Overrides the database name in the URI if provided.</p>
                      </div>
                    </>
                  ) : (
                    <>

                      <div className="form-group grow">
                        <label>Host</label>
                        <input 
                          type="text" 
                          className="form-input" 
                          placeholder="localhost" 
                          value={connParams.host}
                          onChange={e => setConnParams({...connParams, host: e.target.value})}
                          required={!useUri}
                        />
                      </div>
                      <div className="form-group width-sm">
                        <label>Port</label>
                        <input 
                          type="text" 
                          className="form-input" 
                          placeholder={connParams.db_type === 'mongodb' ? '27017' : '5432'} 
                          value={connParams.port}
                          onChange={e => setConnParams({...connParams, port: e.target.value})}
                          required={!useUri}
                        />
                      </div>
                      <div className="form-group half">
                        <label>Database Name</label>
                        <input 
                          type="text" 
                          className="form-input" 
                          placeholder="my_database"
                          value={connParams.database_name}
                          onChange={e => setConnParams({...connParams, database_name: e.target.value})}
                          required={!useUri}
                        />
                      </div>
                      <div className="form-group half">
                        <label>Username</label>
                        <input 
                          type="text" 
                          className="form-input" 
                          placeholder={connParams.db_type === 'mongodb' ? 'admin' : 'postgres'}
                          value={connParams.username}
                          onChange={e => setConnParams({...connParams, username: e.target.value})}
                          required={!useUri}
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
                          required={!useUri && !editId}
                        />
                      </div>
                    </>
                  )}
                </div>

                
                {error && <div className="form-error">{error}</div>}
                
                <div className="form-footer">
                  <div className="ssl-toggle">
                    <input 
                      type="checkbox" 
                      id="ssl" 
                      checked={connParams.ssl_enabled}
                      onChange={e => setConnParams({...connParams, ssl_enabled: e.target.checked})}
                    />
                    <label htmlFor="ssl">Use SSL connection</label>
                  </div>
                  <button type="submit" className="btn-connect" disabled={uploadStatus === 'uploading'}>
                    {uploadStatus === 'uploading' ? (
                      <><div className="spinner"></div> {editId ? 'Updating...' : 'Connecting...'}</>
                    ) : uploadStatus === 'success' ? '✓ Done' : (editId ? 'Update Connection' : 'Connect Database')}
                  </button>
                </div>
              </form>
            )}
          </div>
          
          <div className="modal-instructions-area">
            {connParams.db_type === 'mongodb' ? (
              <div className="instruction-block">
                <h4><img src="https://upload.wikimedia.org/wikipedia/commons/9/93/MongoDB_Logo.svg" alt="MongoDB" style={{height: 16}}/> MongoDB Atlas</h4>
                <p>To connect your MongoDB Atlas cluster:</p>
                <ol style={{ paddingLeft: '16px', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                  <li>Log in to <strong>MongoDB Atlas</strong></li>
                  <li>Click <strong>Connect</strong> on your cluster</li>
                  <li>Choose <strong>Drivers</strong></li>
                  <li>Copy the provided connection string</li>
                </ol>
                <p>Example URI:</p>
                <pre>mongodb+srv://&lt;username&gt;:&lt;password&gt;@cluster.mongodb.net/test</pre>
                <a href="https://www.mongodb.com/docs/atlas/tutorial/connect-to-your-cluster/" target="_blank" rel="noreferrer">View Official Guide →</a>
              </div>
            ) : (
              <div className="instruction-block">
                <h4><img src="https://supabase.com/favicon/favicon-32x32.png" alt="Supabase" style={{height: 16}}/> Supabase</h4>
                <p>To connect your Supabase project:</p>
                <ol style={{ paddingLeft: '16px', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                  <li>Go to <strong>Project Settings</strong> → <strong>Database</strong></li>
                  <li>Scroll down to <strong>Connection String</strong></li>
                  <li>Select the <strong>URI</strong> tab</li>
                  <li>Ensure you use the <strong>Session Pooler</strong> (port 5432) for IPv4 compatibility</li>
                </ol>
                <p>Example URI:</p>
                <pre>postgresql://postgres:[PASSWORD]@aws-1-ap-southeast-1.pooler.supabase.com:5432/postgres</pre>
                <a href="https://supabase.com/docs/guides/database/connecting-to-postgres" target="_blank" rel="noreferrer">View Official Guide →</a>
              </div>
            )}
          </div>
        </div>

        
        <div className="modal-footer">
          <p className="security-note">
            Your credentials are encrypted using Fernet (AES-128) and stored securely.
          </p>
        </div>
      </div>
    </div>
  );
}

const logger = {
  error: (...args: any[]) => console.error('[DataImport]', ...args)
};
