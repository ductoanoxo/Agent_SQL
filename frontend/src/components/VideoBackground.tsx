'use client';

import React, { useRef, useEffect } from 'react';

export default function VideoBackground() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const fadingOutRef = useRef(false);
  const animationFrameRef = useRef<number | null>(null);

  const performFade = (targetOpacity: number, duration: number) => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    
    // Cancel any running fade
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }

    const startOpacity = parseFloat(video.style.opacity || '0');
    const startTime = performance.now();

    const animateFade = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      const currentOpacity = startOpacity + (targetOpacity - startOpacity) * progress;
      video.style.opacity = currentOpacity.toString();

      if (progress < 1) {
        animationFrameRef.current = requestAnimationFrame(animateFade);
      }
    };

    animationFrameRef.current = requestAnimationFrame(animateFade);
  };

  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const timeLeft = video.duration - video.currentTime;
    
    // Start fade out when 0.55 seconds remain
    if (timeLeft <= 0.55 && !fadingOutRef.current) {
      fadingOutRef.current = true;
      performFade(0, 250);
    }
  };

  const handleEnded = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    
    video.style.opacity = '0';
    
    setTimeout(() => {
      video.currentTime = 0;
      fadingOutRef.current = false;
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise.then(() => {
          performFade(1, 250);
        }).catch(err => console.error("Video play failed on loop:", err));
      }
    }, 100);
  };

  const handleLoadedData = () => {
    performFade(1, 250);
  };

  useEffect(() => {
    // Cleanup on unmount
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  return (
    <div className="hero-video-container">
      <video
        ref={videoRef}
        className="hero-video"
        src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260329_050842_be71947f-f16e-4a14-810c-06e83d23ddb5.mp4"
        muted
        playsInline
        autoPlay
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleEnded}
        onLoadedData={handleLoadedData}
        style={{ opacity: 0 }}
      />
    </div>
  );
}
