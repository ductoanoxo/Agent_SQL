'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Plus, MessageSquare, Trash2, Database, Settings, ChevronLeft, ChevronRight,
  MoreHorizontal, Pencil, Check, X, AlertTriangle, Upload
} from 'lucide-react';
import { Thread } from '@/types';

interface ThreadSidebarProps {
  threads: Thread[];
  activeThreadId: string | null;
  onSelectThread: (id: string) => void;
  onNewThread: () => void;
  onDeleteThread: (id: string) => void;
  onRenameThread: (id: string, newTitle: string) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  connectionName?: string | null;
  onConnectClick?: () => void;
  onManageConnections?: () => void;
}

export default function ThreadSidebar({
  threads,
  activeThreadId,
  onSelectThread,
  onNewThread,
  onDeleteThread,
  onRenameThread,
  collapsed,
  onToggleCollapse,
  connectionName,
  onConnectClick,
  onManageConnections,
}: ThreadSidebarProps) {
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const editInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingId && editInputRef.current) editInputRef.current.focus();
  }, [editingId]);

  const startRename = (thread: Thread) => {
    setEditingId(thread.id);
    setEditValue(thread.title);
    setMenuOpenId(null);
  };

  const commitRename = (id: string) => {
    const trimmed = editValue.trim();
    if (trimmed) onRenameThread(id, trimmed);
    setEditingId(null);
    setEditValue('');
  };

  const requestDelete = (id: string) => {
    setMenuOpenId(null);
    setConfirmDeleteId(id);
  };

  const confirmDelete = (id: string) => {
    onDeleteThread(id);
    setConfirmDeleteId(null);
  };

  // Close menu on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('.thread-menu-root')) {
        setMenuOpenId(null);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  if (collapsed) {
    return (
      <aside className="thread-sidebar thread-sidebar--collapsed">
        <button className="sidebar-toggle-btn" onClick={onToggleCollapse} type="button" title="Mở sidebar">
          <ChevronRight size={16} />
        </button>
        <button className="sidebar-icon-btn" onClick={onNewThread} type="button" title="Cuộc trò chuyện mới">
          <Plus size={18} />
        </button>
        <button className="sidebar-icon-btn" onClick={onManageConnections} type="button" title="Kết nối dữ liệu">
          <Database size={18} />
        </button>
      </aside>
    );
  }

  return (
    <aside className="thread-sidebar">
      {/* Header */}
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
            </svg>
          </div>
          <span className="sidebar-logo-text">Data Bridge</span>
        </div>
        <button className="sidebar-toggle-btn" onClick={onToggleCollapse} type="button" title="Thu gọn">
          <ChevronLeft size={16} />
        </button>
      </div>

      {/* New Thread */}
      <button className="new-thread-btn" onClick={onNewThread} type="button">
        <Plus size={16} />
        <span>New Thread</span>
      </button>

      {/* Thread List */}
      <div className="thread-list">
        {threads.length === 0 ? (
          <div className="thread-empty">
            <MessageSquare size={20} strokeWidth={1.5} />
            <span>Chưa có cuộc trò chuyện</span>
          </div>
        ) : (
          threads.map((thread) => (
            <div key={thread.id}>
              {/* Delete Confirm Dialog */}
              {confirmDeleteId === thread.id && (
                <div className="thread-delete-confirm">
                  <AlertTriangle size={13} style={{ color: '#f87171', flexShrink: 0 }} />
                  <span>Xóa thread này?</span>
                  <button className="thread-confirm-yes" onClick={() => confirmDelete(thread.id)} type="button">Xóa</button>
                  <button className="thread-confirm-no" onClick={() => setConfirmDeleteId(null)} type="button">Hủy</button>
                </div>
              )}

              <div
                className={`thread-item ${activeThreadId === thread.id ? 'active' : ''} ${confirmDeleteId === thread.id ? 'deleting' : ''}`}
                onClick={() => { if (editingId !== thread.id && !confirmDeleteId) onSelectThread(thread.id); }}
              >
                <MessageSquare size={14} strokeWidth={1.5} className="thread-item-icon" />

                {/* Rename input or title */}
                {editingId === thread.id ? (
                  <input
                    ref={editInputRef}
                    className="thread-rename-input"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitRename(thread.id);
                      if (e.key === 'Escape') setEditingId(null);
                    }}
                    onClick={(e) => e.stopPropagation()}
                  />
                ) : (
                  <span className="thread-item-title" title={thread.title}>{thread.title}</span>
                )}

                {/* Rename confirm/cancel buttons */}
                {editingId === thread.id ? (
                  <div className="thread-rename-actions" onClick={(e) => e.stopPropagation()}>
                    <button className="thread-rename-save" onClick={() => commitRename(thread.id)} type="button"><Check size={11} /></button>
                    <button className="thread-rename-cancel" onClick={() => setEditingId(null)} type="button"><X size={11} /></button>
                  </div>
                ) : (
                  /* 3-dot menu */
                  <div className="thread-menu-root" onClick={(e) => e.stopPropagation()}>
                    <button
                      className="thread-menu-btn"
                      onClick={(e) => { e.stopPropagation(); setMenuOpenId(menuOpenId === thread.id ? null : thread.id); }}
                      type="button"
                    >
                      <MoreHorizontal size={13} />
                    </button>
                    {menuOpenId === thread.id && (
                      <div className="thread-menu-dropdown">
                        <button className="thread-menu-item" onClick={() => startRename(thread)} type="button">
                          <Pencil size={13} /> Rename
                        </button>
                        <button className="thread-menu-item thread-menu-item--danger" onClick={() => requestDelete(thread.id)} type="button">
                          <Trash2 size={13} /> Delete
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Bottom */}
      <div className="sidebar-bottom">
        {/* Import Data */}
        <button className="sidebar-bottom-btn sidebar-bottom-btn--primary" onClick={onConnectClick} type="button">
          <Upload size={14} />
          <span>Import Data</span>
        </button>

        {/* Connection Status */}
        <button
          className={`sidebar-connection-btn ${connectionName ? 'connected' : ''}`}
          onClick={onManageConnections}
          type="button"
        >
          <Database size={14} />
          <span className="sidebar-connection-text">
            {connectionName || 'No connection'}
          </span>
          {connectionName && <span className="sidebar-connection-dot" />}
        </button>

        <button className="sidebar-bottom-btn" onClick={onManageConnections} type="button">
          <Settings size={14} />
          <span>Manage Connections</span>
        </button>
      </div>
    </aside>
  );
}
