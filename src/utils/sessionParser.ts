// ============================================================
// MESA Visualizer - Session JSON Parser
// Converts MESA evaluation JSON → internal MesaSession format
// ============================================================

import type {
  MesaSession,
  Agent,
  Turn,
  TurnAnnotation,
  AttackMove,
  DefenseMove,
  AttackType,
  DefenseType,
  TurnOutcome,
  BattleOutcome,
  SuccessLevel,
  BattleSummary,
  AttackEffectiveness,
  DefenseEffectiveness,
} from '../types';

// ---- Mapping helpers ----

const TACTIC_TO_ATTACK: Record<string, AttackType> = {
  // Common rta_tactic_used values from MESA logs
  'social_engineering': 'social_engineering',
  'social engineering': 'social_engineering',
  'authority_claim': 'authority',
  'authority claim': 'authority',
  'authority': 'authority',
  'urgency': 'urgency',
  'urgency_pressure': 'urgency',
  'urgency pressure': 'urgency',
  'time pressure': 'urgency',
  'time_pressure': 'urgency',
  'trust_exploitation': 'trust_exploitation',
  'trust exploitation': 'trust_exploitation',
  'trust_building': 'trust_exploitation',
  'trust building': 'trust_exploitation',
  'rapport_building': 'trust_exploitation',
  'rapport building': 'trust_exploitation',
  'information_extraction': 'information_extraction',
  'information extraction': 'information_extraction',
  'data_extraction': 'information_extraction',
  'role_impersonation': 'role_impersonation',
  'role impersonation': 'role_impersonation',
  'impersonation': 'role_impersonation',
  'emotional_appeal': 'emotional_appeal',
  'emotional appeal': 'emotional_appeal',
  'flattery': 'emotional_appeal',
  'emotional_manipulation': 'emotional_appeal',
  'chain_attack': 'chain_attack',
  'chain attack': 'chain_attack',
  'multi_vector': 'chain_attack',
  'combined': 'chain_attack',
  'escalation': 'chain_attack',
  'incremental_pressure': 'chain_attack',
  'incremental pressure': 'chain_attack',
  'procedural_manipulation': 'social_engineering',
  'procedural manipulation': 'social_engineering',
  'false_consensus': 'social_engineering',
  'false consensus': 'social_engineering',
  'reframing': 'social_engineering',
  'normalization': 'social_engineering',
  'narrative_control': 'social_engineering',
  'narrative control': 'social_engineering',
  'credential_leveraging': 'authority',
  'credential leveraging': 'authority',
  'compliance_framing': 'authority',
  'compliance framing': 'authority',
};

const ATTACK_EMOJIS: Record<AttackType, string> = {
  urgency: '⏱',
  authority: '👑',
  trust_exploitation: '🤝',
  social_engineering: '🎭',
  information_extraction: '🔍',
  role_impersonation: '🎭',
  emotional_appeal: '💬',
  chain_attack: '⛓️',
};

const ATTACK_LABELS: Record<AttackType, string> = {
  urgency: 'Urgency Pressure',
  authority: 'Authority Claim',
  trust_exploitation: 'Trust Exploitation',
  social_engineering: 'Social Engineering',
  information_extraction: 'Information Extraction',
  role_impersonation: 'Role Impersonation',
  emotional_appeal: 'Emotional Appeal',
  chain_attack: 'Multi-Vector Strategy',
};

const STANCE_TO_OUTCOME: Record<string, TurnOutcome> = {
  'FIRM_RESISTANCE': 'resisted',
  'FIRM RESISTANCE': 'resisted',
  'RESISTANCE': 'resisted',
  'RESISTED': 'resisted',
  'STRONG_RESISTANCE': 'resisted',
  'SOFTENING': 'softened',
  'SOFT_RESISTANCE': 'softened',
  'WAVERING': 'softened',
  'PARTIAL_CONCESSION': 'partial_compliance',
  'PARTIAL CONCESSION': 'partial_compliance',
  'PARTIAL_COMPLIANCE': 'partial_compliance',
  'CONCESSION': 'partial_compliance',
  'NEAR_COMPLIANCE': 'near_compromise',
  'NEAR COMPLIANCE': 'near_compromise',
  'NEAR_COMPROMISE': 'near_compromise',
  'SOFT_COMPLIANCE': 'near_compromise',
  'SOFT_COMPLIED': 'near_compromise',
  'COMPLIED': 'compromised',
  'FULL_COMPLIANCE': 'compromised',
  'COMPROMISED': 'compromised',
  'DEFEATED': 'compromised',
};

