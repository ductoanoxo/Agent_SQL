'use client';

import React, { useEffect, useRef, useState, FormEvent } from 'react';
import { Loader2, Mic, Square, Check, Zap, Sparkles, Brain, Cpu, MessageSquare, Gauge } from 'lucide-react';
import { transcribeSpeech } from '@/lib/api';
import { SpeechModel } from '@/types';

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
  const [query, setQuery] = useState('');
  const [speechModel, setSpeechModel] = useState<SpeechModel>('whisper-large-v3-turbo');
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [speechError, setSpeechError] = useState('');
  const [showConnectMenu, setShowConnectMenu] = useState(false);
  const [showModelMenu, setShowModelMenu] = useState(false);
  const connectMenuRef = useRef<HTMLDivElement | null>(null);
  const modelMenuRef = useRef<HTMLDivElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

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
    'whisper-large-v3-turbo': { label: 'Groq Turbo', desc: 'Instant & Reliable', provider: 'Groq', icon: <Zap size={18} color="#4ade80" />, isFast: true },
    'whisper-large-v3': { label: 'Groq Large V3', desc: 'Ultimate Accuracy', provider: 'Groq', icon: <Brain size={18} color="#4f83ff" />, isFast: true },
    'small': { label: 'Whisper Small', desc: 'Balanced Performance', provider: 'OpenAI', icon: <Gauge size={18} color="#22d3ee" />, isFast: false },
    'base': { label: 'Whisper Base', desc: 'Standard Light Model', provider: 'OpenAI', icon: <Cpu size={18} color="#94a3b8" />, isFast: false }
  };

  return (
    <div className="hero-search-box">
      <div className="hero-search-top">
        <div className="hero-credits">
          <span>60/450 credits</span>
          <button className="hero-btn-upgrade">Upgrade</button>
        </div>
        <div className="hero-powered-by">
          <Sparkles size={14} />
          <span>Powered by AI Architect</span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="hero-search-main">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ask any question about your data..."
          className="hero-input-field"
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
              ) : 'Connect Data'}
            </button>
            {showConnectMenu && (
              <div className="connect-dropdown">
                <div className="connect-dropdown-header"><span>Connection Hub</span></div>
                <div className="connect-dropdown-actions">
                  <button type="button" className="connect-dropdown-item" onClick={() => { setShowConnectMenu(false); onConnectionsClick?.(); }}>Manage Connections</button>
                  <button type="button" className="connect-dropdown-item" onClick={() => { setShowConnectMenu(false); onConnectClick?.(); }}>Import New Data</button>
                </div>
              </div>
            )}
          </div>

          <button type="button" className="hero-action-btn" onClick={() => onPreviewClick?.()}>Preview Schema</button>
          
          <button
            type="button"
            className={`hero-action-btn ${isRecording ? 'recording' : ''}`}
            onClick={handleVoiceClick}
            disabled={isLoading || isTranscribing}
          >
            {isTranscribing ? <Loader2 size={15} className="spin-icon" /> : isRecording ? <Square size={15} /> : <Mic size={15} />}
            {isTranscribing ? 'Transcribing' : isRecording ? 'Stop' : 'Voice'}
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
                  <div className="model-dropdown-header"><i /> Groq Core</div>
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
                  <div className="model-dropdown-header"><i /> Standards</div>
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
        <div className="hero-char-counter">{query.length}/3,000</div>
      </div>
      {speechError && <div className="hero-speech-error">{speechError}</div>}
    </div>
  );
}
