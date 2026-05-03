'use client';

import React, { useState, useCallback, useEffect, useRef } from 'react';
import VideoBackground from '@/components/VideoBackground';
import NavBar from '@/components/NavBar';
import HeroSearchInput from '@/components/HeroSearchInput';
import SqlPreview from '@/components/SqlPreview';
import Explanation from '@/components/Explanation';
import AgentPipeline from '@/components/AgentPipeline';
import DataTable from '@/components/DataTable';
import ChartVisualization from '@/components/ChartVisualization';
import LoadingSkeleton from '@/components/LoadingSkeleton';
import { askQuestion } from '@/lib/api';
import { AskResponse } from '@/types';

type AppState = 'idle' | 'loading' | 'success' | 'error';

export default function HomePage() {
  const [state, setState] = useState<AppState>('idle');
  const [result, setResult] = useState<AskResponse | null>(null);
  const [error, setError] = useState<string>('');
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  // Check API health on mount
  useEffect(() => {
    const checkHealth = async () => {
      try {
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/`
        );
        setApiOnline(res.ok);
      } catch {
        setApiOnline(false);
      }
    };
    checkHealth();
  }, []);

  const handleSubmit = useCallback(async (query: string) => {
    setState('loading');
    setError('');
    setResult(null);

    // Scroll to results section smoothly
    setTimeout(() => {
      if (resultsRef.current) {
        resultsRef.current.scrollIntoView({ behavior: 'smooth' });
      }
    }, 100);

    try {
      const data = await askQuestion(query);
      if (data.success) {
        setResult(data);
        setState('success');
      } else {
        setError(data.error || 'An unknown error occurred');
        setResult(data);
        setState('error');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to connect to the API');
      setState('error');
    }
  }, []);

  return (
    <main className="hero-section">
      <VideoBackground />
      
      <div className="hero-content-wrapper">
        <NavBar />
        
        <div className="hero-main-content">
          <div className="hero-badge">
            <span className="hero-badge-dark">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"></path>
              </svg>
              New
            </span>
            <span className="hero-badge-text">Discover what's possible</span>
          </div>

          <h1 className="hero-headline">Transform Data Quickly</h1>
          
          <p className="hero-subtitle">
            Upload your information and get powerful insights right away. Work smarter and achieve goals effortlessly.
          </p>

          <HeroSearchInput onSubmit={handleSubmit} isLoading={state === 'loading'} />
        </div>

        {/* Results Container below Hero */}
        {(state !== 'idle') && (
          <div ref={resultsRef} className="hero-results-container fade-in-up mt-8">
            {state === 'loading' && <LoadingSkeleton />}

            {state === 'error' && (
              <div className="card error-card fade-in-up" style={{ animation: 'shake 0.4s ease-out' }}>
                <div className="card-title" style={{ color: 'var(--accent-error)' }}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M15 9l-6 6M9 9l6 6" />
                  </svg>
                  Error
                </div>
                <p className="error-message">{error}</p>
                <button className="retry-btn" onClick={() => setState('idle')} type="button">
                  ← Try Again
                </button>
              </div>
            )}

            {state === 'success' && result && (
              <div className="results-section">
                {/* SQL + Explanation side by side */}
                <div className="two-col">
                  <SqlPreview
                    sql={result.sql_query}
                    tables={result.metadata?.selected_tables || []}
                  />
                  <Explanation text={result.explanation} />
                </div>

                {/* Agent Pipeline */}
                <AgentPipeline steps={result.metadata?.intermediate_steps || []} />

                {/* Data Table */}
                {result.data && result.data.rows && result.data.rows.length > 0 && (
                  <DataTable
                    columns={result.data.columns}
                    rows={result.data.rows}
                    rowCount={result.data.row_count}
                  />
                )}

                {/* Chart */}
                {result.data && result.data.rows && result.data.rows.length > 0 && (
                  <ChartVisualization
                    columns={result.data.columns}
                    rows={result.data.rows}
                  />
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
