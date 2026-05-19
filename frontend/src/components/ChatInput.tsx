'use client';

import React, { useEffect, useRef, useState, FormEvent } from 'react';
import { Mic, Square, Loader2, ArrowUp, Sparkles } from 'lucide-react';
import { transcribeSpeech } from '@/lib/api';
import { SpeechModel } from '@/types';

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
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  // Cleanup on unmount
  useEffect(() => () => { streamRef.current?.getTracks().forEach((t) => t.stop()); }, []);

  // Auto-resize textarea
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${Math.min(ta.scrollHeight, 140)}px`;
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

  const handleVoice = async () => {
    setVoiceError('');
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setVoiceError('Trình duyệt không hỗ trợ ghi âm.');
      return;
    }
    chunksRef.current = [];
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (ev) => { if (ev.data.size > 0) chunksRef.current.push(ev.data); };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        if (!blob.size) return;
        setIsTranscribing(true);
        try {
          const result = await transcribeSpeech(blob, 'whisper-large-v3-turbo' as SpeechModel);
          if (result.success && result.text) setQuery(result.text);
          else setVoiceError(result.error || 'Chuyển đổi thất bại.');
        } catch { setVoiceError('Chuyển đổi thất bại.'); }
        finally { setIsTranscribing(false); }
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch { setVoiceError('Không thể truy cập microphone.'); }
  };

  const voiceIcon = isRecording ? (
    <Square size={15} className="text-red-400" />
  ) : isTranscribing ? (
    <Loader2 size={15} className="spin-icon" />
  ) : (
    <Mic size={15} />
  );

  return (
    <div className="chat-input-container">
      {/* Suggestions */}
      {suggestLoading && (
        <div className="chat-suggestions">
          <Loader2 size={12} className="spin-icon chat-suggestions-icon" />
          <span style={{ fontSize: 12, color: 'var(--c-text-tertiary, #475569)' }}>Đang tạo gợi ý...</span>
        </div>
      )}
      {suggestedQuestions.length > 0 && !suggestLoading && (
        <div className="chat-suggestions">
          <Sparkles size={12} className="chat-suggestions-icon" />
          {suggestedQuestions.map((q, i) => (
            <button key={i} type="button" className="chat-suggestion-pill" onClick={() => onSubmit(q)} title={q}>
              {q}
            </button>
          ))}
        </div>
      )}

      {/* Voice error */}
      {voiceError && (
        <div style={{ fontSize: 11, color: '#f87171', paddingBottom: 6, textAlign: 'center' }}>
          {voiceError}
        </div>
      )}

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="chat-input-form">
        <textarea
          ref={textareaRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={isRecording ? '🎙 Đang ghi âm... nhấn dừng khi xong' : placeholder}
          className="chat-input-textarea"
          rows={1}
          disabled={isLoading || isTranscribing}
        />

        {/* Voice Button */}
        <button
          type="button"
          className={`chat-input-voice-btn ${isRecording ? 'recording' : ''}`}
          onClick={handleVoice}
          disabled={isLoading}
          title={isRecording ? 'Dừng ghi âm' : 'Ghi âm giọng nói'}
        >
          {voiceIcon}
        </button>

        {/* Submit Button */}
        <button
          type="submit"
          className="chat-input-submit"
          disabled={isLoading || !query.trim() || isRecording}
        >
          {isLoading ? <Loader2 size={16} className="spin-icon" /> : <ArrowUp size={16} />}
        </button>
      </form>

      <div className="chat-input-hint">
        Data Bridge · AI-powered SQL · Always verify results
      </div>
    </div>
  );
}
