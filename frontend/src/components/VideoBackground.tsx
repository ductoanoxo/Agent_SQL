'use client';

import React, { useEffect, useRef, useState } from 'react';
import Script from 'next/script';

const VANTA_THREE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r134/three.min.js';
const VANTA_NET_URL = 'https://cdn.jsdelivr.net/npm/vanta@0.5.24/dist/vanta.net.min.js';

declare global {
  interface Window {
    VANTA?: {
      NET?: (options: Record<string, unknown>) => { destroy: () => void };
    };
    THREE?: { Group?: unknown };
    __vantaInstance?: { destroy: () => void } | null;
  }
}

export default function VideoBackground() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [threeReady, setThreeReady] = useState(false);
  const [vantaReady, setVantaReady] = useState(false);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    // If scripts already loaded from a previous render, mark as ready
    if (window.THREE?.Group) setThreeReady(true);
    if (window.VANTA?.NET) setVantaReady(true);
    // If a vanta instance already exists globally, the background is already live
    if (window.__vantaInstance) setIsReady(true);
  }, []);

  useEffect(() => {
    if (!threeReady || !vantaReady) return;
    if (!containerRef.current || !window.VANTA?.NET) return;
    if (!window.THREE?.Group) return;

    // Destroy stale instance if the target element changed
    if (window.__vantaInstance) {
      try { window.__vantaInstance.destroy(); } catch { /* ignore */ }
      window.__vantaInstance = null;
    }

    try {
      window.__vantaInstance = window.VANTA.NET({
        el: containerRef.current,
        mouseControls: true,
        touchControls: true,
        gyroControls: false,
        minHeight: 200.0,
        minWidth: 200.0,
        scale: 1.0,
        scaleMobile: 1.0,
        color: 0x8bb5ff,
        backgroundColor: 0x111b33,
        points: 9.0,
        maxDistance: 24.0,
        spacing: 18.0,
      });
      setIsReady(true);
    } catch {
      return;
    }

    // No cleanup on unmount — keep the instance alive globally for smooth navigation
  }, [threeReady, vantaReady]);

  return (
    <div className="hero-video-container">
      {!threeReady && (
        <Script
          src={VANTA_THREE_URL}
          strategy="afterInteractive"
          onLoad={() => setThreeReady(Boolean(window.THREE?.Group))}
        />
      )}
      {threeReady && !vantaReady && (
        <Script
          src={VANTA_NET_URL}
          strategy="afterInteractive"
          onLoad={() => setVantaReady(true)}
        />
      )}
      <div ref={containerRef} className={`hero-vanta${isReady ? ' is-ready' : ''}`} />
    </div>
  );
}
