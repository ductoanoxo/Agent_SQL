'use client';

import React, { useEffect, useRef, useState } from 'react';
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
  const [showUserMenu, setShowUserMenu] = useState(false);
  const userMenuRef = useRef<HTMLDivElement | null>(null);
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

    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      subscription.unsubscribe();
      document.removeEventListener('mousedown', handleClickOutside);
    };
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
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
              <div style={{ position: 'relative' }} ref={userMenuRef}>
                <button
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="user-profile-trigger"
                  title={user.email}
                >
                  <div className="user-avatar-circle">
                    {user.email.charAt(0).toUpperCase()}
                  </div>
                  <span className="user-profile-name">
                    {user.email.split('@')[0]}
                  </span>
                  <svg
                    width="10"
                    height="10"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="4"
                    className={`chevron-icon ${showUserMenu ? 'open' : ''}`}
                    style={{ transition: 'transform 0.2s ease', marginLeft: '2px' }}
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </button>

                {showUserMenu && (
                  <div className="user-profile-dropdown">
                    <div className="user-dropdown-info">
                      <div className="user-dropdown-avatar">
                        {user.email.charAt(0).toUpperCase()}
                      </div>
                      <div className="user-dropdown-meta">
                        <span className="user-dropdown-name">{user.email.split('@')[0]}</span>
                        <span className="user-dropdown-email">{user.email}</span>
                      </div>
                    </div>
                    
                    <div className="user-dropdown-divider" />
                    
                    <button onClick={handleLogout} className="user-dropdown-logout-btn">
                      <LogOut size={15} />
                      <span>{t('nav_logout')}</span>
                    </button>
                  </div>
                )}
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
