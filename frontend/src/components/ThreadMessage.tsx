'use client';

import React, { useState, useCallback } from 'react';
import {
  User, Sparkles, ChevronDown, ChevronRight, Copy, Check, Play,
  Table2, BarChart3, Zap, AlertTriangle, Loader2
} from 'lucide-react';
import { ThreadMessage as ThreadMessageType, AskResponse } from '@/types';

interface ThreadMessageProps {
  message: ThreadMessageType;
  onRunManualSql?: (sql: string) => void;
  onOptimize?: (sql: string, userQuery: string) => void;
}

export default function ThreadMessageComponent({ message, onRunManualSql, onOptimize }: ThreadMessageProps) {
  const [activeTab, setActiveTab] = useState<'answer' | 'sql' | 'data' | 'chart'>('answer');
  const [sqlCopied, setSqlCopied] = useState(false);
  const [showPipeline, setShowPipeline] = useState(false);

  const response = message.response;
  const hasData = response?.data && response.data.rows && response.data.rows.length > 0;
  const hasSql = response?.sql_query;

  const copySql = useCallback(async () => {
    if (!hasSql) return;
    await navigator.clipboard.writeText(response!.sql_query);
    setSqlCopied(true);
    setTimeout(() => setSqlCopied(false), 2000);
  }, [hasSql, response]);

  if (message.role === 'user') {
    return (
      <div className="chat-message chat-message--user">
        <div className="chat-message-avatar chat-message-avatar--user">
          <User size={14} />
        </div>
        <div className="chat-message-content">
          <p className="chat-message-text">{message.content}</p>
        </div>
      </div>
    );
  }

  // ── Assistant message ──
  if (message.isLoading) {
    return (
      <div className="chat-message chat-message--assistant">
        <div className="chat-message-avatar chat-message-avatar--assistant">
          <Sparkles size={14} />
        </div>
        <div className="chat-message-content">
          <div className="chat-loading-indicator">
            <div className="chat-loading-dots">
              <span /><span /><span />
            </div>
            <span className="chat-loading-text">Analyzing your data...</span>
          </div>
        </div>
      </div>
    );
  }

  if (message.error) {
    return (
      <div className="chat-message chat-message--assistant">
        <div className="chat-message-avatar chat-message-avatar--assistant chat-message-avatar--error">
          <AlertTriangle size={14} />
        </div>
        <div className="chat-message-content">
          <div className="chat-error-block">
            <p className="chat-error-text">{message.error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!response) return null;

  return (
    <div className="chat-message chat-message--assistant">
      <div className="chat-message-avatar chat-message-avatar--assistant">
        <Sparkles size={14} />
      </div>
      <div className="chat-message-content">
        {/* Tab Header */}
        <div className="chat-response-tabs">
          <button
            className={`chat-tab ${activeTab === 'answer' ? 'active' : ''}`}
            onClick={() => setActiveTab('answer')}
            type="button"
          >
            <span className="chat-tab-dot chat-tab-dot--green" />
            Answer
          </button>
          {hasSql && (
            <button
              className={`chat-tab ${activeTab === 'sql' ? 'active' : ''}`}
              onClick={() => setActiveTab('sql')}
              type="button"
            >
              <span className="chat-tab-dot chat-tab-dot--blue" />
              View SQL
            </button>
          )}
          {hasData && (
            <button
              className={`chat-tab ${activeTab === 'data' ? 'active' : ''}`}
              onClick={() => setActiveTab('data')}
              type="button"
            >
              <Table2 size={12} />
              Data
            </button>
          )}
          {hasData && (
            <button
              className={`chat-tab ${activeTab === 'chart' ? 'active' : ''}`}
              onClick={() => setActiveTab('chart')}
              type="button"
            >
              <BarChart3 size={12} />
              Chart
            </button>
          )}
        </div>

        {/* Tab Content */}
        <div className="chat-response-body">
          {activeTab === 'answer' && (
            <div className="chat-answer">
              {response.explanation && (
                <div className="chat-answer-text">{response.explanation}</div>
              )}
              {response.narrative && (
                <div className="chat-insight-block">
                  <div className="chat-insight-label">
                    <Sparkles size={10} />
                    AI Insight
                  </div>
                  <p className="chat-insight-text">{response.narrative}</p>
                </div>
              )}
              {hasData && (
                <div className="chat-answer-summary">
                  {response.data.row_count} rows returned
                  {response.metadata?.duration_ms && (
                    <> · {response.metadata.duration_ms}ms</>
                  )}
                </div>
              )}
              {/* Quick Actions */}
              <div className="chat-answer-actions">
                {hasData && (
                  <button className="chat-action-btn" onClick={() => setActiveTab('data')} type="button">
                    <Table2 size={12} />
                    View results
                  </button>
                )}
                {(response.metadata?.duration_ms ?? 0) > 1500 && onOptimize && (
                  <button
                    className="chat-action-btn chat-action-btn--warn"
                    onClick={() => onOptimize(response.sql_query, message.content)}
                    type="button"
                  >
                    <Zap size={12} />
                    Optimize query
                  </button>
                )}
              </div>
            </div>
          )}

          {activeTab === 'sql' && hasSql && (
            <div className="chat-sql">
              <div className="chat-sql-header">
                <span className="chat-sql-label">Generated SQL</span>
                <div className="chat-sql-actions">
                  <button className="chat-action-btn" onClick={copySql} type="button">
                    {sqlCopied ? <><Check size={12} /> Copied</> : <><Copy size={12} /> Copy</>}
                  </button>
                  {onRunManualSql && (
                    <button
                      className="chat-action-btn chat-action-btn--primary"
                      onClick={() => onRunManualSql(response.sql_query)}
                      type="button"
                    >
                      <Play size={12} />
                      Run
                    </button>
                  )}
                </div>
              </div>
              <pre className="chat-sql-code">{response.sql_query}</pre>
            </div>
          )}

          {activeTab === 'data' && hasData && (
            <div className="chat-data-table-wrapper">
              <table className="chat-data-table">
                <thead>
                  <tr>
                    <th className="chat-data-th">#</th>
                    {response.data.columns.map((col) => (
                      <th key={col} className="chat-data-th">{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {response.data.rows.slice(0, 50).map((row, ri) => (
                    <tr key={ri} className="chat-data-row">
                      <td className="chat-data-td chat-data-td--index">{ri + 1}</td>
                      {response.data.columns.map((col) => (
                        <td key={col} className="chat-data-td">
                          {row[col] === null ? (
                            <span className="chat-data-null">NULL</span>
                          ) : (
                            String(row[col])
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              {response.data.row_count > 50 && (
                <div className="chat-data-truncated">
                  Showing 50 of {response.data.row_count} rows
                </div>
              )}
            </div>
          )}

          {activeTab === 'chart' && hasData && (
            <div className="chat-chart-placeholder">
              <BarChart3 size={32} strokeWidth={1} />
              <span>Chart visualization (loading ChartVisualization component...)</span>
            </div>
          )}
        </div>

        {/* Pipeline Toggle */}
        {response.metadata?.intermediate_steps && response.metadata.intermediate_steps.length > 0 && (
          <button
            className="chat-pipeline-toggle"
            onClick={() => setShowPipeline(!showPipeline)}
            type="button"
          >
            {showPipeline ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
            Agent Pipeline · {response.metadata.intermediate_steps.length} steps
          </button>
        )}

        {showPipeline && response.metadata?.intermediate_steps && (
          <div className="chat-pipeline">
            {response.metadata.intermediate_steps.map((step, i) => (
              <div key={i} className="chat-pipeline-step">
                <div className="chat-pipeline-step-dot" />
                <div className="chat-pipeline-step-info">
                  <span className="chat-pipeline-step-name">{step.agent}</span>
                  <span className="chat-pipeline-step-desc">{step.output_summary}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
