import { AskResponse, Dashboard, DashboardRefreshResponse } from '@/types';
import { supabase } from './supabase';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

/**
 * Helper to get authentication headers including the Supabase JWT.
 */
async function getHeaders() {
  const { data: { session } } = await supabase.auth.getSession();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (session?.access_token) {
    headers['Authorization'] = `Bearer ${session.access_token}`;
  }

  return headers;
}

/**
 * Get the currently selected connection ID from local storage.
 */
function getSelectedConnectionId(): string | null {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('selected_connection_id');
  }
  return null;
}

export async function askQuestion(question: string, connectionId?: string): Promise<AskResponse> {
  const connId = connectionId || getSelectedConnectionId();
  const res = await fetch(`${API_URL}/ask`, {
    method: 'POST',
    headers: await getHeaders(),
    body: JSON.stringify({ 
      question,
      connection_id: connId
    }),
  });

  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }

  return res.json();
}

export async function explainSQL(sql_query: string, connectionId?: string): Promise<{ success: boolean; explanation: string; error?: string }> {
  const connId = connectionId || getSelectedConnectionId();
  const res = await fetch(`${API_URL}/explain`, {
    method: 'POST',
    headers: await getHeaders(),
    body: JSON.stringify({ 
      sql_query,
      connection_id: connId
    }),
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
  connection_id?: string | null;
}): Promise<AskResponse> {
  const connId = payload.connection_id || getSelectedConnectionId();
  const res = await fetch(`${API_URL}/query/manual`, {
    method: 'POST',
    headers: await getHeaders(),
    body: JSON.stringify({
      ...payload,
      connection_id: connId
    }),
  });

  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }

  return res.json();
}

export async function getHistory(limit: number = 20) {
  const res = await fetch(`${API_URL}/history?limit=${limit}`, {
    headers: await getHeaders()
  });
  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

// Connection Management APIs
export async function listConnections(): Promise<{ success: boolean; connections: any[]; error?: string }> {
  const res = await fetch(`${API_URL}/connections`, {
    headers: await getHeaders()
  });
  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

export async function createConnection(payload: any): Promise<{ success: boolean; connection?: any; error?: string }> {
  const res = await fetch(`${API_URL}/connections`, {
    method: 'POST',
    headers: await getHeaders(),
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function updateConnection(connectionId: string, payload: any): Promise<{ success: boolean; connection?: any; error?: string }> {
  const res = await fetch(`${API_URL}/connections/${connectionId}`, {
    method: 'PUT',
    headers: await getHeaders(),
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function testConnection(connectionId: string): Promise<{ success: boolean; database?: string; error?: string }> {
  const res = await fetch(`${API_URL}/connections/${connectionId}/test`, {
    method: 'POST',
    headers: await getHeaders()
  });
  return res.json();
}

export async function deleteConnection(connectionId: string): Promise<{ success: boolean; error?: string }> {
  const res = await fetch(`${API_URL}/connections/${connectionId}`, {
    method: 'DELETE',
    headers: await getHeaders()
  });
  return res.json();
}

export async function shareConnection(connectionId: string, email: string, role: string = 'viewer'): Promise<{ success: boolean; error?: string }> {
  const res = await fetch(`${API_URL}/connections/${connectionId}/members`, {
    method: 'POST',
    headers: await getHeaders(),
    body: JSON.stringify({ email, role })
  });
  return res.json();
}

export async function listConnectionMembers(connectionId: string): Promise<{ success: boolean; members?: any[]; error?: string }> {
  const res = await fetch(`${API_URL}/connections/${connectionId}/members`, {
    method: 'GET',
    headers: await getHeaders()
  });
  return res.json();
}

export async function removeConnectionMember(connectionId: string, email: string): Promise<{ success: boolean; error?: string }> {
  const res = await fetch(`${API_URL}/connections/${connectionId}/members/${encodeURIComponent(email)}`, {
    method: 'DELETE',
    headers: await getHeaders()
  });
  return res.json();
}

// Dashboard APIs
export async function createDashboard(payload: {
  name: string;
  description?: string | null;
  widgets?: Dashboard['widgets'];
}): Promise<{ success: boolean; dashboard?: Dashboard; error?: string }> {
  const res = await fetch(`${API_URL}/dashboards`, {
    method: 'POST',
    headers: await getHeaders(),
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }

  return res.json();
}

export async function listDashboards(limit: number = 20): Promise<{ success: boolean; dashboards?: Dashboard[]; error?: string }> {
  const res = await fetch(`${API_URL}/dashboards?limit=${limit}`, {
    headers: await getHeaders()
  });
  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

export async function refreshDashboard(dashboardId: string, widgetIds?: string[]): Promise<DashboardRefreshResponse> {
  const res = await fetch(`${API_URL}/dashboards/${dashboardId}/refresh`, {
    method: 'POST',
    headers: await getHeaders(),
    body: JSON.stringify({ widget_ids: widgetIds && widgetIds.length ? widgetIds : null }),
  });

  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }

  return res.json();
}

export async function getDashboard(dashboardId: string): Promise<{ success: boolean; dashboard?: Dashboard; error?: string }> {
  const res = await fetch(`${API_URL}/dashboards/${dashboardId}`, {
    headers: await getHeaders()
  });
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
    headers: await getHeaders(),
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }

  return res.json();
}
