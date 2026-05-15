'use client';

import React, { useEffect, useRef, useState } from 'react';
import mermaid from 'mermaid';
import { ZoomIn, ZoomOut, RotateCcw, Download, MousePointer2 } from 'lucide-react';

interface MermaidERDProps {
  chart: string;
}

export default function MermaidERD({ chart }: MermaidERDProps) {
  const svgRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [scale, setScale] = useState(0.8);
  const [isDragging, setIsDragging] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  useEffect(() => {
    // Get colors from CSS variables
    const style = getComputedStyle(document.documentElement);
    const accentPrimary = style.getPropertyValue('--accent-primary').trim() || '#2563eb';
    const textPrimary = style.getPropertyValue('--text-primary').trim() || '#0f172a';
    const bgSecondary = style.getPropertyValue('--bg-secondary').trim() || '#ffffff';
    const bgTertiary = style.getPropertyValue('--bg-tertiary').trim() || '#f1f5f9';

    mermaid.initialize({
      startOnLoad: false,
      theme: 'neutral', // Neutral is cleaner and more predictable for overrides
      securityLevel: 'loose',
      fontFamily: "'Inter', sans-serif",
      themeVariables: {
        primaryColor: accentPrimary,
        primaryTextColor: '#ffffff',
        primaryBorderColor: accentPrimary,
        lineColor: accentPrimary,
        secondaryColor: bgTertiary,
        tertiaryColor: bgSecondary,
        mainBkg: bgSecondary,
        nodeBorder: accentPrimary,
        clusterBkg: bgTertiary,
      }
    });
  }, []);

  useEffect(() => {
    if (svgRef.current && chart) {
      setError(null);
      // We don't reset scale here to maintain user preference while switching tabs
      
      const id = `mermaid-erd-${Math.random().toString(36).substr(2, 9)}`;
      
      mermaid.render(id, chart)
        .then(({ svg }) => {
          if (svgRef.current) {
            svgRef.current.innerHTML = svg;
            
            const svgElement = svgRef.current.querySelector('svg');
            if (svgElement) {
              svgElement.style.maxWidth = '100%';
              svgElement.style.height = 'auto';
              
              // Get current theme colors
              const style = getComputedStyle(document.documentElement);
              const accentPrimary = style.getPropertyValue('--accent-primary').trim() || '#2563eb';
              const textPrimary = style.getPropertyValue('--text-primary').trim() || '#0f172a';
              const bgSecondary = style.getPropertyValue('--bg-secondary').trim() || '#ffffff';
              const borderPrimary = style.getPropertyValue('--border-primary').trim() || '#e2e8f0';

              // Inject robust CSS directly into SVG to force visibility
              const styleTag = document.createElementNS("http://www.w3.org/2000/svg", "style");
              styleTag.textContent = `
                /* Table Header Box */
                .er.entityBox { 
                  fill: ${accentPrimary} !important; 
                  stroke: ${accentPrimary} !important;
                  rx: 10px; ry: 10px;
                }
                
                /* Table Header Text */
                .er.entityLabel { 
                  fill: #ffffff !important; 
                  font-weight: 700 !important; 
                  font-size: 15px !important;
                }
                
                /* Attribute Rows Background */
                .er.attributeBoxEven, .er.attributeBoxOdd { 
                  fill: ${bgSecondary} !important; 
                  stroke: ${borderPrimary} !important;
                  stroke-width: 0.5px !important;
                }
                
                /* Attribute Text (The columns) */
                .er.attributeLabel { 
                  fill: ${textPrimary} !important; 
                  font-size: 13px !important;
                  font-weight: 400 !important;
                }
                
                /* Relationship Lines */
                .er.relationshipLine { 
                  stroke: ${accentPrimary} !important; 
                  stroke-width: 2px !important;
                  opacity: 0.8;
                }
                
                /* Relationship Labels (the "has" text) */
                .er.relationshipLabel { 
                  fill: ${textPrimary} !important; 
                  font-weight: 600 !important;
                  font-size: 11px !important;
                }
                
                .er.relationshipLabelRect {
                  fill: ${bgSecondary} !important;
                  fill-opacity: 0.9 !important;
                  rx: 4px;
                }

                /* Global font override */
                text { font-family: 'Inter', system-ui, sans-serif !important; }
              `;
              svgElement.prepend(styleTag);
            }
          }
        })
        .catch((e) => {
          console.error("Mermaid render error:", e);
          setError("Failed to render diagram. Please check your schema.");
        });
    }
  }, [chart]);

  const handleZoomIn = () => setScale(prev => Math.min(prev + 0.15, 4));
  const handleZoomOut = () => setScale(prev => Math.max(prev - 0.15, 0.2));
  const handleReset = () => {
    setScale(0.8);
    setPosition({ x: 0, y: 0 });
  };

  const handleDownload = () => {
    if (!svgRef.current) return;
    const svgData = svgRef.current.innerHTML;
    const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'database-erd.svg';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPosition({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.1 : 0.1;
      setScale(prev => Math.min(Math.max(prev + delta, 0.2), 4));
    }
  };

  if (error) {
    return <div style={{ color: 'var(--accent-error)', padding: '24px', textAlign: 'center', background: 'var(--bg-secondary)', borderRadius: '12px', border: '1px solid var(--border-primary)' }}>{error}</div>;
  }

  return (
    <div 
      className="erd-canvas-container"
      style={{
        position: 'relative',
        width: '100%',
        height: '600px',
        background: 'var(--bg-secondary)', 
        backgroundImage: `radial-gradient(circle, var(--border-primary) 1px, transparent 1px)`,
        backgroundSize: '24px 24px',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--border-primary)',
        overflow: 'hidden',
        cursor: isDragging ? 'grabbing' : 'crosshair',
      }}
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* Premium Controls */}
      <div style={{
        position: 'absolute',
        top: '16px',
        right: '16px',
        zIndex: 10,
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
        background: 'var(--bg-secondary)',
        padding: '6px',
        borderRadius: 'var(--radius-md)',
        border: '1px solid var(--border-primary)',
        boxShadow: 'var(--shadow-md)',
        backdropFilter: 'blur(8px)'
      }}>
        <button onClick={handleZoomIn} title="Zoom In" style={controlBtnStyle}><ZoomIn size={18} /></button>
        <button onClick={handleZoomOut} title="Zoom Out" style={controlBtnStyle}><ZoomOut size={18} /></button>
        <button onClick={handleReset} title="Reset View" style={controlBtnStyle}><RotateCcw size={18} /></button>
        <div style={{ height: '1px', background: 'var(--border-primary)', margin: '4px 6px' }} />
        <button onClick={handleDownload} title="Export SVG" style={controlBtnStyle}><Download size={18} /></button>
        <div style={{ padding: '6px 0', fontSize: '10px', color: 'var(--text-muted)', textAlign: 'center', fontWeight: '800', fontFamily: 'monospace' }}>
          {Math.round(scale * 100)}%
        </div>
      </div>

      {/* Floating Status Label */}
      <div style={{
        position: 'absolute',
        top: '16px',
        left: '16px',
        pointerEvents: 'none',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        background: 'var(--bg-secondary)',
        padding: '6px 14px',
        borderRadius: 'var(--radius-full)',
        border: '1px solid var(--border-primary)',
        boxShadow: 'var(--shadow-sm)',
        fontSize: '11px',
        fontWeight: '600',
        color: 'var(--text-secondary)'
      }}>
        <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent-primary)' }} />
        Schema Visualization
      </div>

      {/* Navigation Hint */}
      <div style={{
        position: 'absolute',
        bottom: '20px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 5,
        fontSize: '11px',
        color: 'var(--text-muted)',
        background: 'var(--bg-secondary)',
        padding: '8px 20px',
        borderRadius: 'var(--radius-full)',
        border: '1px solid var(--border-primary)',
        boxShadow: 'var(--shadow-lg)',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        whiteSpace: 'nowrap'
      }}>
        <MousePointer2 size={12} style={{ color: 'var(--accent-primary)' }} />
        <span>Kéo để di chuyển · <kbd style={{ background: 'var(--bg-tertiary)', padding: '2px 6px', borderRadius: '4px', border: '1px solid var(--border-primary)', fontSize: '10px' }}>Ctrl</kbd> + Cuộn để phóng to</span>
      </div>

      {/* Diagram Canvas */}
      <div 
        ref={svgRef}
        style={{ 
          width: '100%',
          height: '100%',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
          transformOrigin: 'center',
          transition: isDragging ? 'none' : 'transform 0.25s cubic-bezier(0.2, 0, 0.2, 1)',
        }}
      />
    </div>
  );
}

const controlBtnStyle: React.CSSProperties = {
  background: 'transparent',
  border: 'none',
  color: 'var(--text-secondary)',
  cursor: 'pointer',
  padding: '8px',
  borderRadius: 'var(--radius-sm)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  transition: 'all 0.15s'
};





