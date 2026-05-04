'use client';

import React from 'react';
import ChartVisualization from '@/components/ChartVisualization';
import { AskResponse, Dashboard, DashboardWidget, ChartType } from '@/types';

interface DashboardPanelProps {
  dashboard: Dashboard;
  widgetData: Record<string, AskResponse | null>;
  widgetLoading: Record<string, boolean>;
  widgetError: Record<string, string>;
  onRefreshWidget: (widget: DashboardWidget) => void;
  onRefreshAll: () => void;
}

function toChartType(value?: string | null): ChartType | undefined {
  if (value === 'line' || value === 'bar') return value;
  return undefined;
}

export default function DashboardPanel({
  dashboard,
  widgetData,
  widgetLoading,
  widgetError,
  onRefreshWidget,
  onRefreshAll,
}: DashboardPanelProps) {
  return (
    <div className="dashboard-section">
      <div className="dashboard-header">
        <div>
          <div className="dashboard-title">{dashboard.name}</div>
          <div className="widget-meta">{dashboard.widgets.length} widgets</div>
        </div>
        <div className="dashboard-actions">
          <button className="dashboard-btn" type="button" onClick={onRefreshAll}>
            Refresh All
          </button>
        </div>
      </div>

      <div className="dashboard-grid">
        {dashboard.widgets.map((widget) => {
          const data = widgetData[widget.id];
          const isLoading = widgetLoading[widget.id];
          const error = widgetError[widget.id];
          const rows = data?.data?.rows || [];
          const columns = data?.data?.columns || [];
          const rowCount = data?.data?.row_count || 0;

          return (
            <div key={widget.id} className="widget-card">
              <div className="widget-header">
                <div>
                  <div className="widget-title">{widget.title}</div>
                  <div className="widget-meta">
                    {rowCount} rows · {data?.metadata?.duration_ms ?? 0} ms
                  </div>
                </div>
                <button
                  className="dashboard-btn"
                  type="button"
                  onClick={() => onRefreshWidget(widget)}
                  disabled={isLoading}
                >
                  {isLoading ? 'Refreshing...' : 'Refresh'}
                </button>
              </div>

              {error && <div className="sql-error">{error}</div>}

              {!error && rows.length > 0 ? (
                <ChartVisualization
                  columns={columns}
                  rows={rows}
                  compact
                  defaultType={toChartType(widget.chart_type)}
                  title={widget.title}
                />
              ) : (
                <div className="widget-meta">No data yet</div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
