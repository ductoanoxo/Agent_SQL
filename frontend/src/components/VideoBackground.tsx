'use client';

import React, { useState } from 'react';

// Using the new local video background provided by the user
const VIDEO_URL = "/6747258-hd_1920_1080_30fps.mp4";

export default function VideoBackground() {
  const [isLoaded, setIsLoaded] = useState(false);

  return (
    <div className={`hero-video-container ${isLoaded ? 'opacity-100' : 'opacity-0'}`} 
         style={{ transition: 'opacity 1s ease-in-out' }}>
      <video
        className="hero-video"
        src={VIDEO_URL}
        muted
        playsInline
        autoPlay
        loop
        preload="auto"
        onCanPlay={() => setIsLoaded(true)}
        style={{ 
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          objectPosition: 'center',
          willChange: 'opacity'
        }}
      />
    </div>
  );
}
