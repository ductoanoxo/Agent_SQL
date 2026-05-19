'use client';

import React, { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { LogOut, User, Languages } from 'lucide-react';
import Image from 'next/image';
import { useLang } from '@/context/LanguageContext';

interface NavBarProps {
  onConnectClick?: () => void;
}

export default function NavBar({ onConnectClick }: NavBarProps) {
  const [user, setUser] = useState<any>(null);
  const supabase = createClient();
  const router = useRouter();
  const { lang, setLang, t } = useLang();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, [supabase.auth]);

  const handleLogout = async () => {
    localStorage.removeItem('activeConnection');
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  };

  const toggleLang = () => setLang(lang === 'en' ? 'vi' : 'en');

  return (
    <nav className="hero-nav">
      <div className="hero-nav-container">
        {/* Logo */}
        <Link href="/" className="hero-logo" style={{ textDecoration: 'none' }}>
          <Image src="/logo.png" alt="Data Bridge Logo" width={34} height={34} className="hero-logo-img" />
          Data Bridge
        </Link>

        {/* Menu Items */}
        <ul className="hero-menu">
          <li><a href="#platform">{t('nav_platform')}</a></li>
          <li>
            <a href="#features" className="hero-menu-item-with-icon">
              {t('nav_features')}
            </a>
          </li>
          <li><a href="#projects">{t('nav_projects')}</a></li>
          <li><a href="#community">{t('nav_community')}</a></li>
          <li><a href="#contact">{t('nav_contact')}</a></li>
        </ul>

        {/* Right side buttons */}
        <div className="hero-auth-buttons">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {/* Language Toggle */}
            <button
              onClick={toggleLang}
              className="lang-toggle-btn"
              title={lang === 'en' ? 'Switch to Vietnamese' : 'Chuyển sang Tiếng Anh'}
              aria-label="Toggle language"
            >
              <Languages size={15} />
              <span>{lang === 'en' ? 'VI' : 'EN'}</span>
            </button>

            {user ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '6px', 
                  color: 'var(--text-secondary)',
                  maxWidth: '150px',
                  minWidth: 0
                }} title={user.email}>
                  <User size={16} style={{ flexShrink: 0 }} />
                  <span style={{ 
                    fontSize: '13px', 
                    fontWeight: 500, 
                    overflow: 'hidden', 
                    textOverflow: 'ellipsis', 
                    whiteSpace: 'nowrap'
                  }}>
                    {user.email.split('@')[0]}
                  </span>
                </div>
                <button onClick={handleLogout} className="hero-btn-login" style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 18px', fontSize: '13px', borderRadius: '30px' }}>
                  <LogOut size={14} />
                  {t('nav_logout')}
                </button>
              </div>
            ) : (
              <>
                <a href="/login" className="hero-btn-login">{t('nav_login')}</a>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
