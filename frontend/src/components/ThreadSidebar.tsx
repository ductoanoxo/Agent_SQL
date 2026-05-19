'use client';

import React, { useState } from 'react';
import { Plus, MessageSquare, Trash2, Database, Settings, ChevronLeft, ChevronRight } from 'lucide-react';
import { Thread } from '@/types';

interface ThreadSidebarProps {
  threads: Thread[];
  activeThreadId: string | null;
  onSelectThread: (id: string) => void;
  onNewThread: () => void;
  onDeleteThread: (id: string) => void;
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
  collapsed,
  onToggleCollapse,
  connectionName,
  onConnectClick,
  onManageConnections,
}: ThreadSidebarProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  if (collapsed) {
    return (
      <aside className="thread-sidebar thread-sidebar--collapsed">
        <button className="sidebar-toggle-btn" onClick={onToggleCollapse} type="button" title="Mở sidebar">
          <ChevronRight size={16} />
        </button>
        <button className="sidebar-icon-btn" onClick={onNewThread} type="button" title="Cuộc trò chuyện mới">
          <Plus size={18} />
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
        <button className="sidebar-toggle-btn" onClick={onToggleCollapse} type="button" title="Thu gọn sidebar">
          <ChevronLeft size={16} />
        </button>
      </div>

      {/* New Thread Button */}
      <button className="new-thread-btn" onClick={onNewThread} type="button">
        <Plus size={16} />
        <span>New Thread</span>
      </button>

      {/* Thread List */}
      <div className="thread-list">
        {threads.length === 0 ? (
          <div className="thread-empty">
            <MessageSquare size={20} strokeWidth={1.5} />
            <span>Chưa có cuộc trò chuyện nào</span>
          </div>
        ) : (
          threads.map((thread) => (
            <div
              key={thread.id}
              className={`thread-item ${activeThreadId === thread.id ? 'active' : ''}`}
              onClick={() => onSelectThread(thread.id)}
              onMouseEnter={() => setHoveredId(thread.id)}
              onMouseLeave={() => setHoveredId(null)}
            >
              <MessageSquare size={14} strokeWidth={1.5} className="thread-item-icon" />
              <span className="thread-item-title">{thread.title}</span>
              {(hoveredId === thread.id || activeThreadId === thread.id) && (
                <button
                  className="thread-delete-btn"
                  onClick={(e) => { e.stopPropagation(); onDeleteThread(thread.id); }}
                  type="button"
                  title="Xóa thread"
                >
                  <Trash2 size={12} />
                </button>
              )}
            </div>
          ))
        )}
      </div>

      {/* Bottom Section */}
      <div className="sidebar-bottom">
        {/* Connection Status */}
        <button
          className={`sidebar-connection-btn ${connectionName ? 'connected' : ''}`}
          onClick={connectionName ? onManageConnections : onConnectClick}
          type="button"
        >
          <Database size={14} />
          <span className="sidebar-connection-text">
            {connectionName || 'Connect Database'}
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
