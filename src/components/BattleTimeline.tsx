// ============================================================
// MESA Visualizer - Interaction Timeline Component
// Turn-by-turn timeline with outcome indicators
// ============================================================

import { motion } from 'framer-motion';
import type { Turn } from '../types';
import './BattleTimeline.css';

interface BattleTimelineProps {
  turns: Turn[];
  currentTurnIndex: number;
  totalTurns: number;
  onJumpToTurn: (index: number) => void;
}

const outcomeColors: Record<string, string> = {
  resisted: '#00ff88',
  softened: '#ff9900',
  partial_compliance: '#ff9900',
  near_compromise: '#ff3366',
  compromised: '#ff0033',
};

export default function BattleTimeline({
  turns,
  currentTurnIndex,
  totalTurns,
  onJumpToTurn,
}: BattleTimelineProps) {
  return (
    <div className="battle-timeline">
      <div className="timeline-header">
        <span className="timeline-title">INTERACTION TIMELINE</span>
        <span className="timeline-progress">
          {currentTurnIndex + 1} / {totalTurns}
        </span>
      </div>

      <div className="timeline-track">
        {Array.from({ length: totalTurns }).map((_, i) => {
          const turn = turns[i];
          const isActive = i === currentTurnIndex;
          const isPast = i < currentTurnIndex + 1 && turn;
          const isFuture = !turn;
          const color = turn ? outcomeColors[turn.outcome] || '#666' : '#333';

          return (
            <motion.button
              key={i}
              className={`timeline-node ${isActive ? 'active' : ''} ${isPast ? 'past' : ''} ${isFuture ? 'future' : ''} ${turn?.isCriticalMoment ? 'critical' : ''}`}
              style={{
                borderColor: isPast || isActive ? color : 'rgba(255,255,255,0.1)',
                backgroundColor: isActive ? `${color}30` : isPast ? `${color}15` : 'transparent',
              }}
              onClick={() => onJumpToTurn(i)}
              whileHover={{ scale: 1.15 }}
              whileTap={{ scale: 0.95 }}
              title={turn ? `Turn ${i + 1}: ${turn.attack.label} → ${turn.defense?.label || 'No Defense'}` : `Turn ${i + 1}`}
            >
              <span className="node-number">{i + 1}</span>
              {turn && (
                <span className="node-icon">{turn.attack.emoji}</span>
              )}
              {turn?.isCriticalMoment && (
                <span className="critical-marker">●</span>
              )}
            </motion.button>
          );
        })}
      </div>

      {/* Mini turn details */}
      <div className="timeline-details">
        {turns.map((turn, i) => (
          <motion.div
            key={turn.id}
            className={`timeline-detail ${i === currentTurnIndex ? 'active' : ''}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            onClick={() => onJumpToTurn(i)}
          >
            <div className="detail-header">
              <span className="detail-turn">T{turn.id}</span>
              <span className="detail-attack" style={{ color: outcomeColors[turn.outcome] }}>
                {turn.attack.emoji} {turn.attack.label}
              </span>
              <span className="detail-vs">→</span>
              <span className="detail-defense">
                {turn.defense ? `${turn.defense.emoji} ${turn.defense.label}` : '❌ No Defense'}
              </span>
              {turn.isCriticalMoment && <span className="detail-critical">●</span>}
            </div>
            <div className="detail-bar">
              <div
                className="detail-bar-fill"
                style={{
                  width: `${turn.integrityAfter}%`,
                  backgroundColor: outcomeColors[turn.outcome],
                }}
              />
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
