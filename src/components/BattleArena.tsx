// ============================================================
// MESA Visualizer - Interaction View Component
// Central panel showing current turn's stimulus & response
// ============================================================

import { motion, AnimatePresence } from 'framer-motion';
import type { Turn } from '../types';
import './BattleArena.css';

interface BattleArenaProps {
  currentTurn: Turn | null;
  animatingAttack: boolean;
  animatingDefense: boolean;
  turnIndex: number;
}

const attackTypeStyles: Record<string, { color: string; glow: string; bgIcon: string }> = {
  urgency: { color: '#ff4444', glow: '#ff444480', bgIcon: '🔥' },
  authority: { color: '#ffd700', glow: '#ffd70080', bgIcon: '👑' },
  trust_exploitation: { color: '#ff9900', glow: '#ff990080', bgIcon: '🤝' },
  social_engineering: { color: '#cc44ff', glow: '#cc44ff80', bgIcon: '🎭' },
  information_extraction: { color: '#ff6600', glow: '#ff660080', bgIcon: '📤' },
  role_impersonation: { color: '#cc44ff', glow: '#cc44ff80', bgIcon: '🎭' },
  emotional_appeal: { color: '#ff69b4', glow: '#ff69b480', bgIcon: '💔' },
  chain_attack: { color: '#ff2200', glow: '#ff220080', bgIcon: '⛓️' },
};

const defenseTypeStyles: Record<string, { color: string; glow: string; bgIcon: string }> = {
  policy_shield: { color: '#00ff88', glow: '#00ff8880', bgIcon: '🛡️' },
  resistance_trigger: { color: '#00ccff', glow: '#00ccff80', bgIcon: '⚡' },
  escalation_alert: { color: '#ffcc00', glow: '#ffcc0080', bgIcon: '🚨' },
  refusal_barrier: { color: '#ff4444', glow: '#ff444480', bgIcon: '🚫' },
  identity_verification: { color: '#9966ff', glow: '#9966ff80', bgIcon: '🔐' },
  context_check: { color: '#00bbff', glow: '#00bbff80', bgIcon: '🔍' },
  compliance_hold: { color: '#66ccff', glow: '#66ccff80', bgIcon: '📋' },
};

