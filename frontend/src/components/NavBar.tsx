'use client';

import React, { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import { LogOut, User } from 'lucide-react';
import ConnectionSwitcher from './ConnectionSwitcher';

interface NavBarProps {
  onConnectClick?: () => void;
}

export default function NavBar({ onConnectClick }: NavBarProps) {
  const [user, setUser] = useState<any>(null);
  const supabase = createClient();
  const router = useRouter();

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    // Listen for changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, [supabase.auth]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/');
    router.refresh();
  };

  return (
    <nav className="hero-nav">
      <div className="hero-nav-container">
        {/* Logo */}
        <div className="hero-logo" style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }} onClick={() => router.push('/')}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>
          Data Bridge
        </div>

        {/* Menu Items */}
        <ul className="hero-menu">
          <li><a href="#platform">Platform</a></li>
          <li>
            <a href="#features" className="hero-menu-item-with-icon">
              Features
            </a>
          </li>
          <li><a href="#projects">Projects</a></li>
          <li><a href="#community">Community</a></li>
          <li><a href="#contact">Contact</a></li>
        </ul>

        {/* Right side buttons */}
        <div className="hero-auth-buttons">
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            {user ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)' }}>
                  <User size={18} />
                  <span style={{ fontSize: '14px', fontWeight: 500 }}>{user.email}</span>
                </div>
                <button onClick={handleLogout} className="hero-btn-login" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <LogOut size={16} />
                  Log Out
                </button>
              </div>
            ) : (
              <a href="/login" className="hero-btn-login">Log In</a>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
