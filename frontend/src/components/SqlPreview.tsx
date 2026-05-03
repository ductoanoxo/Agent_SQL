'use client';

import React, { useState } from 'react';

interface SqlPreviewProps {
  sql: string;
  tables: string[];
}

const SQL_KEYWORDS = [
  'SELECT', 'FROM', 'WHERE', 'JOIN', 'INNER JOIN', 'LEFT JOIN', 'RIGHT JOIN',
  'ON', 'AND', 'OR', 'ORDER BY', 'GROUP BY', 'HAVING', 'LIMIT', 'AS',
  'COUNT', 'SUM', 'AVG', 'MAX', 'MIN', 'DISTINCT', 'CASE', 'WHEN', 'THEN',
  'ELSE', 'END', 'IN', 'NOT', 'NULL', 'IS', 'LIKE', 'BETWEEN', 'EXISTS',
  'UNION', 'WITH', 'DESC', 'ASC', 'OFFSET', 'COALESCE', 'CAST',
];

function highlightSQL(sql: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  let remaining = sql;
  let key = 0;

  while (remaining.length > 0) {
    // Check for string literals
    const strMatch = remaining.match(/^'[^']*'/);
    if (strMatch) {
      parts.push(<span key={key++} className="sql-string">{strMatch[0]}</span>);
      remaining = remaining.slice(strMatch[0].length);
      continue;
    }

    // Check for numbers
    const numMatch = remaining.match(/^\b\d+(\.\d+)?\b/);
    if (numMatch) {
      parts.push(<span key={key++} className="sql-number">{numMatch[0]}</span>);
      remaining = remaining.slice(numMatch[0].length);
      continue;
    }

    // Check for keywords (case-insensitive)
    let matched = false;
    for (const kw of SQL_KEYWORDS) {
      const regex = new RegExp(`^\\b${kw}\\b`, 'i');
      const kwMatch = remaining.match(regex);
      if (kwMatch) {
        parts.push(<span key={key++} className="sql-keyword">{kwMatch[0]}</span>);
        remaining = remaining.slice(kwMatch[0].length);
        matched = true;
        break;
      }
    }
    if (matched) continue;

    // Check for aggregate functions with parens
    const funcMatch = remaining.match(/^\b(COUNT|SUM|AVG|MAX|MIN|COALESCE|CAST)\s*\(/i);
    if (funcMatch) {
      const funcName = funcMatch[0].slice(0, -1);
      parts.push(<span key={key++} className="sql-function">{funcName}</span>);
      remaining = remaining.slice(funcName.length);
      continue;
    }

    // Default: take one character
    parts.push(<span key={key++}>{remaining[0]}</span>);
    remaining = remaining.slice(1);
  }

  return parts;
}

export default function SqlPreview({ sql, tables }: SqlPreviewProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(sql);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="card fade-in-up stagger-1">
      <div className="card-title">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points="16 18 22 12 16 6" />
          <polyline points="8 6 2 12 8 18" />
        </svg>
        SQL Query
      </div>
      <div className="sql-code">
        <button className="copy-btn" onClick={handleCopy} type="button">
          {copied ? '✓ Copied' : '📋 Copy'}
        </button>
        {highlightSQL(sql)}
      </div>
      {tables.length > 0 && (
        <div className="table-tags">
          {tables.map((t) => (
            <span key={t} className="table-tag">{t}</span>
          ))}
        </div>
      )}
    </div>
  );
}
