export interface AgentStep {
  agent: string;
  input_summary: string;
  output_summary: string;
  raw_output?: Record<string, unknown> | string | null;
}

export interface AskResponse {
  success: boolean;
  sql_query: string;
  explanation: string;
  data: {
    columns: string[];
    rows: Record<string, unknown>[];
    row_count: number;
  };
  metadata: {
    selected_tables?: string[];
    intermediate_steps?: AgentStep[];
    timestamp?: string;
  };
  error?: string | null;
}

export interface HistoryEntry {
  id: number;
  timestamp: string;
  question: string;
  sql_query: string;
  explanation: string;
  success: boolean;
  row_count: number;
}

export type ChartType = 'line' | 'bar';
