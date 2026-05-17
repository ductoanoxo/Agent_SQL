'use client';

import React from 'react';
import Link from 'next/link';
import { GitFork, MapPin, Mail, Users, ExternalLink, Database, Search, Upload, BarChart3, FileText, BookOpen, Code2, MessageSquare } from 'lucide-react';
import Image from 'next/image';

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="footer-glow" />
      <div className="footer-container">
        {/* Brand Column */}
        <div className="footer-brand">
          <Link href="/" className="footer-logo">
            <Image src="/logo.png" alt="Data Bridge Logo" width={34} height={34} className="hero-logo-img" style={{ marginRight: '10px' }} />
            <span className="footer-logo-text">Data Bridge</span>
          </Link>
          <span className="footer-tagline">INTELLIGENT DATA PLATFORM</span>
          <p className="footer-description">
            An intelligent platform that converts natural language to SQL, enabling rapid data exploration and visual result representation through interactive charts.
          </p>
          <div className="footer-cta-row">
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className="footer-github-btn"
            >
              <GitFork size={16} />
              GitHub Project
            </a>
            <div className="footer-status-badge">
              <span className="footer-status-dot" />
              SYSTEM OPERATIONAL
            </div>
          </div>
        </div>

        {/* Product Column */}
        <div className="footer-col">
          <h4 className="footer-col-title">Product</h4>
          <ul className="footer-links">
            <li>
              <Link href="/">
                <Search size={14} />
                NL2SQL Query
              </Link>
            </li>
            <li>
              <Link href="/">
                <Upload size={14} />
                Data Import
              </Link>
            </li>
            <li>
              <Link href="/">
                <BarChart3 size={14} />
                Visualizations
              </Link>
            </li>
            <li>
              <Link href="/">
                <Database size={14} />
                Schema Preview
              </Link>
            </li>
          </ul>
        </div>

        {/* Resources Column */}
        <div className="footer-col">
          <h4 className="footer-col-title">Resources</h4>
          <ul className="footer-links">
            <li>
              <a href="https://github.com" target="_blank" rel="noopener noreferrer">
                <FileText size={14} />
                API Docs
              </a>
            </li>
            <li>
              <a href="https://github.com" target="_blank" rel="noopener noreferrer">
                <BookOpen size={14} />
                Guides
              </a>
            </li>
            <li>
              <a href="https://github.com" target="_blank" rel="noopener noreferrer">
                <Code2 size={14} />
                Source Code
              </a>
            </li>
            <li>
              <a href="https://github.com" target="_blank" rel="noopener noreferrer">
                <MessageSquare size={14} />
                Feedback
              </a>
            </li>
          </ul>
        </div>

        {/* Contact Column */}
        <div className="footer-col">
          <h4 className="footer-col-title">Contact</h4>
          <ul className="footer-contact-list">
            <li>
              <MapPin size={16} className="footer-contact-icon" />
              <div>
                <strong>Saigon University</strong>
                <span>273 An Duong Vuong, W.3, D.5, HCMC</span>
              </div>
            </li>
            <li>
              <Mail size={16} className="footer-contact-icon" />
              <div>
                <a href="mailto:hongphatle224@gmail.com">hongphatle224@gmail.com</a>
              </div>
            </li>
            <li>
              <Users size={16} className="footer-contact-icon" />
              <div>
                <span>Toàn - Phát - Kiệt - Hiệp Team</span>
              </div>
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="footer-bottom">
        <div className="footer-bottom-inner">
          <p className="footer-copyright">
            © {currentYear} Data Bridge. All rights reserved by Data Bridge Team — Saigon University.
          </p>
          <div className="footer-tech-stack">
            <span><ExternalLink size={11} /> Next.js & FastAPI</span>
            <span className="footer-tech-divider">•</span>
            <span><ExternalLink size={11} /> PostgreSQL & Supabase</span>
            <span className="footer-tech-divider">•</span>
            <span><ExternalLink size={11} /> Docker</span>
          </div>
        </div>
      </div>

      {/* Scroll to Top */}
      <button
        className="footer-scroll-top"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label="Scroll to top"
        type="button"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="m18 15-6-6-6 6" />
        </svg>
      </button>
    </footer>
  );
}
