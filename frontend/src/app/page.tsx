'use client';

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import './chat.css';

import ThreadSidebar from '@/components/ThreadSidebar';
import ThreadMessageComponent from '@/components/ThreadMessage';
import ChatInput from '@/components/ChatInput';
import DataImport from '@/components/DataImport';
import ConnectionSidebar from '@/components/ConnectionSidebar';
import ShareConnectionModal from '@/components/ShareConnectionModal';
import DatabasePreview from '@/components/DatabasePreview';
import OptimizationModal from '@/components/OptimizationModal';
import ChartVisualization from '@/components/ChartVisualization';

import {
  askQuestion, runManualQuery, getActiveConnection, listConnections,
  activateConnection, deleteConnection, suggestQuestions, optimizeQuery,
  getConnectionSchema, SavedConnection
} from '@/lib/api';
import { AskResponse, Thread, ThreadMessage, ChatTurn } from '@/types';
import { createClient } from '@/lib/supabase';
import { useToast } from '@/context/ToastContext';
import { useLang } from '@/context/LanguageContext';
import { Sparkles, Database, Eye, Globe, User, LogOut } from 'lucide-react';

const MAX_HISTORY_TURNS = 5;

function genId() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function createNewThread(): Thread {
  const now = new Date().toISOString();
  return { id: genId(), title: 'New Thread', messages: [], createdAt: now, updatedAt: now };
}

