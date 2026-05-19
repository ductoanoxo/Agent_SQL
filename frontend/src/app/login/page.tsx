'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import VideoBackground from '@/components/VideoBackground';
import NavBar from '@/components/NavBar';
import { Mail, Lock, ArrowRight } from 'lucide-react';
import Footer from '@/components/Footer';
import { createClient } from '@/lib/supabase';
import { useToast } from '@/context/ToastContext';
import { useLang } from '@/context/LanguageContext';
import Image from 'next/image';


type AuthMode = 'login' | 'register';

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();
  const { showToast } = useToast();
  const { t } = useLang();

  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [isRedirecting, setIsRedirecting] = useState(false);

  useEffect(() => {
    // Check session immediately
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setIsRedirecting(true);
        window.location.href = '/chat';
      }
    };
    
    checkAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user && (event === 'SIGNED_IN' || event === 'INITIAL_SESSION')) {
        setIsRedirecting(true);
        window.location.href = '/chat';
      }
    });

    return () => subscription.unsubscribe();
  }, [supabase.auth]);

  const toggleMode = () => {
    setMode(mode === 'login' ? 'register' : 'login');
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      if (mode === 'register') {
        if (password !== confirmPassword) {
          throw new Error('Passwords do not match.');
        }
        const registerResponse = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });

        const registerData = await registerResponse.json().catch(() => ({}));
        if (!registerResponse.ok || !registerData.success) {
          const fallbackMessage = String(registerData.error || 'Registration failed.');
          const canFallbackToLogin = fallbackMessage.toLowerCase().includes('not configured');

          if (canFallbackToLogin) {
            const { error: signInError } = await supabase.auth.signInWithPassword({
              email,
              password,
            });

            if (!signInError) {
              setIsRedirecting(true);
              window.location.href = '/';
              return;
            }
          }

          throw new Error(fallbackMessage);
        }

        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (signInError) throw signInError;
        setIsRedirecting(true);
        window.location.href = '/';
        return;
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInError) throw signInError;
        setIsRedirecting(true);
        window.location.href = '/';
      }
    } catch (err: any) {
      const message = String(err?.message || 'Đã có lỗi xảy ra.');
      setError(message);
      showToast(message, 'error');
    } finally {

      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) throw error;
    } catch (err: any) {
      setError(err.message || 'Lỗi đăng nhập Google');
    }
  };

  if (isRedirecting) {
    return (
      <main className="hero-section" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <VideoBackground />
        <div className="flex-center flex-col gap-4" style={{ position: 'relative', zIndex: 100 }}>
          <div className="spinner" style={{ width: '40px', height: '40px' }} />
          <p className="text-white font-medium">Redirecting to dashboard...</p>
        </div>
      </main>
    );
  }


  return (
    <main className="hero-section" style={{ minHeight: '100vh', position: 'relative', overflow: 'hidden' }}>
      <VideoBackground />
      <div className="hero-content-wrapper" style={{ 
        position: 'relative', 
        zIndex: 20, 
        display: 'flex', 
        flexDirection: 'column', 
        minHeight: '100vh',
        width: '100%'
      }}>
        <NavBar />
        
        <div className="auth-split-wrapper">
          <div className={`auth-split-card fade-in-up ${mode === 'register' ? 'is-register' : ''}`}>
            
            {/* Form Panel */}
            <div className="auth-split-panel-form">
              <div className="auth-header" style={{ marginBottom: '16px' }}>
                <h1 className="auth-title" style={{ fontSize: '28px' }}>
                  {mode === 'login' ? t('auth_welcome') : t('auth_create')}
                </h1>
                <p className="auth-subtitle">
                  {mode === 'login' ? t('auth_signin_sub') : t('auth_register_sub')}
                </p>
              </div>

              {error && (
                <div className="auth-error">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="auth-form" style={{ width: '100%' }}>
                <div className="input-group">
                  <label>{t('auth_email')}</label>
                  <div className="input-wrapper">
                    <Mail className="input-icon" size={18} />
                    <input
                      type="email"
                      placeholder={t('auth_email_placeholder')}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="input-group">
                  <div className="label-row">
                    <label>{t('auth_password')}</label>
                    {mode === 'login' && (
                      <a href="#" className="forgot-password">{t('auth_forgot')}</a>
                    )}
                  </div>
                  <div className="input-wrapper">
                    <Lock className="input-icon" size={18} />
                    <input
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {mode === 'register' && (
                  <div className="input-group">
                    <div className="label-row">
                      <label>{t('auth_confirm_password')}</label>
                    </div>
                    <div className="input-wrapper">
                      <Lock className="input-icon" size={18} />
                      <input
                        type="password"
                        placeholder="••••••••"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  className="auth-submit"
                  disabled={isLoading}
                  style={{ marginTop: '12px' }}
                >
                  {isLoading ? (
                    <div className="spinner" />
                  ) : (
                    <>
                      {mode === 'login' ? t('auth_login_btn') : t('auth_signup_btn')}
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>

                <div className="auth-divider">
                  <span>{t('auth_or')}</span>
                </div>

                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  className="google-btn"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                  </svg>
                  <span>{t('auth_google')}</span>
                </button>
              </form>

              <div className="auth-footer" style={{ marginTop: '16px' }}>
                <p>
                  {mode === 'login' ? t('auth_no_account') : t('auth_has_account')}
                  <button type="button" onClick={toggleMode} className="auth-toggle">
                    {mode === 'login' ? t('auth_create') : t('auth_login_btn')}
                  </button>
                </p>
              </div>
            </div>

            {/* Illustration Panel */}
            <div className="auth-split-panel-img">
              <div className={`auth-split-img-wrapper ${mode === 'login' ? 'active' : ''}`}>
                <Image src="/auth_login_v3.png" alt="Login Illustration" fill style={{ objectFit: 'contain', padding: '32px' }} priority />
              </div>
              <div className={`auth-split-img-wrapper ${mode === 'register' ? 'active' : ''}`}>
                <Image src="/auth_register_v3.png" alt="Register Illustration" fill style={{ objectFit: 'contain', padding: '32px' }} priority />
              </div>
            </div>

          </div>
        </div>

        <Footer />
      </div>
    </main>
  );
}
