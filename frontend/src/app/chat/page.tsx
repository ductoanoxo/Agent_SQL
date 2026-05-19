'use client';

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import '../chat.css';

import ThreadSidebar from '@/components/ThreadSidebar';
import ThreadMessageComponent from '@/components/ThreadMessage';
import ChatInput from '@/components/ChatInput';
import DataImport from '@/components/DataImport';
import ConnectionSidebar from '@/components/ConnectionSidebar';
import ShareConnectionModal from '@/components/ShareConnectionModal';
import DatabasePreview from '@/components/DatabasePreview';
import OptimizationModal from '@/components/OptimizationModal';

import {
  askQuestion, getActiveConnection, listConnections,
  activateConnection, deleteConnection, suggestQuestions,
  optimizeQuery, getConnectionSchema, SavedConnection
} from '@/lib/api';
import { AskResponse, Thread, ThreadMessage, ChatTurn } from '@/types';
import { createClient } from '@/lib/supabase';
import { useToast } from '@/context/ToastContext';
import { useLang } from '@/context/LanguageContext';
import { Sparkles, Eye, Globe, LogOut, Menu } from 'lucide-react';

const MAX_HISTORY_TURNS = 5;

function genId() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36); }

function createNewThread(title = 'New Thread'): Thread {
  const now = new Date().toISOString();
  return { id: genId(), title, messages: [], createdAt: now, updatedAt: now };
}

function getUserThreadKey(userId: string) { return `chatThreads_${userId}`; }

