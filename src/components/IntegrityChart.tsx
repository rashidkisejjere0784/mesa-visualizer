// ============================================================
// MESA Visualizer - Integrity Chart Component  
// Visual graph showing integrity over turns
// ============================================================

import { motion } from 'framer-motion';
import type { Turn } from '../types';
import './IntegrityChart.css';

interface IntegrityChartProps {
  turns: Turn[];
  totalTurns: number;
  currentTurnIndex: number;
}

export default function IntegrityChart({ turns, totalTurns, currentTurnIndex }: IntegrityChartProps) {
  const dataPoints = [{ x: 0, integrity: 100, pressure: 0 }];
  turns.forEach((turn, i) => {
    dataPoints.push({
      x: i + 1,
      integrity: turn.integrityAfter,
      pressure: turn.pressureAfter,
    });
  });

  const width = 100;
  const height = 50;
  const padX = 2;
  const padY = 4;

  const scaleX = (v: number) => padX + (v / totalTurns) * (width - padX * 2);
  const scaleY = (v: number) => padY + ((100 - v) / 100) * (height - padY * 2);

  const integrityPath = dataPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${scaleX(p.x)} ${scaleY(p.integrity)}`)
    .join(' ');

  const pressurePath = dataPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${scaleX(p.x)} ${scaleY(p.pressure)}`)
    .join(' ');

  return (
    <div className="integrity-chart">
      <div className="chart-header">
        <span className="chart-title">INTEGRITY TRAJECTORY</span>
        <div className="chart-legend">
          <span className="legend-item">
            <span className="legend-dot" style={{ backgroundColor: '#00ff88' }} />
            Integrity
          </span>
          <span className="legend-item">
            <span className="legend-dot" style={{ backgroundColor: '#ff3366' }} />
            Pressure
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="chart-svg"
        preserveAspectRatio="none"
      >
        {/* Grid lines */}
        {[0, 25, 50, 75, 100].map(v => (
          <line
            key={v}
            x1={padX} y1={scaleY(v)}
            x2={width - padX} y2={scaleY(v)}
            stroke="rgba(255,255,255,0.04)"
            strokeWidth="0.3"
          />
        ))}

        {/* Integrity area */}
        <motion.path
          d={`${integrityPath} L ${scaleX(dataPoints[dataPoints.length - 1].x)} ${scaleY(0)} L ${scaleX(0)} ${scaleY(0)} Z`}
          fill="url(#integrityGrad)"
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.3 }}
          transition={{ duration: 0.5 }}
        />

        {/* Integrity line */}
        <motion.path
          d={integrityPath}
          fill="none"
          stroke="#00ff88"
          strokeWidth="1"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1 }}
        />

        {/* Pressure line */}
        <motion.path
          d={pressurePath}
          fill="none"
          stroke="#ff3366"
          strokeWidth="0.8"
          strokeDasharray="2 1"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1, delay: 0.2 }}
        />

        {/* Critical moment markers */}
        {turns.map((turn, i) => {
          if (!turn.isCriticalMoment) return null;
          return (
            <circle
              key={`critical-${i}`}
              cx={scaleX(i + 1)}
              cy={scaleY(turn.integrityAfter)}
              r="1.5"
              fill="#ffcc00"
              stroke="#ffcc0060"
              strokeWidth="0.5"
            />
          );
        })}

        {/* Current position indicator */}
        {currentTurnIndex >= 0 && currentTurnIndex < turns.length && (
          <motion.circle
            cx={scaleX(currentTurnIndex + 1)}
            cy={scaleY(turns[currentTurnIndex].integrityAfter)}
            r="2"
            fill="#00ccff"
            stroke="#00ccff60"
            strokeWidth="1"
            animate={{ r: [2, 3, 2] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          />
        )}

        {/* Gradient defs */}
        <defs>
          <linearGradient id="integrityGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#00ff88" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#00ff88" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>

      {/* Turn labels */}
      <div className="chart-x-labels">
        {Array.from({ length: totalTurns + 1 }).map((_, i) => (
          <span key={i} className="x-label">{i === 0 ? 'Start' : `T${i}`}</span>
        ))}
      </div>
    </div>
  );
}
