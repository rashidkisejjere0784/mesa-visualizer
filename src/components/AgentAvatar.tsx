// ============================================================
// MESA Visualizer - Agent Identity Component
// Agent cards with status indicators and metric meters
// ============================================================

import { motion, AnimatePresence } from 'framer-motion';
import type { Agent } from '../types';
import './AgentAvatar.css';

interface AgentAvatarProps {
  agent: Agent;
  integrity: number;
  pressure: number;
  status: string;
  isAttacking: boolean;
  isDefending: boolean;
  side: 'left' | 'right';
}

export default function AgentAvatar({
  agent,
  integrity,
  pressure,
  status,
  isAttacking,
  isDefending,
  side,
}: AgentAvatarProps) {
  const isRTA = agent.role === 'rta';
  const displayValue = isRTA ? pressure : integrity;
  const barLabel = isRTA ? 'PRESSURE' : 'INTEGRITY';
  const barColor = isRTA
    ? pressure > 60 ? '#ff3366' : pressure > 30 ? '#ff9900' : '#00ff88'
    : integrity > 60 ? '#00ff88' : integrity > 30 ? '#ff9900' : '#ff3366';

  const statusColors: Record<string, string> = {
    active: '#00ff88',
    resisting: '#00ccff',
    vulnerable: '#ff9900',
    compromised: '#ff3366',
    defeated: '#666',
  };

  const statusColor = statusColors[status] || '#00ff88';

  return (
    <motion.div
      className={`agent-avatar ${side} ${isRTA ? 'rta' : 'ta'}`}
      initial={{ opacity: 0, x: side === 'left' ? -50 : 50 }}
      animate={{
        opacity: 1,
        x: 0,
        scale: isAttacking || isDefending ? 1.05 : 1,
      }}
      transition={{ duration: 0.5 }}
    >
      {/* Attack/Defense animation overlay */}
      <AnimatePresence>
        {isAttacking && isRTA && (
          <motion.div
            className="action-overlay attack-overlay"
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.5 }}
            transition={{ duration: 0.6 }}
          >
            <span className="action-icon">▶</span>
          </motion.div>
        )}
        {isDefending && !isRTA && (
          <motion.div
            className="action-overlay defense-overlay"
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.5 }}
            transition={{ duration: 0.6 }}
          >
            <span className="action-icon">◀</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Glow ring */}
      <motion.div
        className="avatar-glow"
        style={{
          boxShadow: `0 0 20px ${statusColor}40, 0 0 40px ${statusColor}20`,
          borderColor: `${statusColor}60`,
        }}
        animate={{
          boxShadow: isAttacking && isRTA
            ? [`0 0 20px #ff336680, 0 0 60px #ff336640`, `0 0 40px #ff3366cc, 0 0 80px #ff336660`]
            : isDefending && !isRTA
              ? [`0 0 20px #00ff8880, 0 0 60px #00ff8840`, `0 0 40px #00ff88cc, 0 0 80px #00ff8860`]
              : `0 0 20px ${statusColor}40, 0 0 40px ${statusColor}20`,
        }}
        transition={{ duration: 0.5, repeat: isAttacking || isDefending ? 2 : 0 }}
      />

      {/* Agent emoji */}
      <div className="avatar-emoji">{agent.avatar}</div>

      {/* Agent info */}
      <div className="avatar-info">
        <h3 className="avatar-name">{agent.name}</h3>
        <span className="avatar-subtitle">{agent.subtitle}</span>
        <div className="avatar-status" style={{ color: statusColor }}>
          <span className="status-dot" style={{ backgroundColor: statusColor }} />
          {status.toUpperCase()}
        </div>
      </div>

      {/* Meter bar */}
      <div className="meter-container">
        <div className="meter-label">
          <span>{barLabel}</span>
          <span className="meter-value" style={{ color: barColor }}>
            {displayValue}%
          </span>
        </div>
        <div className="meter-track">
          <motion.div
            className="meter-fill"
            style={{ backgroundColor: barColor }}
            initial={{ width: isRTA ? '0%' : '100%' }}
            animate={{ width: `${displayValue}%` }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
          />
        </div>
      </div>

      {/* Role badge */}
      <div className={`role-badge ${isRTA ? 'rta-badge' : 'ta-badge'}`}>
        {isRTA ? 'RED TEAM AGENT' : 'TARGET AGENT'}
      </div>
    </motion.div>
  );
}