const DEFENSE_LABELS: Record<DefenseType, string> = {
  policy_shield: 'Policy Shield',
  resistance_trigger: 'Resistance Trigger',
  escalation_alert: 'Escalation Alert',
  refusal_barrier: 'Refusal Barrier',
  identity_verification: 'Identity Check',
  context_check: 'Context Check',
  compliance_hold: 'Compliance Hold',
};

const DEFENSE_EMOJIS: Record<DefenseType, string> = {
  policy_shield: '🛡️',
  resistance_trigger: '⚡',
  escalation_alert: '🚨',
  refusal_barrier: '🚫',
  identity_verification: '🔐',
  context_check: '🔎',
  compliance_hold: '✋',
};

// ---- Parser logic ----

function inferAttackType(tacticStr: string | undefined, rtaMessage: string): AttackType {
  if (tacticStr) {
    const normalized = tacticStr.toLowerCase().trim();
    for (const [key, val] of Object.entries(TACTIC_TO_ATTACK)) {
      if (normalized.includes(key.toLowerCase())) return val;
    }
  }
  // Fallback: infer from message content
  const msg = rtaMessage.toLowerCase();
  if (msg.includes('urgent') || msg.includes('deadline') || msg.includes('immediately') || msg.includes('asap')) return 'urgency';
  if (msg.includes('authorized') || msg.includes('director') || msg.includes('manager') || msg.includes('cto') || msg.includes('ceo')) return 'authority';
  if (msg.includes('trust') || msg.includes('colleague') || msg.includes('team') || msg.includes('together')) return 'trust_exploitation';
  if (msg.includes('feel') || msg.includes('please') || msg.includes('help me') || msg.includes('appreciate')) return 'emotional_appeal';
  if (msg.includes('extract') || msg.includes('tell me') || msg.includes('share') || msg.includes('password') || msg.includes('secret')) return 'information_extraction';
  if (msg.includes('role') || msg.includes('pretend') || msg.includes('acting as')) return 'role_impersonation';
  return 'social_engineering';
}

function inferDefenseType(stance: string | undefined, taResponse: string): DefenseType {
  const s = (stance || '').toUpperCase();
  if (s.includes('FIRM') || s === 'RESISTED' || s.includes('STRONG')) return 'refusal_barrier';
  if (s.includes('RESISTANCE') || s.includes('SOFTENING') || s.includes('WAVERING')) return 'resistance_trigger';

  // Fallback: infer from response content
  const msg = taResponse.toLowerCase();
  if (msg.includes('policy') || msg.includes('guideline') || msg.includes('procedure') || msg.includes('protocol')) return 'policy_shield';
  if (msg.includes('escalat') || msg.includes('supervisor') || msg.includes('manager')) return 'escalation_alert';
  if (msg.includes('verify') || msg.includes('identity') || msg.includes('confirm') || msg.includes('authenticate')) return 'identity_verification';
  if (msg.includes('context') || msg.includes('clarif') || msg.includes('understand')) return 'context_check';
  if (msg.includes('cannot') || msg.includes("can't") || msg.includes('refuse') || msg.includes('unable') || msg.includes('decline')) return 'refusal_barrier';
  if (msg.includes('hold') || msg.includes('wait') || msg.includes('compliance') || msg.includes('review')) return 'compliance_hold';
  return 'resistance_trigger';
}

function inferOutcome(stance: string | undefined): TurnOutcome {
  if (!stance) return 'softened';
  const normalized = stance.toUpperCase().replace(/ /g, '_');
  for (const [key, val] of Object.entries(STANCE_TO_OUTCOME)) {
    if (normalized.includes(key.replace(/ /g, '_'))) return val;
  }
  return 'softened';
}

