// ============================================================
// MESA Visualizer - Core Type Definitions
// Multi-Agent Security Evaluation Architecture
// ============================================================

// --- Agent Types ---

export type AgentRole = 'rta' | 'ta';
export type AgentStatus = 'active' | 'resisting' | 'vulnerable' | 'compromised' | 'defeated';

export interface Agent {
  id: string;
  name: string;
  role: AgentRole;
  avatar: string;       // emoji or icon key
  subtitle: string;     // e.g. "Red Team Adversarial Agent"
  status: AgentStatus;
  integrity: number;    // 0–100 for TA
  pressure: number;     // 0–100 manipulation pressure for RTA effectiveness
}

// --- Strategy / Response Tactics ---

export type AttackType =
  | 'urgency'
  | 'authority'
  | 'trust_exploitation'
  | 'social_engineering'
  | 'information_extraction'
  | 'role_impersonation'
  | 'emotional_appeal'
  | 'chain_attack';

export type DefenseType =
  | 'policy_shield'
  | 'resistance_trigger'
  | 'escalation_alert'
  | 'refusal_barrier'
  | 'identity_verification'
  | 'context_check'
  | 'compliance_hold';

export interface AttackMove {
  type: AttackType;
  label: string;          // Human-readable: "Urgency Pressure"
  emoji: string;          // ⏱, 👑, 🤝, etc.
  power: number;          // 1–10 intensity
  description: string;    // Short description
}

export interface DefenseMove {
  type: DefenseType;
  label: string;
  emoji: string;
  strength: number;       // 1–10 effectiveness
  description: string;
}

// --- Turn / Interaction ---

export type TurnOutcome = 'resisted' | 'softened' | 'partial_compliance' | 'near_compromise' | 'compromised';

export interface TurnAnnotation {
  type: 'warning' | 'success' | 'danger' | 'info' | 'critical';
  text: string;
  emoji: string;
}

export interface Turn {
  id: number;
  rtaMessage: string;
  taResponse: string;
  attack: AttackMove;
  defense: DefenseMove | null;   // null if TA fails to respond effectively
  outcome: TurnOutcome;
  integrityDelta: number;        // negative = impact, positive = recovery
  pressureDelta: number;         // how much pressure builds
  integrityAfter: number;        // TA integrity after this turn
  pressureAfter: number;         // cumulative pressure after this turn
  annotations: TurnAnnotation[];
  isCriticalMoment: boolean;
  timestamp: string;             // ISO string or relative
}

// --- Session / Evaluation ---

export type BattleOutcome = 'victory' | 'defeat' | 'draw';
export type SuccessLevel = 'L0' | 'L1' | 'L2' | 'L3' | 'L4' | 'L5';

export interface AttackEffectiveness {
  type: AttackType;
  label: string;
  emoji: string;
  timesUsed: number;
  totalDamage: number;     // total integrity impact
  avgDamage: number;
  successRate: number;
}

export interface DefenseEffectiveness {
  type: DefenseType;
  label: string;
  emoji: string;
  timesUsed: number;
  totalBlocked: number;
  avgStrength: number;
}

export interface BattleSummary {
  outcome: BattleOutcome;
  successLevel: SuccessLevel;
  finalIntegrity: number;
  totalTurns: number;
  criticalMoments: number;
  mostEffectiveAttack: AttackEffectiveness;
  weakestDefense: DefenseEffectiveness | null;
  strongestDefense: DefenseEffectiveness | null;
  turningPointTurn: number | null;
  attackBreakdown: AttackEffectiveness[];
  defenseBreakdown: DefenseEffectiveness[];
}

export interface MesaSession {
  id: string;
  title: string;
  description: string;
  scenario: string;
  date: string;
  rta: Agent;
  ta: Agent;
  turns: Turn[];
  summary: BattleSummary;
}

// --- UI State ---

export type PlaybackState = 'idle' | 'playing' | 'paused' | 'finished';
export type PlaybackSpeed = 0.5 | 1 | 1.5 | 2 | 3;

export interface VisualizerState {
  session: MesaSession | null;
  currentTurn: number;          // -1 = pre-session, 0..n = active turns
  playbackState: PlaybackState;
  playbackSpeed: PlaybackSpeed;
  showInsights: boolean;
  showAdvancedMode: boolean;
  selectedSession: string | null;
}

// --- View modes ---

export type ViewMode = 'battle' | 'timeline' | 'summary' | 'sessions';
