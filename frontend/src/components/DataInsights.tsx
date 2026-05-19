'use client';

import React from 'react';
import { Sparkles } from 'lucide-react';
import { useLang } from '@/context/LanguageContext';

interface DataInsightsProps {
  narrative?: string | null;
  sampleSize?: number;
  rowCount?: number;
}

export default function DataInsights({ narrative, sampleSize, rowCount }: DataInsightsProps) {
  const { t } = useLang();

  if (!narrative) return null;

  const hasSample = typeof sampleSize === 'number' && typeof rowCount === 'number' && rowCount > 0;
  const caption = hasSample
    ? t('insight_caption')
        .replace('{sample}', String(sampleSize ?? 0))
        .replace('{total}', String(rowCount ?? 0))
    : '';

  return (
    <div className="card insight-card fade-in-up stagger-2">
      <div className="card-title insight-title">
        <Sparkles size={16} />
        {t('insight_title')}
      </div>
      <p className="insight-text">{narrative}</p>
      {caption && <div className="insight-caption">{caption}</div>}
    </div>
  );
}