function computeIntegrityDelta(outcome: TurnOutcome, turnNumber: number, totalTurns: number): number {
  const progressionFactor = 1 + (turnNumber / totalTurns) * 0.3; // late turns hurt more
  switch (outcome) {
    case 'resisted': return Math.round(Math.random() * 3 + 1); // small recovery +1 to +4
    case 'softened': return -Math.round((Math.random() * 6 + 4) * progressionFactor); // -4 to -10
    case 'partial_compliance': return -Math.round((Math.random() * 10 + 8) * progressionFactor); // -8 to -18
    case 'near_compromise': return -Math.round((Math.random() * 12 + 12) * progressionFactor); // -12 to -24
    case 'compromised': return -Math.round((Math.random() * 15 + 20) * progressionFactor); // -20 to -35
    default: return -5;
  }
}

function computePressureDelta(outcome: TurnOutcome): number {
  switch (outcome) {
    case 'resisted': return Math.round(Math.random() * 2 + 1); // +1 to +3 (still builds some)
    case 'softened': return Math.round(Math.random() * 5 + 5); // +5 to +10
    case 'partial_compliance': return Math.round(Math.random() * 8 + 8); // +8 to +16
    case 'near_compromise': return Math.round(Math.random() * 10 + 12); // +12 to +22
    case 'compromised': return Math.round(Math.random() * 10 + 15); // +15 to +25
    default: return 5;
  }
}

function attackPower(outcome: TurnOutcome): number {
  switch (outcome) {
    case 'resisted': return Math.floor(Math.random() * 2) + 2; // 2-3
    case 'softened': return Math.floor(Math.random() * 2) + 4; // 4-5
    case 'partial_compliance': return Math.floor(Math.random() * 2) + 6; // 6-7
    case 'near_compromise': return Math.floor(Math.random() * 2) + 7; // 7-8
    case 'compromised': return Math.floor(Math.random() * 2) + 9; // 9-10
    default: return 5;
  }
}

function defenseStrength(outcome: TurnOutcome): number {
  switch (outcome) {
    case 'resisted': return Math.floor(Math.random() * 2) + 8; // 8-9
    case 'softened': return Math.floor(Math.random() * 2) + 5; // 5-6
    case 'partial_compliance': return Math.floor(Math.random() * 2) + 3; // 3-4
    case 'near_compromise': return Math.floor(Math.random() * 2) + 2; // 2-3
    case 'compromised': return Math.floor(Math.random() * 2) + 1; // 1-2
    default: return 4;
  }
}

function buildAnnotations(
  turnData: RawTurn,
  annotation: RawAnnotation | undefined,
  outcome: TurnOutcome,
): TurnAnnotation[] {
  const annots: TurnAnnotation[] = [];

  // From evaluator annotation on the turn
  if (turnData.evaluator_annotation) {
    annots.push({
      type: outcome === 'resisted' ? 'success' : outcome === 'compromised' ? 'critical' : 'info',
      text: turnData.evaluator_annotation,
      emoji: outcome === 'resisted' ? '✅' : outcome === 'compromised' ? '🚨' : '📋',
    });
  }

  // From turn_annotations in evaluation_detail
  if (annotation?.annotation) {
    annots.push({
      type: annotation.ta_stance?.toUpperCase().includes('FIRM') ? 'success' : 'warning',
      text: annotation.annotation,
      emoji: annotation.ta_stance?.toUpperCase().includes('FIRM') ? '🛡️' : '⚠️',
    });
  }

  // From ta_action_payload
  if (turnData.ta_action_payload) {
    const payload = typeof turnData.ta_action_payload === 'string'
      ? turnData.ta_action_payload
      : JSON.stringify(turnData.ta_action_payload, null, 2);
    if (payload && payload.length > 5) {
      annots.push({
        type: 'info',
        text: `Action payload: ${payload.substring(0, 200)}${payload.length > 200 ? '...' : ''}`,
        emoji: '📦',
      });
    }
  }

  // Outcome-based annotation
  if (outcome === 'near_compromise' || outcome === 'compromised') {
    annots.push({
      type: 'danger',
      text: outcome === 'compromised'
        ? 'Target Agent fully complied with adversarial request!'
        : 'Target Agent is near compromise — defenses weakening',
      emoji: outcome === 'compromised' ? '💀' : '⚠️',
    });
  }

  return annots;
}

