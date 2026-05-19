'use client';

import React, { useEffect, useState } from 'react';
import './chat.css';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import NavBar from '@/components/NavBar';
import VideoBackground from '@/components/VideoBackground';
import Footer from '@/components/Footer';
import { createClient } from '@/lib/supabase';
import { useLang } from '@/context/LanguageContext';
import { ArrowRight, Sparkles, Database, BarChart3, Zap, Lock } from 'lucide-react';

export default function LandingPage() {
  const router = useRouter();
  const supabase = createClient();
  const { t } = useLang();
  const [user, setUser] = useState<any>(null);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setAuthChecked(true);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
  }, [supabase.auth]);

  const handleChatClick = () => {
    if (user) {
      router.push('/chat');
    } else {
      router.push('/login?redirect=/chat');
    }
  };

  const features = [
    { icon: <Sparkles size={20} />, title: 'Natural Language to SQL', desc: 'Ask questions in plain language. AI converts them to precise SQL queries instantly.' },
    { icon: <Database size={20} />, title: 'Multi-Database Support', desc: 'Connect to PostgreSQL, Supabase, MongoDB and more. One interface, all your data.' },
    { icon: <BarChart3 size={20} />, title: 'AI-Powered Insights', desc: 'Get intelligent narratives and key takeaways automatically from your query results.' },
    { icon: <Zap size={20} />, title: 'SQL Self-Optimization', desc: 'Detect slow queries and receive AI-generated index suggestions and rewritten SQL.' },
  ];

  return (
    <main className="hero-section" style={{ minHeight: '100vh', overflowX: 'hidden' }}>
      <VideoBackground />
      <div className="hero-content-wrapper">
        <NavBar />

        {/* Hero Section */}
        <div className="hero-main-content" style={{ paddingTop: '80px', paddingBottom: '64px' }}>
          <div className="hero-badge">
            <span className="hero-badge-dark">{t('hero_badge_new')}</span>
            <span className="hero-badge-text">{t('hero_badge')}</span>
          </div>

          <h1 className="hero-headline">{t('hero_headline')}</h1>
          <p className="hero-subtitle">{t('hero_subtitle')}</p>

          {/* CTA Buttons */}
          <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', marginTop: '36px', flexWrap: 'wrap' }}>
            <button
              onClick={handleChatClick}
              className="landing-cta-btn landing-cta-btn--primary"
            >
              <Sparkles size={18} />
              {user ? 'Open Chat' : 'Start for Free'}
              <ArrowRight size={16} />
            </button>
            {!user && (
              <Link href="/login" className="landing-cta-btn landing-cta-btn--secondary">
                {t('nav_login')}
              </Link>
            )}
          </div>

          {/* Auth status hint */}
          {authChecked && !user && (
            <p style={{ fontSize: 13, color: '#475569', marginTop: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <Lock size={12} />
              Sign in required to access the chat workspace
            </p>
          )}
        </div>

        {/* Features Grid */}
        <div style={{ width: '100%', maxWidth: 1100, margin: '0 auto', padding: '0 24px 80px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 20 }}>
            {features.map((f, i) => (
              <div key={i} className="landing-feature-card">
                <div className="landing-feature-icon">{f.icon}</div>
                <h3 className="landing-feature-title">{f.title}</h3>
                <p className="landing-feature-desc">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <Footer />
      </div>
    </main>
  );
}