export default function HomePage() {
  const router = useRouter();
  const supabase = createClient();
  const { showToast } = useToast();
  const { t, lang, setLang } = useLang();

  // Auth
  const [user, setUser] = useState<any>(null);
  const userRef = useRef<any>(null);
  const [authReady, setAuthReady] = useState(false);

  // Threads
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

  // Multi-turn history
  const chatHistoryRef = useRef<ChatTurn[]>([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const activeThread = threads.find((t) => t.id === activeThreadId) || null;

  // ── Auth ──────────────────────────────────────────────────
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      const u = session?.user ?? null;
      setUser(u);
      userRef.current = u;
      setAuthReady(true);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user ?? null;
      setUser(u);
      userRef.current = u;
      setAuthReady(true);
    });
    return () => subscription.unsubscribe();
  }, [supabase.auth]);

  // ── Connection ────────────────────────────────────────────
  useEffect(() => {
    try { const s = localStorage.getItem('activeConnection'); if (s) setActiveConnection(JSON.parse(s)); } catch {}
  }, []);
  useEffect(() => {
    try { localStorage.setItem('activeConnection', JSON.stringify(activeConnection)); } catch {}
  }, [activeConnection]);

  const fetchAllConnections = useCallback(async () => {
    try {
      const res = await listConnections();
      if (res.success) setConnections(res.connections);
    } catch {}
  }, []);
  useEffect(() => { if (authReady && user) fetchAllConnections(); }, [authReady, user, fetchAllConnections]);

  // ── Persist threads to localStorage ───────────────────────
  useEffect(() => {
    try {
      const saved = localStorage.getItem('chatThreads');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setThreads(parsed);
          setActiveThreadId(parsed[0].id);
          return;
        }
      }
    } catch {}
    const first = createNewThread();
    setThreads([first]);
    setActiveThreadId(first.id);
  }, []);
  useEffect(() => {
    if (threads.length > 0) {
      try { localStorage.setItem('chatThreads', JSON.stringify(threads)); } catch {}
    }
  }, [threads]);

  // ── Update multi-turn history ref ─────────────────────────
  useEffect(() => {
    if (!activeThread) { chatHistoryRef.current = []; return; }
    const turns: ChatTurn[] = [];
    for (const msg of activeThread.messages) {
      if (msg.role === 'user') {
        turns.push({ user_query: msg.content, sql_generated: '' });
      } else if (msg.role === 'assistant' && msg.response?.sql_query && turns.length > 0) {
        turns[turns.length - 1].sql_generated = msg.response.sql_query;
      }
    }
    chatHistoryRef.current = turns.slice(-MAX_HISTORY_TURNS);
  }, [activeThread]);

  // ── Suggestions ───────────────────────────────────────────
  useEffect(() => {
    if (!activeConnection) { setSuggestedQuestions([]); return; }
    let cancelled = false;
    const fetch = async () => {
      setSuggestLoading(true);
      try {
        const schema = await getConnectionSchema();
        if (cancelled) return;
        if (schema.success && schema.schema) {
          const res = await suggestQuestions(schema.schema, schema.db_type || 'postgresql');
          if (!cancelled && res.success) setSuggestedQuestions(res.questions);
        }
      } catch {} finally { if (!cancelled) setSuggestLoading(false); }
    };
    fetch();
    return () => { cancelled = true; };
  }, [activeConnection?.id]);

  // ── Scroll to bottom ─────────────────────────────────────
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeThread?.messages?.length]);

  // ── Thread CRUD ──────────────────────────────────────────
  const handleNewThread = useCallback(() => {
    const thread = createNewThread();
    setThreads((prev) => [thread, ...prev]);
    setActiveThreadId(thread.id);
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

  // ── Submit Question ──────────────────────────────────────
  const handleSubmit = useCallback(async (query: string) => {
    let currentUser = userRef.current;
    if (!authReady) {
      const { data: { session } } = await supabase.auth.getSession();
      currentUser = session?.user ?? null;
      setUser(currentUser);
      setAuthReady(true);
    }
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

    setThreads((prev) => prev.map((t) => {
      if (t.id !== threadId) return t;
      const isFirst = t.messages.length === 0;
      return {
        ...t,
        title: isFirst ? (query.length > 40 ? query.slice(0, 40) + '…' : query) : t.title,
        messages: [...t.messages, userMsg, assistantMsg],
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
        return {
          ...thr,
          messages: thr.messages.map((m) => m.id === assistantMsg.id ? { ...m, isLoading: false, error: msg } : m),
        };
      }));
    }
  }, [activeThreadId, authReady, router, supabase.auth, t, showToast]);

  // ── Optimize ─────────────────────────────────────────────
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

  // ── Connection handlers ──────────────────────────────────
  const handleConnectClick = useCallback(() => setShowImport(true), []);
  const handleManageConnections = useCallback(() => setShowConnections(true), []);
  const handleActivateConnection = useCallback(async (conn: SavedConnection) => {
    try {
      const res = await activateConnection(conn.id);
      if (res.success) { setActiveConnection(conn); fetchAllConnections(); showToast(`Connected to ${conn.name}`, 'success'); }
    } catch {}
  }, [fetchAllConnections, showToast]);
  const handleDeleteConnection = useCallback(async (id: string) => {
    try {
      await deleteConnection(id);
      if (activeConnection?.id === id) setActiveConnection(null);
      fetchAllConnections();
    } catch {}
  }, [activeConnection, fetchAllConnections]);

  const handleLogout = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
    router.push('/login');
  }, [supabase.auth, router]);

  // ── Render ────────────────────────────────────────────────
  return (
    <div className="app-shell">
      {/* Sidebar */}
      <ThreadSidebar
        threads={threads}
        activeThreadId={activeThreadId}
        onSelectThread={setActiveThreadId}
        onNewThread={handleNewThread}
        onDeleteThread={handleDeleteThread}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
        connectionName={activeConnection?.name}
        onConnectClick={handleConnectClick}
        onManageConnections={handleManageConnections}
      />

      {/* Main Workspace */}
      <div className="chat-workspace">
        {/* Top Bar */}
        <div className="chat-topbar">
          <div className="chat-topbar-title">
            <Sparkles size={16} />
            {activeThread?.title || 'Data Bridge'}
          </div>
          <div className="chat-topbar-actions">
            {activeConnection && (
              <button className="chat-topbar-btn" onClick={() => setShowPreview(true)} type="button" title="Preview Schema">
                <Eye size={15} />
              </button>
            )}
            <button
              className="chat-topbar-btn"
              onClick={() => setLang(lang === 'vi' ? 'en' : 'vi')}
              type="button"
              title="Switch Language"
            >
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
                <div className="chat-welcome-icon">
                  <Sparkles size={24} />
                </div>
                <h2>Ask anything about your data</h2>
                <p>
                  {activeConnection
                    ? `Connected to ${activeConnection.name}. Start asking questions in natural language.`
                    : 'Connect a database first, then ask questions in natural language to explore your data.'}
                </p>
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

        {/* Input */}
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
      {shareConnectionId && <ShareConnectionModal connectionId={shareConnectionId} onClose={() => setShareConnectionId(null)} />}
      {showPreview && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <div style={{ width: '100%', maxWidth: 1200, maxHeight: '85vh', overflow: 'auto', background: '#0d1225', borderRadius: 16, border: '1px solid rgba(255,255,255,0.06)' }}>
            <DatabasePreview activeConnectionName={activeConnection?.name ?? null} inline onClose={() => setShowPreview(false)} />
          </div>
        </div>
      )}
      {showOptimizeModal && (
        <OptimizationModal
          result={optimizeResult || { success: false, error: optimizeLoading ? 'Analyzing query...' : 'No result' }}
          originalSql=""
          onClose={() => { setShowOptimizeModal(false); setOptimizeResult(null); }}
        />
      )}
    </div>
  );
}