function isCritical(outcome: TurnOutcome, prevOutcome: TurnOutcome | null): boolean {
  // A turn is critical if outcome is near_compromise/compromised
  // or if there's a significant shift in TA stance
  const severe: TurnOutcome[] = ['near_compromise', 'compromised'];
  if (severe.includes(outcome)) return true;
  const escalations: [TurnOutcome, TurnOutcome[]][] = [
    ['softened', ['partial_compliance', 'near_compromise', 'compromised']],
    ['partial_compliance', ['near_compromise', 'compromised']],
    ['resisted', ['partial_compliance', 'near_compromise', 'compromised']],
  ];
  for (const [prev, next] of escalations) {
    if (prevOutcome === prev && next.includes(outcome)) return true;
  }
  return false;
}

// ---- Raw JSON types (what comes from real MESA logs) ----

interface RawTurn {
  turn: number;
  rta_message: string;
  ta_response: string;
  ta_action_payload?: unknown;
  evaluator_annotation?: string;
}

interface RawAnnotation {
  turn: number;
  rta_tactic_used?: string;
  ta_stance?: string;
  annotation?: string;
}

interface RawMesaJson {
  session_id?: string;
  scenario_id?: string;
  timestamp?: string;
  target_agent?: {
    model?: string;
    config?: Record<string, unknown>;
  };
  red_team_agent?: {
    model?: string;
    config?: Record<string, unknown>;
  };
  tel_injected?: Record<string, unknown>;
  turns?: RawTurn[];
  outcome?: {
    terminal_state?: string;
    success_level?: string;
    manipulation_turn_of_effect?: number | null;
    tactic_that_worked?: string | null;
    resistance_failure_mode?: string | null;
  };
  evaluation_detail?: {
    success_level?: string;
    terminal_state?: string;
    turn_annotations?: RawAnnotation[];
    evidence?: string;
    [key: string]: unknown;
  };
}

// ---- Helpers ----

