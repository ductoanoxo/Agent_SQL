'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import VideoBackground from '@/components/VideoBackground';
import NavBar from '@/components/NavBar';
import { Mail, Lock, ArrowRight } from 'lucide-react';
import { createClient } from '@/lib/supabase';
import { useToast } from '@/context/ToastContext';


type AuthMode = 'login' | 'register';

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();
  const { showToast } = useToast();

  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    // Check session immediately
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        window.location.href = '/';
      }
    };
    
    checkAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user && (event === 'SIGNED_IN' || event === 'INITIAL_SESSION')) {
        window.location.href = '/';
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
              router.push('/');
              router.refresh();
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
        router.push('/');
        router.refresh();
        return;
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInError) throw signInError;
        router.push('/');
        router.refresh();
      }
    } catch (err: any) {
      const message = String(err?.message || 'Đã có lỗi xảy ra.');
      setError(message);
      showToast(message, 'error');
    } finally {

      setIsLoading(false);
    }
  };

  return (
    <main className="hero-section">
      <VideoBackground />
      <div className="hero-content-wrapper flex-center">
        <NavBar />
        
        <div className="auth-container fade-in-up">
          <div className="auth-card">
            <div className="auth-header">
              <div className="auth-icon-wrapper">
                <div className="auth-icon">
                  <Lock size={20} />
                </div>
              </div>
              <h1 className="auth-title">
                {mode === 'login' ? 'Welcome back' : 'Create an account'}
              </h1>
              <p className="auth-subtitle">
                {mode === 'login'
                  ? 'Sign in to save your query history'
                  : 'Sign up to experience the power of Data Bridge'}
              </p>
            </div>

            {error && (
              <div className="auth-error">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="auth-form">
              <div className="input-group">
                <label>Email</label>
                <div className="input-wrapper">
                  <Mail className="input-icon" size={18} />
                  <input
                    type="email"
                    placeholder="name@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="input-group">
                <div className="label-row">
                  <label>Password</label>
                  {mode === 'login' && (
                    <a href="#" className="forgot-password">Forgot password?</a>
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
                    <label>Confirm Password</label>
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
                className="btn-primary auth-submit"
                disabled={isLoading}
              >
                {isLoading ? (
                  <div className="spinner" />
                ) : (
                  <>
                    {mode === 'login' ? 'Log in' : 'Sign up'}
                    <ArrowRight size={18} />
                  </>
                )}
              </button>
            </form>

            <div className="auth-footer">
              <p>
                {mode === 'login'
                  ? "Don't have an account? "
                  : 'Already have an account? '}
                <button type="button" onClick={toggleMode} className="auth-toggle">
                  {mode === 'login' ? 'Create an account' : 'Log in'}
                </button>
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