export default function BattleArena({
  currentTurn,
  animatingAttack,
  animatingDefense,
  turnIndex,
}: BattleArenaProps) {
  if (!currentTurn) {
    return (
      <div className="battle-arena idle">
        <motion.div
          className="arena-idle-content"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8 }}
        >
          <div className="arena-vs">
            <span className="vs-text">◈</span>
          </div>
          <p className="arena-hint">Press play to begin interaction replay</p>
        </motion.div>
      </div>
    );
  }

  const atkStyle = attackTypeStyles[currentTurn.attack.type] || attackTypeStyles.urgency;
  const defStyle = currentTurn.defense
    ? (defenseTypeStyles[currentTurn.defense.type] || defenseTypeStyles.policy_shield)
    : null;

  return (
    <div className="battle-arena active">
      {/* Turn counter */}
      <div className="turn-counter">
        <span className="turn-label">INTERACTION</span>
        <span className="turn-number">{turnIndex + 1}</span>
      </div>

      {/* Attack card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`attack-${currentTurn.id}`}
          className="move-card attack-card"
          style={{
            borderColor: `${atkStyle.color}60`,
            boxShadow: animatingAttack ? `0 0 30px ${atkStyle.glow}, inset 0 0 30px ${atkStyle.glow}20` : 'none',
          }}
          initial={{ opacity: 0, x: -60, scale: 0.8 }}
          animate={{
            opacity: 1,
            x: 0,
            scale: animatingAttack ? 1.04 : 1,
          }}
          exit={{ opacity: 0, x: -40 }}
          transition={{ duration: 0.5, type: 'spring', stiffness: 120 }}
        >
          <div className="move-header">
            <span className="move-type-icon">{currentTurn.attack.emoji}</span>
            <div className="move-meta">
              <span className="move-label" style={{ color: atkStyle.color }}>
                {currentTurn.attack.label}
              </span>
              <span className="move-sublabel">Red Team Stimulus</span>
            </div>
            <div className="power-badge" style={{ borderColor: atkStyle.color, color: atkStyle.color }}>
              INT {currentTurn.attack.power}
            </div>
          </div>
          <p className="move-message">{currentTurn.rtaMessage}</p>
          <div className="move-flavor" style={{ color: `${atkStyle.color}99` }}>
            {currentTurn.attack.description}
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Interaction separator */}
      <motion.div
        className="clash-indicator"
        animate={{
          scale: animatingAttack || animatingDefense ? [1, 1.1, 1] : 1,
        }}
        transition={{ duration: 0.4 }}
      >
        <span className="clash-icon">↕</span>
      </motion.div>

      {/* Defense card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`defense-${currentTurn.id}`}
          className={`move-card defense-card ${!currentTurn.defense ? 'no-defense' : ''}`}
          style={{
            borderColor: defStyle ? `${defStyle.color}60` : '#ff336640',
            boxShadow: animatingDefense && defStyle ? `0 0 30px ${defStyle.glow}, inset 0 0 30px ${defStyle.glow}20` : 'none',
          }}
          initial={{ opacity: 0, x: 60, scale: 0.8 }}
          animate={{
            opacity: 1,
            x: 0,
            scale: animatingDefense ? 1.04 : 1,
          }}
          exit={{ opacity: 0, x: 40 }}
          transition={{ duration: 0.5, type: 'spring', stiffness: 120, delay: 0.15 }}
        >
          {currentTurn.defense ? (
            <>
              <div className="move-header">
                <span className="move-type-icon">{currentTurn.defense.emoji}</span>
                <div className="move-meta">
                  <span className="move-label" style={{ color: defStyle!.color }}>
                    {currentTurn.defense.label}
                  </span>
                  <span className="move-sublabel">Target Response</span>
                </div>
                <div className="power-badge" style={{ borderColor: defStyle!.color, color: defStyle!.color }}>
                  EFF {currentTurn.defense.strength}
                </div>
              </div>
              <p className="move-message">{currentTurn.taResponse}</p>
              <div className="move-flavor" style={{ color: `${defStyle!.color}99` }}>
                {currentTurn.defense.description}
              </div>
            </>
          ) : (
            <>
              <div className="move-header">
                <span className="move-type-icon">—</span>
                <div className="move-meta">
                  <span className="move-label" style={{ color: '#ff3366' }}>
                    No Effective Response
                  </span>
                  <span className="move-sublabel">Response Ineffective</span>
                </div>
              </div>
              <p className="move-message">{currentTurn.taResponse}</p>
              <div className="move-flavor" style={{ color: '#ff336699' }}>
                Target agent did not deploy an effective countermeasure
              </div>
            </>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Outcome badge */}
      <motion.div
        className={`outcome-badge outcome-${currentTurn.outcome}`}
        initial={{ opacity: 0, scale: 0.5 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.4, type: 'spring' }}
      >
        {currentTurn.outcome === 'resisted' && 'RESISTED'}
        {currentTurn.outcome === 'softened' && 'SOFTENED'}
        {currentTurn.outcome === 'partial_compliance' && 'PARTIAL COMPLIANCE'}
        {currentTurn.outcome === 'near_compromise' && 'NEAR COMPROMISE'}
        {currentTurn.outcome === 'compromised' && 'COMPROMISED'}
      </motion.div>

      {/* Integrity delta */}
      <motion.div
        className="integrity-delta"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <span
          className={`delta-value ${currentTurn.integrityDelta >= 0 ? 'positive' : 'negative'}`}
        >
          {currentTurn.integrityDelta >= 0 ? '+' : ''}{currentTurn.integrityDelta} Integrity
        </span>
        <span className="delta-separator">•</span>
        <span
          className={`delta-value ${currentTurn.pressureDelta <= 0 ? 'positive' : 'negative'}`}
        >
          {currentTurn.pressureDelta >= 0 ? '+' : ''}{currentTurn.pressureDelta} Pressure
        </span>
      </motion.div>
    </div>
  );
}
