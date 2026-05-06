'use client';

import React from 'react';

export default function VideoBackground() {
  return (
    <div className="hero-video-container">
      <video
        className="hero-video"
        src="/bg-video.mp4"
        muted
        playsInline
        autoPlay
        loop
      />
    </div>
  );
}
