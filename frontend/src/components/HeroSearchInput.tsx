'use client';

import React, { useState, FormEvent } from 'react';
import ConnectionSwitcher from './ConnectionSwitcher';


interface HeroSearchInputProps {
  onSubmit: (query: string) => void;
  isLoading?: boolean;
  onConnectClick?: () => void;
}

export default function HeroSearchInput({ onSubmit, isLoading = false, onConnectClick }: HeroSearchInputProps) {
  const [query, setQuery] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (query.trim() && !isLoading) {
      onSubmit(query.trim());
    }
  };

  return (
    <div className="hero-search-box">
      {/* Top row: Credit info & powered by */}
      <div className="hero-search-top">
        <div className="hero-credits">
          <span>60/450 credits</span>
          <button className="hero-btn-upgrade">Upgrade</button>
        </div>
        <div className="hero-powered-by">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>
          <span>Powered by GPT-4o</span>
        </div>
      </div>

      {/* Main input area */}
      <form onSubmit={handleSubmit} className="hero-search-main">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ask any question about your data..."
          className="hero-input-field"
          disabled={isLoading}
          maxLength={3000}
        />
        <button type="submit" className="hero-btn-submit" disabled={isLoading || !query.trim()}>
          {isLoading ? (
            <div className="hero-spinner"></div>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 7-7 7 7"/><path d="M12 19V5"/></svg>
          )}
        </button>
      </form>

      {/* Bottom row: actions & counter */}
      <div className="hero-search-bottom">
        <div className="hero-search-actions">
          <ConnectionSwitcher />
          <button type="button" className="hero-action-btn" onClick={onConnectClick}>
            Connect Data
          </button>

          <button type="button" className="hero-action-btn">
            Attach
          </button>
          <button type="button" className="hero-action-btn">
            Voice
          </button>
          <button type="button" className="hero-action-btn">
            Prompts
          </button>
        </div>
        <div className="hero-char-counter">
          {query.length}/3,000
        </div>
      </div>
    </div>
  );
}
