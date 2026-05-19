'use client';

import React, { useState } from 'react';
import { X, Copy, Check, Zap, AlertTriangle, Database } from 'lucide-react';

interface OptimizationResult {
  success: boolean;
  diagnosis?: string;
  optimized_sql?: string;
  index_suggestions?: string[];
  explanation?: string;
  error?: string;
}

interface OptimizationModalProps {
  result: OptimizationResult;
  originalSql: string;
  onClose: () => void;
  onApplySql?: (sql: string) => void;
}

export default function OptimizationModal({
  result,
  originalSql,
  onClose,
  onApplySql,
}: OptimizationModalProps) {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);

  const handleCopyIndex = async (stmt: string, idx: number) => {
    await navigator.clipboard.writeText(stmt);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleCopySql = async () => {
    if (result.optimized_sql) {
      await navigator.clipboard.writeText(result.optimized_sql);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2000);
    }
  };

  return (
    <div className="optimize-modal-overlay" onClick={onClose}>
      <div className="optimize-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="optimize-modal-header">
          <div className="optimize-modal-title">
            <Zap size={18} color="#fbbf24" />
            AI Query Optimizer
          </div>
          <button className="optimize-modal-close" onClick={onClose} type="button">
            <X size={20} />
          </button>
        </div>

        {!result.success ? (
          <div className="optimize-diagnosis">
            ⚠️ {result.error || 'Không thể phân tích query này.'}
          </div>
        ) : (
          <>
            {/* Diagnosis */}
            {result.diagnosis && (
              <div className="optimize-section">
                <div className="optimize-section-label">
                  <AlertTriangle size={12} style={{ display: 'inline', marginRight: 4, color: '#fbbf24' }} />
                  Chẩn đoán vấn đề
                </div>
                <div className="optimize-diagnosis">{result.diagnosis}</div>
              </div>
            )}

            {/* Optimized SQL */}
            {result.optimized_sql && (
              <div className="optimize-section">
                <div className="optimize-section-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span>SQL đã tối ưu hóa</span>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="optimize-copy-btn" onClick={handleCopySql} type="button">
                      {copiedSql ? <><Check size={10} /> Đã copy</> : <><Copy size={10} /> Copy</>}
                    </button>
                    {onApplySql && (
                      <button
                        className="optimize-copy-btn"
                        style={{ background: 'rgba(99,102,241,0.2)', borderColor: 'rgba(99,102,241,0.4)', color: '#a5b4fc' }}
                        onClick={() => { onApplySql(result.optimized_sql!); onClose(); }}
                        type="button"
                      >
                        Áp dụng
                      </button>
                    )}
                  </div>
                </div>
                <pre style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 12,
                  color: '#7dd3fc',
                  background: 'rgba(15,23,42,0.8)',
                  border: '1px solid rgba(148,163,184,0.1)',
                  borderRadius: 8,
                  padding: '12px 16px',
                  overflowX: 'auto',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  margin: 0,
                }}>
                  {result.optimized_sql}
                </pre>
              </div>
            )}

            {/* Index Suggestions */}
            {result.index_suggestions && result.index_suggestions.length > 0 && (
              <div className="optimize-section">
                <div className="optimize-section-label">
                  <Database size={12} style={{ display: 'inline', marginRight: 4, color: '#38bdf8' }} />
                  Đề xuất tạo Index (dành cho Admin)
                </div>
                <div className="optimize-index-list">
                  {result.index_suggestions.map((stmt, i) => (
                    <div key={i} className="optimize-index-item">
                      <span style={{ flex: 1, wordBreak: 'break-all' }}>{stmt}</span>
                      <button
                        className="optimize-copy-btn"
                        onClick={() => handleCopyIndex(stmt, i)}
                        type="button"
                      >
                        {copiedIndex === i ? <><Check size={10} /> Đã copy</> : <><Copy size={10} /> Copy</>}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Explanation */}
            {result.explanation && (
              <div className="optimize-section">
                <div className="optimize-section-label">Giải thích</div>
                <p className="optimize-explanation">{result.explanation}</p>
              </div>
            )}

            {/* No issues */}
            {!result.diagnosis && !result.optimized_sql && !result.index_suggestions?.length && (
              <div className="optimize-explanation" style={{ textAlign: 'center', padding: '24px' }}>
                ✅ Query này đã được tối ưu tốt, không cần thay đổi.
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
