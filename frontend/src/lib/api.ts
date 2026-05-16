import { AskResponse, Dashboard, DashboardRefreshResponse, SpeechModel, TranscriptionResponse } from '@/types';
import { createClient } from '@/lib/supabase';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

async function getAuthHeaders(): Promise<Record<string, string>> {
  try {
    const supabase = createClient();
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.access_token) {
      return { Authorization: `Bearer ${session.access_token}` };
    }
  } catch {
    // ignore — unauthenticated requests fall back to public user on the backend
  }
  return {};
}

export async function askQuestion(question: string): Promise<AskResponse> {
  const res = await fetch(`${API_URL}/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question }),
  });

  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }

  return res.json();
}

export async function explainSQL(sql_query: string): Promise<{ success: boolean; explanation: string; error?: string }> {
  const res = await fetch(`${API_URL}/explain`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sql_query }),
  });

  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }

  return res.json();
}

export async function runManualQuery(payload: {
  sql_query: string;
  question?: string | null;
  sql_original?: string | null;
}): Promise<AskResponse> {
  const res = await fetch(`${API_URL}/query/manual`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }

  return res.json();
}

export async function getHistory(limit: number = 20) {
  const res = await fetch(`${API_URL}/history?limit=${limit}`);
  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

export async function createDashboard(payload: {
  name: string;
  description?: string | null;
  widgets?: Dashboard['widgets'];
}): Promise<{ success: boolean; dashboard?: Dashboard; error?: string }> {
  const res = await fetch(`${API_URL}/dashboards`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }

  return res.json();
}

export async function listDashboards(limit: number = 20): Promise<{ success: boolean; dashboards?: Dashboard[]; error?: string }> {
  const res = await fetch(`${API_URL}/dashboards?limit=${limit}`);
  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

export async function refreshDashboard(dashboardId: string, widgetIds?: string[]): Promise<DashboardRefreshResponse> {
  const res = await fetch(`${API_URL}/dashboards/${dashboardId}/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ widget_ids: widgetIds && widgetIds.length ? widgetIds : null }),
  });

  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }

  return res.json();
}

export async function getDashboard(dashboardId: string): Promise<{ success: boolean; dashboard?: Dashboard; error?: string }> {
  const res = await fetch(`${API_URL}/dashboards/${dashboardId}`);
  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

export async function updateDashboard(dashboardId: string, payload: {
  name?: string | null;
  description?: string | null;
  widgets?: Dashboard['widgets'];
}): Promise<{ success: boolean; dashboard?: Dashboard; error?: string }> {
  const res = await fetch(`${API_URL}/dashboards/${dashboardId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }

  return res.json();
}

// ── Connection Manager ──────────────────────────────────────────────────────

export interface SavedConnection {
  id: string;
  name: string;
  db_type: string;
  host?: string | null;
  port?: number | null;
  database_name: string;
  username?: string | null;
  is_active: boolean;
  created_at?: string | null;
  last_used_at?: string | null;
}

export interface CreateConnectionPayload {
  name: string;
  db_type: string;
  host?: string;
  port?: number | null;
  database_name?: string;
  username?: string | null;
  password?: string | null;
}

export async function listConnections(): Promise<{ success: boolean; connections: SavedConnection[]; error?: string }> {
  const authHeaders = await getAuthHeaders();
  const res = await fetch(`${API_URL}/connections`, { headers: authHeaders });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export async function createConnection(payload: CreateConnectionPayload): Promise<{ success: boolean; connection?: SavedConnection; error?: string }> {
  const authHeaders = await getAuthHeaders();
  const res = await fetch(`${API_URL}/connections`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export async function deleteConnection(connId: string): Promise<{ success: boolean }> {
  const authHeaders = await getAuthHeaders();
  const res = await fetch(`${API_URL}/connections/${connId}`, { method: 'DELETE', headers: authHeaders });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export async function activateConnection(connId: string): Promise<{ success: boolean }> {
  const authHeaders = await getAuthHeaders();
  const res = await fetch(`${API_URL}/connections/${connId}/activate`, { method: 'POST', headers: authHeaders });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export async function getActiveConnection(): Promise<{ success: boolean; connection: SavedConnection | null }> {
  const authHeaders = await getAuthHeaders();
  const res = await fetch(`${API_URL}/connections/active`, { headers: authHeaders });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export interface ImportedDataset {
  source_type: string;
  source_name: string;
  destination_table: string;
  row_count: number;
  imported_at: string;
}

export async function listImportRegistry(): Promise<{ success: boolean; registry: ImportedDataset[] }> {
  const authHeaders = await getAuthHeaders();
  const res = await fetch(`${API_URL}/import/registry`, { headers: authHeaders });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export async function transcribeSpeech(file: Blob, model: SpeechModel): Promise<TranscriptionResponse> {
  const formData = new FormData();
  const extension = file.type.includes('mp4') ? 'mp4' : file.type.includes('mpeg') ? 'mp3' : 'webm';
  formData.append('file', file, `speech.${extension}`);
  formData.append('model', model);

  const res = await fetch(`${API_URL}/speech/transcribe`, {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }

  return res.json();
}

export interface ColumnInfo {
  name: string;
  type: string;
}

export interface TableSchema {
  name: string;
  columns: ColumnInfo[];
  estimated_rows?: number;
}

export async function getConnectionSchema(): Promise<{
  success: boolean;
  schema?: string;
  raw_schema?: TableSchema[];
  has_active?: boolean;
  connection_name?: string;
  db_type?: string;
  error?: string;
}> {
  const authHeaders = await getAuthHeaders();
  const res = await fetch(`${API_URL}/connections/schema`, { headers: authHeaders });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export async function previewTableData(tableName: string, limit: number = 10): Promise<{
  success: boolean;
  data?: { columns: string[], rows: Record<string, any>[] };
  error?: string;
}> {
  const authHeaders = await getAuthHeaders();
  const res = await fetch(`${API_URL}/connections/preview-data?table=${encodeURIComponent(tableName)}&limit=${limit}`, { headers: authHeaders });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}