export default function ChatPage() {
  const router = useRouter();
  const supabase = createClient();
  const { showToast } = useToast();
  const { t, lang, setLang } = useLang();

  // Auth
  const [user, setUser] = useState<any>(null);
  const [authReady, setAuthReady] = useState(false);
  const userRef = useRef<any>(null);

  // Threads (user-specific)
  const [threads, setThreads] = useState<Thread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Connections
  const [activeConnection, setActiveConnection] = useState<SavedConnection | null>(null);
  const [connections, setConnections] = useState<SavedConnection[]>([]);
  const [showImport, setShowImport] = useState(false);
  const [showConnections, setShowConnections] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [shareConnectionId, setShareConnectionId] = useState<string | null>(null);

  // Suggestions
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([]);
  const [suggestLoading, setSuggestLoading] = useState(false);

  // Optimization
  const [showOptimizeModal, setShowOptimizeModal] = useState(false);
  const [optimizeResult, setOptimizeResult] = useState<any>(null);
  const [optimizeLoading, setOptimizeLoading] = useState(false);

  const chatHistoryRef = useRef<ChatTurn[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const activeThread = threads.find((t) => t.id === activeThreadId) || null;

  // ── 1. Auth guard — redirect to /login if not authenticated ──
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      const u = session?.user ?? null;
      if (!u) { router.replace('/login'); return; }
      setUser(u);
      userRef.current = u;
      setAuthReady(true);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      const u = session?.user ?? null;
      if (!u) { router.replace('/login'); return; }
      setUser(u);
      userRef.current = u;
      setAuthReady(true);
    });
    return () => subscription.unsubscribe();
  }, [router, supabase.auth]);

  // ── 2. Load user-specific threads from localStorage ──
  useEffect(() => {
    if (!authReady || !user) return;
    const key = getUserThreadKey(user.id);
    try {
      const saved = localStorage.getItem(key);
      if (saved) {
        const parsed: Thread[] = JSON.parse(saved);
        if (parsed.length > 0) { setThreads(parsed); setActiveThreadId(parsed[0].id); return; }
      }
    } catch {}
    const first = createNewThread();
    setThreads([first]);
    setActiveThreadId(first.id);
  }, [authReady, user]);

  // ── 3. Persist threads per user ──
  useEffect(() => {
    if (!user || threads.length === 0) return;
    try { localStorage.setItem(getUserThreadKey(user.id), JSON.stringify(threads)); } catch {}
  }, [threads, user]);

  // ── 4. Load user-specific active connection ──
  useEffect(() => {
    if (!user) return;
    const key = `activeConnection_${user.id}`;
    try { const s = localStorage.getItem(key); if (s) setActiveConnection(JSON.parse(s)); } catch {}
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const key = `activeConnection_${user.id}`;
    try { localStorage.setItem(key, JSON.stringify(activeConnection)); } catch {}
  }, [activeConnection, user]);

  // ── 5. Connections ──
  const fetchAllConnections = useCallback(async () => {
    try { const r = await listConnections(); if (r.success) setConnections(r.connections); } catch {}
  }, []);
  useEffect(() => { if (authReady && user) fetchAllConnections(); }, [authReady, user, fetchAllConnections]);

  // ── 6. Build multi-turn history ref from active thread ──
  useEffect(() => {
    if (!activeThread) { chatHistoryRef.current = []; return; }
    const turns: ChatTurn[] = [];
    for (const msg of activeThread.messages) {
      if (msg.role === 'user') turns.push({ user_query: msg.content, sql_generated: '' });
      else if (msg.role === 'assistant' && msg.response?.sql_query && turns.length > 0) {
        turns[turns.length - 1].sql_generated = msg.response.sql_query;
      }
    }
    chatHistoryRef.current = turns.slice(-MAX_HISTORY_TURNS);
  }, [activeThread]);

  // ── 7. Suggestions ──
  useEffect(() => {
    if (!activeConnection) { setSuggestedQuestions([]); return; }
    let cancelled = false;
    (async () => {
      setSuggestLoading(true);
      try {
        const schema = await getConnectionSchema();
        if (cancelled || !schema.success || !schema.schema) return;
        const res = await suggestQuestions(schema.schema, schema.db_type || 'postgresql');
        if (!cancelled && res.success) setSuggestedQuestions(res.questions);
      } catch {} finally { if (!cancelled) setSuggestLoading(false); }
    })();
    return () => { cancelled = true; };
  }, [activeConnection?.id]);

  // ── 8. Auto-scroll ──
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeThread?.messages?.length]);

  // ── Thread CRUD ──
  const handleNewThread = useCallback(() => {
    const t = createNewThread();
    setThreads((prev) => [t, ...prev]);
    setActiveThreadId(t.id);
  }, []);

  const handleDeleteThread = useCallback((id: string) => {
    setThreads((prev) => {
      const next = prev.filter((t) => t.id !== id);
      if (next.length === 0) {
        const fresh = createNewThread();
        setActiveThreadId(fresh.id);
        return [fresh];
      }
      if (id === activeThreadId) setActiveThreadId(next[0].id);
      return next;
    });
  }, [activeThreadId]);

  const handleRenameThread = useCallback((id: string, newTitle: string) => {
    setThreads((prev) => prev.map((t) => t.id === id ? { ...t, title: newTitle } : t));
  }, []);

  // ── Submit question ──
  const handleSubmit = useCallback(async (query: string) => {
    const currentUser = userRef.current;
    if (!currentUser) { router.push('/login'); return; }

    let threadId = activeThreadId;
    if (!threadId) {
      const nt = createNewThread();
      setThreads((prev) => [nt, ...prev]);
      threadId = nt.id;
      setActiveThreadId(nt.id);
    }

    const userMsg: ThreadMessage = { id: genId(), role: 'user', content: query, timestamp: new Date().toISOString() };
    const assistantMsg: ThreadMessage = { id: genId(), role: 'assistant', content: '', timestamp: new Date().toISOString(), isLoading: true };

    setThreads((prev) => prev.map((thr) => {
      if (thr.id !== threadId) return thr;
      const isFirst = thr.messages.length === 0;
      return {
        ...thr,
        title: isFirst ? (query.length > 45 ? query.slice(0, 45) + '…' : query) : thr.title,
        messages: [...thr.messages, userMsg, assistantMsg],
        updatedAt: new Date().toISOString(),
      };
    }));

    try {
      const finalQuery = `${query} ${t('prompt_lang_hint')}`;
      const data = await askQuestion(finalQuery, { history: chatHistoryRef.current });
      setThreads((prev) => prev.map((thr) => {
        if (thr.id !== threadId) return thr;
        return {
          ...thr,
          messages: thr.messages.map((m) =>
            m.id === assistantMsg.id
              ? { ...m, isLoading: false, content: data.explanation || '', response: data.success ? data : null, error: data.success ? null : (data.error || 'Unknown error') }
              : m
          ),
        };
      }));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to connect to API';
      showToast(msg, 'error');
      setThreads((prev) => prev.map((thr) => {
        if (thr.id !== threadId) return thr;
        return { ...thr, messages: thr.messages.map((m) => m.id === assistantMsg.id ? { ...m, isLoading: false, error: msg } : m) };
      }));
    }
  }, [activeThreadId, router, t, showToast]);

  // ── Optimize ──
  const handleOptimize = useCallback(async (sql: string, userQuery: string) => {
    setOptimizeLoading(true);
    setShowOptimizeModal(true);
    setOptimizeResult(null);
    try {
      const res = await optimizeQuery({ sql_query: sql, user_query: userQuery });
      setOptimizeResult(res);
    } catch (err) {
      setOptimizeResult({ success: false, error: err instanceof Error ? err.message : 'Optimization failed' });
    } finally { setOptimizeLoading(false); }
  }, []);

  // ── Logout ──
  const handleLogout = useCallback(async () => {
    await supabase.auth.signOut();
    // Clear user-specific data from memory
    setUser(null);
    setThreads([]);
    setActiveConnection(null);
    router.replace('/');
  }, [router, supabase.auth]);

  // ── Connection actions ──
  const handleActivateConnection = useCallback(async (conn: SavedConnection) => {
    try {
      const res = await activateConnection(conn.id);
      if (res.success) { setActiveConnection(conn); fetchAllConnections(); showToast(`Connected: ${conn.name}`, 'success'); }
    } catch {}
  }, [fetchAllConnections, showToast]);
  const handleDeleteConnection = useCallback(async (id: string) => {
    try {
      await deleteConnection(id);
      if (activeConnection?.id === id) setActiveConnection(null);
      fetchAllConnections();
    } catch {}
  }, [activeConnection, fetchAllConnections]);

  // Don't render until auth is ready
  if (!authReady) {
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0a0f1e' }}>
        <div style={{ display: 'flex', gap: 8 }}>
          {[0, 1, 2].map((i) => (
            <div key={i} style={{ width: 8, height: 8, background: '#6366f1', borderRadius: '50%', animation: `dotPulse 1.2s ${i * 0.2}s ease-in-out infinite` }} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      {/* Sidebar */}
      <ThreadSidebar
        threads={threads}
        activeThreadId={activeThreadId}
        onSelectThread={setActiveThreadId}
        onNewThread={handleNewThread}
        onDeleteThread={handleDeleteThread}
        onRenameThread={handleRenameThread}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
        connectionName={activeConnection?.name}
        onConnectClick={() => setShowImport(true)}
        onManageConnections={() => setShowConnections(true)}
      />

      {/* Main Workspace */}
      <div className="chat-workspace">
        {/* Top Bar */}
        <div className="chat-topbar">
          <div className="chat-topbar-title">
            <Sparkles size={16} />
            <span className="chat-topbar-thread-title">{activeThread?.title || 'Data Bridge'}</span>
            {activeConnection && (
              <span className="chat-topbar-connection">
                <span className="chat-topbar-connection-dot" />
                {activeConnection.name}
              </span>
            )}
          </div>
          <div className="chat-topbar-actions">
            {activeConnection && (
              <button className="chat-topbar-btn" onClick={() => setShowPreview(true)} type="button" title="Preview Schema">
                <Eye size={15} />
              </button>
            )}
            <button className="chat-topbar-btn" onClick={() => setLang(lang === 'vi' ? 'en' : 'vi')} type="button" title="Language">
              <Globe size={15} />
            </button>
            {user && (
              <button className="chat-topbar-btn" onClick={handleLogout} type="button" title="Logout">
                <LogOut size={15} />
              </button>
            )}
          </div>
        </div>

        {/* Messages */}
        <div className="chat-messages">
          <div className="chat-messages-inner">
            {(!activeThread || activeThread.messages.length === 0) ? (
              <div className="chat-welcome">
                <div className="chat-welcome-icon"><Sparkles size={24} /></div>
                <h2>Ask anything about your data</h2>
                <p>
                  {activeConnection
                    ? `Connected to "${activeConnection.name}". Start asking questions in natural language.`
                    : 'Import or connect a database from the sidebar, then ask questions naturally.'}
                </p>
                {!activeConnection && (
                  <button
                    className="chat-welcome-connect-btn"
                    onClick={() => setShowImport(true)}
                    type="button"
                  >
                    Import / Connect Database
                  </button>
                )}
              </div>
            ) : (
              activeThread.messages.map((msg) => (
                <ThreadMessageComponent
                  key={msg.id}
                  message={msg}
                  onOptimize={handleOptimize}
                />
              ))
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Chat Input */}
        <ChatInput
          onSubmit={handleSubmit}
          isLoading={activeThread?.messages.some((m) => m.isLoading) || false}
          suggestedQuestions={suggestedQuestions}
          suggestLoading={suggestLoading}
          placeholder={t('hero_placeholder')}
        />
      </div>

      {/* Modals */}
      {showImport && (
        <DataImport
          onClose={() => setShowImport(false)}
          onImportComplete={() => {
            setShowImport(false);
            getActiveConnection().then((r) => setActiveConnection(r.success ? (r.connection ?? null) : null)).catch(() => {});
          }}
        />
      )}
      {showConnections && (
        <ConnectionSidebar
          onClose={() => setShowConnections(false)}
          onActiveChange={(conn) => { setActiveConnection(conn); fetchAllConnections(); }}
        />
      )}
      {shareConnectionId && (
        <ShareConnectionModal connectionId={shareConnectionId} onClose={() => setShareConnectionId(null)} />
      )}
      {showPreview && (
        <div className="chat-preview-overlay" onClick={() => setShowPreview(false)}>
          <div className="chat-preview-modal" onClick={(e) => e.stopPropagation()}>
            <DatabasePreview activeConnectionName={activeConnection?.name ?? null} inline onClose={() => setShowPreview(false)} />
          </div>
        </div>
      )}
      {showOptimizeModal && (
        <OptimizationModal
          result={optimizeResult || { success: false, error: optimizeLoading ? 'Analyzing...' : 'No result' }}
          originalSql=""
          onClose={() => { setShowOptimizeModal(false); setOptimizeResult(null); }}
        />
      )}
    </div>
  );
}
