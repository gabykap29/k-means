import React from 'react';
import { Award, BarChart2, Info } from 'lucide-react';

export default function StatsPanel({
  wcssHistory,
  centroids,
  assignments,
  points
}) {
  const currentWcss = wcssHistory[wcssHistory.length - 1] || 0;
  
  // Calculate size and percentage of points in each cluster
  const getClusterStats = () => {
    if (!points || !assignments || !centroids) return [];
    
    const stats = centroids.map((c) => ({
      id: c.id,
      x: c.x,
      y: c.y,
      z: c.z,
      count: 0,
      percentage: 0
    }));

    points.forEach((p) => {
      const clusterIdx = assignments[p.id];
      if (clusterIdx !== undefined && clusterIdx !== -1 && clusterIdx < stats.length) {
        stats[clusterIdx].count++;
      }
    });

    const totalPoints = points.length;
    stats.forEach((stat) => {
      stat.percentage = totalPoints > 0 ? ((stat.count / totalPoints) * 100).toFixed(1) : 0;
    });

    return stats;
  };

  const clusterStats = getClusterStats();

  // Render a responsive SVG line chart representing WCSS decline
  const renderWcssChart = () => {
    if (wcssHistory.length < 2) {
      return (
        <div className="empty-chart">
          <Info size={16} />
          <span>Faltan iteraciones para graficar WCSS</span>
        </div>
      );
    }

    const width = 280;
    const height = 90;
    const padding = 12;

    const minW = Math.min(...wcssHistory);
    const maxW = Math.max(...wcssHistory);
    const wDiff = maxW - minW || 1;

    // Generate points coordinates for the SVG path
    const chartPoints = wcssHistory.map((val, idx) => {
      const x = padding + (idx / (wcssHistory.length - 1)) * (width - 2 * padding);
      // Invert Y axis for SVG (0,0 is top-left)
      const y = height - padding - ((val - minW) / wDiff) * (height - 2 * padding);
      return { x, y };
    });

    // Create Path String
    let pathD = `M ${chartPoints[0].x} ${chartPoints[0].y}`;
    for (let i = 1; i < chartPoints.length; i++) {
      pathD += ` L ${chartPoints[i].x} ${chartPoints[i].y}`;
    }

    // Path for gradient filling under the line
    const areaD = `${pathD} L ${chartPoints[chartPoints.length - 1].x} ${height - padding} L ${chartPoints[0].x} ${height - padding} Z`;

    return (
      <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} className="wcss-svg">
        <defs>
          <linearGradient id="chartGlow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#00f2fe" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#00f2fe" stopOpacity="0.0" />
          </linearGradient>
        </defs>
        
        {/* Horizontal reference lines */}
        <line x1={padding} y1={padding} x2={width - padding} y2={padding} stroke="rgba(255,255,255,0.05)" />
        <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="rgba(255,255,255,0.1)" />

        {/* Filled Area */}
        <path d={areaD} fill="url(#chartGlow)" />

        {/* The Line */}
        <path d={pathD} fill="none" stroke="#00f2fe" strokeWidth="2" strokeLinecap="round" />

        {/* Value Points */}
        {chartPoints.map((pt, idx) => (
          <circle
            key={idx}
            cx={pt.x}
            cy={pt.y}
            r="3"
            fill="#030712"
            stroke="#00f2fe"
            strokeWidth="1.5"
          />
        ))}
      </svg>
    );
  };

  return (
    <div className="glass-panel stats-panel-container">
      <h2>
        <BarChart2 size={18} /> Métricas y Análisis
      </h2>

      {/* Metric Callout Card */}
      <div className="metric-callout">
        <span className="metric-title">Inercia Global (WCSS)</span>
        <span className="metric-value">
          {currentWcss > 0 ? currentWcss.toFixed(2) : '---'}
        </span>
        <span className="metric-desc">
          Suma de distancias al cuadrado intraclúster. A menor WCSS, mayor compactación de grupos.
        </span>
      </div>

      {/* WCSS Convergence Chart */}
      <div className="chart-section">
        <h3>Historial de WCSS</h3>
        {renderWcssChart()}
      </div>

      {/* Cluster breakdown lists */}
      <div className="cluster-list-section">
        <h3>Detalle de Clústeres ({centroids.length})</h3>
        <div className="cluster-list">
          {clusterStats.map((stat, idx) => {
            const clusterColorStr = `hsl(var(--cluster-${stat.id % 8}))`;
            
            return (
              <div
                key={stat.id}
                className="cluster-item"
                style={{ borderLeft: `3px solid ${clusterColorStr}` }}
              >
                <div className="cluster-item-header">
                  <div className="cluster-color-badge" style={{ backgroundColor: clusterColorStr }} />
                  <span className="cluster-name">Grupo {stat.id + 1}</span>
                  <span className="cluster-population">
                    {stat.count} pts ({stat.percentage}%)
                  </span>
                </div>
                <div className="cluster-coordinates">
                  <div>X: <span>{stat.x.toFixed(2)}</span></div>
                  <div>Y: <span>{stat.y.toFixed(2)}</span></div>
                  <div>Z: <span>{stat.z.toFixed(2)}</span></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <style>{`
        .stats-panel-container {
          position: absolute;
          top: 20px;
          right: 20px;
          width: 320px;
          max-height: calc(100vh - 40px);
          z-index: 10;
          display: flex;
          flex-direction: column;
          padding: 20px;
          overflow: hidden;
        }

        .metric-callout {
          background: rgba(10, 14, 26, 0.4);
          border: 1px solid rgba(255, 255, 255, 0.04);
          border-radius: 8px;
          padding: 12px;
          margin-bottom: 20px;
          display: flex;
          flex-direction: column;
        }

        .metric-title {
          font-size: 0.8rem;
          color: var(--text-secondary);
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .metric-value {
          font-size: 1.8rem;
          font-weight: 700;
          color: var(--accent-cyan);
          text-shadow: 0 0 10px rgba(0, 242, 254, 0.2);
          margin: 4px 0;
        }

        .metric-desc {
          font-size: 0.75rem;
          color: var(--text-muted);
          line-height: 1.3;
        }

        .chart-section {
          margin-bottom: 20px;
        }

        .wcss-svg {
          background: rgba(10, 14, 26, 0.5);
          border-radius: 8px;
          border: 1px solid rgba(255, 255, 255, 0.04);
          margin-top: 6px;
        }

        .empty-chart {
          background: rgba(10, 14, 26, 0.5);
          border-radius: 8px;
          border: 1px solid rgba(255, 255, 255, 0.04);
          height: 90px;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          gap: 6px;
          font-size: 0.75rem;
          color: var(--text-muted);
          margin-top: 6px;
        }

        .cluster-list-section {
          flex: 1;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }

        .cluster-list {
          flex: 1;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          gap: 8px;
          padding-right: 5px;
          margin-top: 6px;
        }

        .cluster-item {
          background: rgba(255, 255, 255, 0.02);
          border: 1px solid rgba(255, 255, 255, 0.04);
          border-radius: 6px;
          padding: 8px 10px;
          transition: all 0.2s ease;
        }

        .cluster-item:hover {
          background: rgba(255, 255, 255, 0.05);
          transform: translateX(2px);
        }

        .cluster-item-header {
          display: flex;
          align-items: center;
          margin-bottom: 6px;
        }

        .cluster-color-badge {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          margin-right: 8px;
          box-shadow: 0 0 6px currentColor;
        }

        .cluster-name {
          font-size: 0.85rem;
          font-weight: 500;
          color: var(--text-primary);
        }

        .cluster-population {
          font-size: 0.75rem;
          color: var(--text-secondary);
          margin-left: auto;
        }

        .cluster-coordinates {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr;
          font-size: 0.75rem;
          color: var(--text-muted);
          background: rgba(0, 0, 0, 0.15);
          padding: 4px;
          border-radius: 4px;
          text-align: center;
        }

        .cluster-coordinates span {
          color: var(--text-secondary);
          font-weight: 500;
        }
      `}</style>
    </div>
  );
}
