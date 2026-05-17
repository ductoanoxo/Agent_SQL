'use client';

import React, { useEffect, useRef, useState, FormEvent } from 'react';
import { Loader2, Mic, Square, Check, Zap, Sparkles, Brain, Cpu, MessageSquare, Gauge } from 'lucide-react';
import { transcribeSpeech } from '@/lib/api';
import { SpeechModel } from '@/types';
import { useLang } from '@/context/LanguageContext';

interface HeroSearchInputProps {
  onSubmit: (query: string) => void;
  isLoading?: boolean;
  onConnectClick?: () => void;
  onConnectionsClick?: () => void;
  activeConnectionName?: string | null;
  importedTables?: string[];
  onPreviewClick?: () => void;
}

interface ModelInfo {
  label: string;
  desc: string;
  provider: 'Groq' | 'OpenAI';
  icon: React.ReactNode;
  isFast: boolean;
}

export default function HeroSearchInput({ 
  onSubmit, 
  isLoading = false, 
  onConnectClick, 
  onConnectionsClick, 
  activeConnectionName,
  importedTables = [],
  onPreviewClick
}: HeroSearchInputProps) {
  const { t } = useLang();
  const [query, setQuery] = useState('');
  const [speechModel, setSpeechModel] = useState<SpeechModel>('whisper-large-v3-turbo');
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [speechError, setSpeechError] = useState('');
  const [showConnectMenu, setShowConnectMenu] = useState(false);
  const [showModelMenu, setShowModelMenu] = useState(false);
  const connectMenuRef = useRef<HTMLDivElement | null>(null);
  const modelMenuRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  // Auto-resize textarea
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    const newHeight = Math.min(ta.scrollHeight, 160); // max 160px (~4 lines)
    ta.style.height = `${newHeight}px`;
  }, [query]);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (connectMenuRef.current && !connectMenuRef.current.contains(e.target as Node)) {
        setShowConnectMenu(false);
      }
      if (modelMenuRef.current && !modelMenuRef.current.contains(e.target as Node)) {
        setShowModelMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (query.trim() && !isLoading) {
      onSubmit(query.trim());
    }
  };

  // Allow Shift+Enter for newlines, Enter to submit
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (query.trim() && !isLoading) {
        onSubmit(query.trim());
      }
    }
  };

  const handleVoiceClick = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setSpeechError('Browser does not support audio recording.');
      return;
    }

    setSpeechError('');
    chunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach(track => track.stop());
        const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' });
        if (!audioBlob.size) return;

        setIsTranscribing(true);
        try {
          const result = await transcribeSpeech(audioBlob, speechModel);
          if (result.success) setQuery(result.text);
          else setSpeechError(result.error || 'Failed');
        } catch (err) {
          setSpeechError('Transcription failed.');
        } finally {
          setIsTranscribing(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch (err) {
      setSpeechError('Microphone access denied.');
    }
  };

  const modelDetails: Record<SpeechModel, ModelInfo> = {
    'whisper-large-v3-turbo': { label: 'Groq Turbo', desc: t('model_turbo_desc'), provider: 'Groq', icon: <Zap size={18} color="#4ade80" />, isFast: true },
    'whisper-large-v3': { label: 'Groq Large V3', desc: t('model_large_desc'), provider: 'Groq', icon: <Brain size={18} color="#4f83ff" />, isFast: true },
    'small': { label: 'Whisper Small', desc: t('model_small_desc'), provider: 'OpenAI', icon: <Gauge size={18} color="#22d3ee" />, isFast: false },
    'base': { label: 'Whisper Base', desc: t('model_base_desc'), provider: 'OpenAI', icon: <Cpu size={18} color="#94a3b8" />, isFast: false }
  };

  return (
    <div className="hero-search-box">
      <div className="hero-search-top">
        <div className="hero-credits">
          <span>{t('hero_credits')}</span>
          <button className="hero-btn-upgrade">{t('hero_upgrade')}</button>
        </div>
        <div className="hero-powered-by">
          <Sparkles size={14} />
          <span>{t('hero_powered')}</span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="hero-search-main hero-search-main--textarea">
        <textarea
          ref={textareaRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={t('hero_placeholder')}
          className="hero-input-field hero-input-textarea"
          rows={1}
        />
        <button type="submit" className="hero-btn-submit" disabled={isLoading || !query.trim()}>
          {isLoading ? <div className="hero-spinner" /> : <Zap size={20} />}
        </button>
      </form>

      <div className="hero-search-bottom">
        <div className="hero-search-actions">
          <div style={{ position: 'relative' }} ref={connectMenuRef}>
            <button
              type="button"
              className={`hero-action-btn${activeConnectionName ? ' hero-action-btn-active' : ''}`}
              onClick={() => { setShowConnectMenu(!showConnectMenu); setShowModelMenu(false); }}
            >
              {activeConnectionName ? (
                <>
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#22c55e', display: 'inline-block', marginRight: 5 }} />
                  {activeConnectionName}
                </>
              ) : t('hero_connect')}
            </button>
            {showConnectMenu && (
              <div className="connect-dropdown">
                <div className="connect-dropdown-header"><span>{t('connect_hub')}</span></div>
                <div className="connect-dropdown-actions">
                  <button type="button" className="connect-dropdown-item" onClick={() => { setShowConnectMenu(false); onConnectionsClick?.(); }}>{t('connect_manage')}</button>
                  <button type="button" className="connect-dropdown-item" onClick={() => { setShowConnectMenu(false); onConnectClick?.(); }}>{t('connect_import')}</button>
                </div>
              </div>
            )}
          </div>

          <button type="button" className="hero-action-btn" onClick={() => onPreviewClick?.()}>{t('hero_preview')}</button>
          
          <button
            type="button"
            className={`hero-action-btn ${isRecording ? 'recording' : ''}`}
            onClick={handleVoiceClick}
            disabled={isLoading || isTranscribing}
          >
            {isTranscribing ? <Loader2 size={15} className="spin-icon" /> : isRecording ? <Square size={15} /> : <Mic size={15} />}
            {isTranscribing ? t('hero_transcribing') : isRecording ? t('hero_stop') : t('hero_voice')}
          </button>
          
          <div style={{ position: 'relative' }} ref={modelMenuRef}>
            <button
              type="button"
              className="hero-stt-select-custom"
              onClick={() => { setShowModelMenu(!showModelMenu); setShowConnectMenu(false); }}
            >
              <span>{modelDetails[speechModel].label}</span>
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4"><path d="m18 15-6-6-6 6"/></svg>
            </button>

            {showModelMenu && (
              <div className="model-dropdown">
                <div className="model-dropdown-section">
                  <div className="model-dropdown-header"><i /> {t('model_groq_core')}</div>
                  {(['whisper-large-v3-turbo', 'whisper-large-v3'] as SpeechModel[]).map(val => (
                    <button
                      key={val}
                      type="button"
                      className={`model-dropdown-item ${speechModel === val ? 'active' : ''}`}
                      onClick={() => { setSpeechModel(val); setShowModelMenu(false); }}
                    >
                      <div className="model-icon-box">{modelDetails[val].icon}</div>
                      <div className="model-item-info">
                        <span className="model-name">{modelDetails[val].label}</span>
                        <span className="model-desc">{modelDetails[val].desc}</span>
                      </div>
                      {val === 'whisper-large-v3-turbo' && <div className="model-badge-fast"><Check size={12} /></div>}
                    </button>
                  ))}
                </div>

                <div className="model-dropdown-section">
                  <div className="model-dropdown-header"><i /> {t('model_standards')}</div>
                  {(['small', 'base'] as SpeechModel[]).map(val => (
                    <button
                      key={val}
                      type="button"
                      className={`model-dropdown-item ${speechModel === val ? 'active' : ''}`}
                      onClick={() => { setSpeechModel(val); setShowModelMenu(false); }}
                    >
                      <div className="model-icon-box">{modelDetails[val].icon}</div>
                      <div className="model-item-info">
                        <span className="model-name">{modelDetails[val].label}</span>
                        <span className="model-desc">{modelDetails[val].desc}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="hero-char-counter">{query.length}{t('hero_char_limit')}</div>
      </div>
      {speechError && <div className="hero-speech-error">{speechError}</div>}
    </div>
  );
}
