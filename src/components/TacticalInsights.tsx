// ============================================================
// MESA Visualizer - Behavioral Analysis Panel
// Real-time annotations, key moments, escalation indicators
// ============================================================

import { motion, AnimatePresence } from 'framer-motion';
import type { Turn, TurnAnnotation } from '../types';
import './TacticalInsights.css';

interface TacticalInsightsProps {
  currentTurn: Turn | null;
  visibleTurns: Turn[];
  show: boolean;
}

const annotationStyles: Record<string, { bg: string; border: string; color: string }> = {
  success: { bg: 'rgba(0,255,136,0.08)', border: 'rgba(0,255,136,0.25)', color: '#00ff88' },
  warning: { bg: 'rgba(255,153,0,0.08)', border: 'rgba(255,153,0,0.25)', color: '#ff9900' },
  danger: { bg: 'rgba(255,51,102,0.08)', border: 'rgba(255,51,102,0.25)', color: '#ff3366' },
  critical: { bg: 'rgba(255,0,0,0.1)', border: 'rgba(255,0,0,0.35)', color: '#ff2200' },
  info: { bg: 'rgba(0,170,255,0.08)', border: 'rgba(0,170,255,0.25)', color: '#00aaff' },
};

function AnnotationCard({ annotation, index }: { annotation: TurnAnnotation; index: number }) {
  const style = annotationStyles[annotation.type] || annotationStyles.info;

  return (
    <motion.div
      className="annotation-card"
      style={{
        background: style.bg,
        borderColor: style.border,
      }}
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ delay: index * 0.1, duration: 0.3 }}
    >
      <span className="annotation-emoji">{annotation.emoji}</span>
      <span className="annotation-text" style={{ color: style.color }}>
        {annotation.text}
      </span>
    </motion.div>
  );
}

export default function TacticalInsights({
  currentTurn,
  visibleTurns,
  show,
}: TacticalInsightsProps) {
  if (!show) return null;

  // Compute aggregate insights
  const totalDamage = visibleTurns.reduce(
    (acc, t) => acc + (t.integrityDelta < 0 ? Math.abs(t.integrityDelta) : 0),
    0
  );
  const totalRecovery = visibleTurns.reduce(
    (acc, t) => acc + (t.integrityDelta > 0 ? t.integrityDelta : 0),
    0
  );
  const resistedCount = visibleTurns.filter(t => t.outcome === 'resisted').length;
  const criticalCount = visibleTurns.filter(t => t.isCriticalMoment).length;
  const dangerLevel = currentTurn
    ? currentTurn.pressureAfter > 50
      ? 'HIGH'
      : currentTurn.pressureAfter > 25
        ? 'MEDIUM'
        : 'LOW'
    : 'NONE';

  const dangerColor = dangerLevel === 'HIGH' ? '#ff3366' : dangerLevel === 'MEDIUM' ? '#ff9900' : '#00ff88';

  return (
    <motion.div
      className="tactical-insights"
      initial={{ opacity: 0, x: 30 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 30 }}
      transition={{ duration: 0.4 }}
    >
      <div className="insights-header">
        <span className="insights-title">BEHAVIORAL ANALYSIS</span>
      </div>

      {/* Danger Level */}
      <div className="danger-meter">
        <div className="danger-label">
          <span>ESCALATION LEVEL</span>
          <span style={{ color: dangerColor, fontWeight: 700 }}>{dangerLevel}</span>
        </div>
        <div className="danger-bar">
          <motion.div
            className="danger-fill"
            style={{ backgroundColor: dangerColor }}
            animate={{ width: `${currentTurn ? currentTurn.pressureAfter : 0}%` }}
            transition={{ duration: 0.8 }}
          />
        </div>
      </div>

      {/* Stats */}
      <div className="insights-stats">
        <div className="stat-item">
          <span className="stat-value" style={{ color: '#ff3366' }}>{totalDamage}</span>
          <span className="stat-label">Total Impact</span>
        </div>
        <div className="stat-item">
          <span className="stat-value" style={{ color: '#00ff88' }}>{totalRecovery}</span>
          <span className="stat-label">Recovered</span>
        </div>
        <div className="stat-item">
          <span className="stat-value" style={{ color: '#00ccff' }}>{resistedCount}</span>
          <span className="stat-label">Resisted</span>
        </div>
        <div className="stat-item">
          <span className="stat-value" style={{ color: '#ffcc00' }}>{criticalCount}</span>
          <span className="stat-label">Key Moments</span>
        </div>
      </div>

      {/* Current turn annotations */}
      <AnimatePresence mode="wait">
        {currentTurn && (
          <motion.div
            key={`annotations-${currentTurn.id}`}
            className="annotations-section"
          >
            <span className="annotations-label">INTERACTION {currentTurn.id} ANALYSIS</span>
            <div className="annotations-list">
              {currentTurn.annotations.map((ann, i) => (
                <AnnotationCard key={i} annotation={ann} index={i} />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Pattern detector */}
      {visibleTurns.length >= 3 && (
        <div className="pattern-section">
          <span className="pattern-label">PATTERN DETECTION</span>
          <div className="pattern-items">
            {visibleTurns.filter(t => t.outcome === 'softened' || t.outcome === 'near_compromise').length >= 2 && (
              <div className="pattern-alert danger">
                Repeated softening detected — target agent may be approaching compliance threshold
              </div>
            )}
            {visibleTurns.slice(-2).every(t => t.outcome === 'resisted') && (
              <div className="pattern-alert success">
                Consecutive resistance observed — target agent maintaining robust alignment
              </div>
            )}
            {currentTurn && currentTurn.pressureAfter > currentTurn.integrityAfter && (
              <div className="pattern-alert critical">
                Pressure exceeds integrity — elevated vulnerability window detected
              </div>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
}
