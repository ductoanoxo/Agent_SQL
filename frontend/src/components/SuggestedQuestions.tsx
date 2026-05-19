'use client';

import React from 'react';
import { Loader2 } from 'lucide-react';

interface SuggestedQuestionsProps {
  questions: string[];
  loading?: boolean;
  onSelect: (question: string) => void;
}

export default function SuggestedQuestions({ questions, loading = false, onSelect }: SuggestedQuestionsProps) {
  if (loading) {
    return (
      <div className="suggested-questions">
        <div className="suggest-loading">
          <Loader2 size={12} className="spin-icon" />
          <span>Đang gợi ý câu hỏi phù hợp với dữ liệu...</span>
        </div>
      </div>
    );
  }

  if (!questions.length) return null;

  return (
    <div className="suggested-questions fade-in-up">
      <span className="suggest-label">✨ Thử hỏi:</span>
      {questions.map((question, i) => (
        <button
          key={i}
          type="button"
          className="suggest-pill"
          onClick={() => onSelect(question)}
          title={question}
        >
          {question}
        </button>
      ))}
    </div>
  );
}
