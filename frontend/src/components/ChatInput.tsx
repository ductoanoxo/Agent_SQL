'use client';

import React, { useRef, useState, useEffect, FormEvent } from 'react';
import { ArrowUp, Loader2, Sparkles } from 'lucide-react';

interface ChatInputProps {
  onSubmit: (query: string) => void;
  isLoading?: boolean;
  suggestedQuestions?: string[];
  suggestLoading?: boolean;
  placeholder?: string;
}

export default function ChatInput({
  onSubmit,
  isLoading = false,
  suggestedQuestions = [],
  suggestLoading = false,
  placeholder = 'Ask any question about your data...',
}: ChatInputProps) {
  const [query, setQuery] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    const newH = Math.min(ta.scrollHeight, 140);
    ta.style.height = `${newH}px`;
  }, [query]);

  const handleSubmit = (e?: FormEvent) => {
    e?.preventDefault();
    if (query.trim() && !isLoading) {
      onSubmit(query.trim());
      setQuery('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleSuggestClick = (q: string) => {
    onSubmit(q);
  };

  return (
    <div className="chat-input-container">
      {/* Suggested Questions */}
      {suggestedQuestions.length > 0 && (
        <div className="chat-suggestions">
          <Sparkles size={12} className="chat-suggestions-icon" />
          {suggestedQuestions.map((q, i) => (
            <button
              key={i}
              type="button"
              className="chat-suggestion-pill"
              onClick={() => handleSuggestClick(q)}
              title={q}
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {suggestLoading && (
        <div className="chat-suggestions">
          <Loader2 size={12} className="spin-icon chat-suggestions-icon" />
          <span style={{ fontSize: 12, color: 'var(--c-text-tertiary)' }}>Generating suggestions...</span>
        </div>
      )}

      {/* Input Area */}
      <form onSubmit={handleSubmit} className="chat-input-form">
        <textarea
          ref={textareaRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="chat-input-textarea"
          rows={1}
          disabled={isLoading}
        />
        <button
          type="submit"
          className="chat-input-submit"
          disabled={isLoading || !query.trim()}
        >
          {isLoading ? (
            <Loader2 size={16} className="spin-icon" />
          ) : (
            <ArrowUp size={16} />
          )}
        </button>
      </form>

      <div className="chat-input-hint">
        Data Bridge uses AI to generate SQL. Always verify results.
      </div>
    </div>
  );
}
