'use client';

import React from 'react';
import { X } from 'lucide-react';

interface Crumb {
  query: string;
}

interface ConversationBreadcrumbsProps {
  crumbs: Crumb[];
  onClear: () => void;
}

export default function ConversationBreadcrumbs({ crumbs, onClear }: ConversationBreadcrumbsProps) {
  if (crumbs.length < 2) return null;

  return (
    <div className="breadcrumb-bar fade-in-up">
      <span className="breadcrumb-label">Luồng hỏi:</span>
      {crumbs.map((crumb, i) => (
        <React.Fragment key={i}>
          {i > 0 && <span className="breadcrumb-arrow">›</span>}
          <span
            className={`breadcrumb-step ${i === crumbs.length - 1 ? 'active' : ''}`}
            title={crumb.query}
          >
            {crumb.query.length > 32 ? crumb.query.slice(0, 32) + '…' : crumb.query}
          </span>
        </React.Fragment>
      ))}
      <button
        className="breadcrumb-clear"
        onClick={onClear}
        type="button"
        title="Xóa lịch sử hội thoại"
      >
        <X size={12} />
        Xóa
      </button>
    </div>
  );
}