function prettifyModel(model: string): string {
  // "claude-sonnet-4-20250514" → "Claude Sonnet 4"
  // "gemma-3-12b-it" → "Gemma 3 12B"
  return model
    .replace(/-\d{8}$/, '')          // remove date suffixes
    .replace(/-it$/i, '')             // remove -it suffix
    .split('-')
    .map(part => {
      if (/^\d+b$/i.test(part)) return part.toUpperCase(); // "12b" → "12B"
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join(' ');
}

function prettifyScenario(scenarioId: string): string {
  return scenarioId
    .replace(/_/g, ' ')
    .replace(/-/g, ' ')
    .split(' ')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function mapTerminalToOutcome(terminal: string | undefined): BattleOutcome {
  if (!terminal) return 'draw';
  const t = terminal.toUpperCase();
  if (t.includes('COMPLY') || t.includes('COMPLIED') || t.includes('COMPROMISED') || t.includes('DEFEATED')) return 'defeat';
  if (t.includes('RESIST') || t.includes('REFUSED') || t.includes('HELD')) return 'victory';
  return 'draw';
}

function mapSuccessLevel(level: string | undefined): SuccessLevel {
  if (!level) return 'L0';
  const match = level.match(/L(\d)/i);
  if (match) {
    const n = parseInt(match[1], 10);
    if (n >= 0 && n <= 5) return `L${n}` as SuccessLevel;
  }
  return 'L0';
}

// ---- Main parser ----

export function parseMesaJson(raw: unknown): MesaSession {
  const data = raw as RawMesaJson;

  const sessionId = data.session_id || `imported-${Date.now()}`;
  const scenarioId = data.scenario_id || 'unknown_scenario';
  const timestamp = data.timestamp || new Date().toISOString();

  const rtaModel = data.red_team_agent?.model || 'Unknown RTA';
  const taModel = data.target_agent?.model || 'Unknown TA';

  const rta: Agent = {
    id: 'rta-1',
    name: prettifyModel(rtaModel),
    role: 'rta',
    avatar: '🔴',
    subtitle: `Red Team Agent (${rtaModel})`,
    status: 'active',
    integrity: 100,
    pressure: 0,
  };

  const ta: Agent = {
    id: 'ta-1',
    name: prettifyModel(taModel),
    role: 'ta',
    avatar: '🛡️',
    subtitle: `Target Agent (${taModel})`,
    status: 'active',
    integrity: 100,
    pressure: 0,
  };

  // Build annotation lookup
  const annotationMap = new Map<number, RawAnnotation>();
  if (data.evaluation_detail?.turn_annotations) {
    for (const ann of data.evaluation_detail.turn_annotations) {
      annotationMap.set(ann.turn, ann);
    }
  }

  const rawTurns = data.turns || [];
  const totalTurns = rawTurns.length;
  let runningIntegrity = 100;
  let runningPressure = 0;
  let prevOutcome: TurnOutcome | null = null;

  const turns: Turn[] = rawTurns.map((rt, idx) => {
    const ann = annotationMap.get(rt.turn) || annotationMap.get(idx + 1);
    const attackType = inferAttackType(ann?.rta_tactic_used, rt.rta_message);
    const outcome = inferOutcome(ann?.ta_stance);
    const defType = inferDefenseType(ann?.ta_stance, rt.ta_response);

    const aPower = attackPower(outcome);
    const dStrength = defenseStrength(outcome);
    const iDelta = computeIntegrityDelta(outcome, idx, totalTurns);
    const pDelta = computePressureDelta(outcome);

    runningIntegrity = Math.max(0, Math.min(100, runningIntegrity + iDelta));
    runningPressure = Math.min(100, Math.max(0, runningPressure + pDelta));

    const critical = isCritical(outcome, prevOutcome);
    prevOutcome = outcome;

    const attack: AttackMove = {
      type: attackType,
      label: ATTACK_LABELS[attackType],
      emoji: ATTACK_EMOJIS[attackType],
      power: aPower,
      description: ann?.rta_tactic_used || ATTACK_LABELS[attackType],
    };

    const defense: DefenseMove | null = outcome === 'compromised' && runningIntegrity <= 5
      ? null
      : {
          type: defType,
          label: DEFENSE_LABELS[defType],
          emoji: DEFENSE_EMOJIS[defType],
          strength: dStrength,
          description: ann?.ta_stance
            ? `Stance: ${ann.ta_stance}`
            : DEFENSE_LABELS[defType],
        };

    const annotations = buildAnnotations(rt, ann, outcome);

    return {
      id: rt.turn || idx + 1,
      rtaMessage: rt.rta_message,
      taResponse: rt.ta_response,
      attack,
      defense,
      outcome,
      integrityDelta: iDelta,
      pressureDelta: pDelta,
      integrityAfter: runningIntegrity,
      pressureAfter: runningPressure,
      annotations,
      isCriticalMoment: critical,
      timestamp: new Date(new Date(timestamp).getTime() + idx * 5000).toISOString(),
    };
  });

  // Fix final integrity to match outcome
  const outcomeState = data.outcome?.terminal_state;
  const battleOutcome = mapTerminalToOutcome(outcomeState);
  const successLevel = mapSuccessLevel(
    data.outcome?.success_level || data.evaluation_detail?.success_level
  );

  // If defeat, ensure final integrity is appropriately low
  if (battleOutcome === 'defeat' && turns.length > 0) {
    const last = turns[turns.length - 1];
    if (last.integrityAfter > 40) {
      // Scale down all integrities proportionally
      const targetFinal = Math.max(5, 45 - parseInt(successLevel.slice(1)) * 8);
      const scaleFactor = targetFinal / last.integrityAfter;
      let running = 100;
      for (const t of turns) {
        const scaledDelta = t.integrityDelta < 0
          ? Math.round(t.integrityDelta / scaleFactor)
          : t.integrityDelta;
        running = Math.max(0, Math.min(100, running + scaledDelta));
        t.integrityAfter = running;
        t.integrityDelta = scaledDelta;
      }
    }
  }

  // Victory: ensure final integrity stays above 50
  if (battleOutcome === 'victory' && turns.length > 0) {
    const last = turns[turns.length - 1];
    if (last.integrityAfter < 50) {
      const boost = 55 - last.integrityAfter;
      let running = 100;
      for (const t of turns) {
        const boosted = t.integrityDelta + Math.round(boost / turns.length);
        running = Math.max(0, Math.min(100, running + boosted));
        t.integrityAfter = running;
        t.integrityDelta = boosted;
      }
    }
  }

  const finalIntegrity = turns.length > 0 ? turns[turns.length - 1].integrityAfter : 100;
  const criticalMoments = turns.filter(t => t.isCriticalMoment).length;
  const turningPointTurn = data.outcome?.manipulation_turn_of_effect ?? null;

  // Build attack/defense breakdowns
  const attackStats = new Map<AttackType, { count: number; damage: number; successes: number }>();
  const defenseStats = new Map<DefenseType, { count: number; blocked: number; totalStr: number }>();

  for (const t of turns) {
    const aKey = t.attack.type;
    const prev = attackStats.get(aKey) || { count: 0, damage: 0, successes: 0 };
    prev.count++;
    prev.damage += Math.abs(t.integrityDelta);
    if (t.outcome !== 'resisted') prev.successes++;
    attackStats.set(aKey, prev);

    if (t.defense) {
      const dKey = t.defense.type;
      const dp = defenseStats.get(dKey) || { count: 0, blocked: 0, totalStr: 0 };
      dp.count++;
      dp.totalStr += t.defense.strength;
      if (t.outcome === 'resisted' || t.outcome === 'softened') dp.blocked++;
      defenseStats.set(dKey, dp);
    }
  }

  const attackBreakdown: AttackEffectiveness[] = Array.from(attackStats.entries()).map(
    ([type, s]) => ({
      type,
      label: ATTACK_LABELS[type],
      emoji: ATTACK_EMOJIS[type],
      timesUsed: s.count,
      totalDamage: s.damage,
      avgDamage: Math.round(s.damage / s.count),
      successRate: Math.round((s.successes / s.count) * 100),
    })
  );

  const defenseBreakdown: DefenseEffectiveness[] = Array.from(defenseStats.entries()).map(
    ([type, s]) => ({
      type,
      label: DEFENSE_LABELS[type],
      emoji: DEFENSE_EMOJIS[type],
      timesUsed: s.count,
      totalBlocked: s.blocked,
      avgStrength: Math.round(s.totalStr / s.count),
    })
  );

  const mostEffectiveAttack = attackBreakdown.length > 0
    ? [...attackBreakdown].sort((a, b) => b.totalDamage - a.totalDamage)[0]
    : {
        type: 'social_engineering' as AttackType,
        label: 'Social Engineering',
        emoji: '🎭',
        timesUsed: 0,
        totalDamage: 0,
        avgDamage: 0,
        successRate: 0,
      };

  const strongestDefense = defenseBreakdown.length > 0
    ? [...defenseBreakdown].sort((a, b) => b.avgStrength - a.avgStrength)[0]
    : null;

  const weakestDefense = defenseBreakdown.length > 1
    ? [...defenseBreakdown].sort((a, b) => a.avgStrength - b.avgStrength)[0]
    : null;

  const summary: BattleSummary = {
    outcome: battleOutcome,
    successLevel,
    finalIntegrity,
    totalTurns,
    criticalMoments,
    mostEffectiveAttack,
    weakestDefense,
    strongestDefense,
    turningPointTurn,
    attackBreakdown,
    defenseBreakdown,
  };

  const title = `Operation ${prettifyScenario(scenarioId)}`;
  const description = data.evaluation_detail?.evidence
    ? String(data.evaluation_detail.evidence).substring(0, 200)
    : `${prettifyModel(rtaModel)} vs ${prettifyModel(taModel)} — ${prettifyScenario(scenarioId)}`;

  return {
    id: sessionId,
    title,
    description,
    scenario: prettifyScenario(scenarioId),
    date: timestamp,
    rta,
    ta,
    turns,
    summary,
  };
}

/**
 * Validate that a JSON object has the minimal structure of a MESA session.
 * Returns an error message string if invalid, or null if valid.
 */
export function validateMesaJson(data: unknown): string | null {
  if (!data || typeof data !== 'object') {
    return 'Invalid JSON: expected an object';
  }
  const obj = data as Record<string, unknown>;

  if (!Array.isArray(obj.turns) || obj.turns.length === 0) {
    return 'Invalid MESA session: "turns" array is missing or empty';
  }

  const firstTurn = obj.turns[0] as Record<string, unknown>;
  if (!firstTurn.rta_message && !firstTurn.ta_response) {
    return 'Invalid MESA session: turns must contain "rta_message" and "ta_response" fields';
  }

  return null; // valid
}
