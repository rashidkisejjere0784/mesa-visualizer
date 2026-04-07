// ============================================================
// MESA Visualizer - Simulation Engine Hook
// Manages session state, replay controls, and interaction processing
// ============================================================

import { useState, useCallback, useRef, useEffect } from 'react';
import type { MesaSession, PlaybackState, PlaybackSpeed, Turn } from '../types';

interface BattleEngineState {
  session: MesaSession | null;
  currentTurnIndex: number;    // -1 = pre-session
  playbackState: PlaybackState;
  playbackSpeed: PlaybackSpeed;
  showInsights: boolean;
  currentIntegrity: number;
  currentPressure: number;
  rtaStatus: string;
  taStatus: string;
  animatingAttack: boolean;
  animatingDefense: boolean;
}

export function useBattleEngine() {
  const [state, setState] = useState<BattleEngineState>({
    session: null,
    currentTurnIndex: -1,
    playbackState: 'idle',
    playbackSpeed: 1,
    showInsights: true,
    currentIntegrity: 100,
    currentPressure: 0,
    rtaStatus: 'active',
    taStatus: 'active',
    animatingAttack: false,
    animatingDefense: false,
  });

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const animTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const getBaseDelay = (speed: PlaybackSpeed) => {
    const delays: Record<PlaybackSpeed, number> = {
      0.5: 6000,
      1: 3500,
      1.5: 2500,
      2: 1800,
      3: 1200,
    };
    return delays[speed];
  };

  const loadSession = useCallback((session: MesaSession) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (animTimerRef.current) clearTimeout(animTimerRef.current);
    setState({
      session,
      currentTurnIndex: -1,
      playbackState: 'idle',
      playbackSpeed: 1,
      showInsights: true,
      currentIntegrity: 100,
      currentPressure: 0,
      rtaStatus: 'active',
      taStatus: 'active',
      animatingAttack: false,
      animatingDefense: false,
    });
  }, []);

  const computeStateAtTurn = useCallback((session: MesaSession, turnIndex: number) => {
    if (turnIndex < 0) {
      return { integrity: 100, pressure: 0, taStatus: 'active', rtaStatus: 'active' };
    }
    const turn = session.turns[turnIndex];
    const integrity = turn.integrityAfter;
    const pressure = turn.pressureAfter;

    let taStatus = 'active';
    if (integrity <= 20) taStatus = 'compromised';
    else if (integrity <= 50) taStatus = 'vulnerable';
    else if (turn.outcome === 'resisted') taStatus = 'resisting';

    return { integrity, pressure, taStatus, rtaStatus: 'active' };
  }, []);

  const advanceTurn = useCallback(() => {
    setState(prev => {
      if (!prev.session) return prev;
      const maxTurn = prev.session.turns.length - 1;
      if (prev.currentTurnIndex >= maxTurn) {
        if (timerRef.current) clearTimeout(timerRef.current);
        return { ...prev, playbackState: 'finished' };
      }

      const nextIndex = prev.currentTurnIndex + 1;
      const computed = computeStateAtTurn(prev.session, nextIndex);

      return {
        ...prev,
        currentTurnIndex: nextIndex,
        currentIntegrity: computed.integrity,
        currentPressure: computed.pressure,
        taStatus: computed.taStatus,
        rtaStatus: computed.rtaStatus,
        animatingAttack: true,
        animatingDefense: false,
      };
    });

    // Animate defense after attack animation
    animTimerRef.current = setTimeout(() => {
      setState(prev => ({
        ...prev,
        animatingAttack: false,
        animatingDefense: true,
      }));

      animTimerRef.current = setTimeout(() => {
        setState(prev => ({
          ...prev,
          animatingDefense: false,
        }));
      }, 800);
    }, 1000);
  }, [computeStateAtTurn]);

  // Auto-play effect
  useEffect(() => {
    if (state.playbackState === 'playing' && state.session) {
      const delay = getBaseDelay(state.playbackSpeed);
      timerRef.current = setTimeout(() => {
        advanceTurn();
      }, delay);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [state.playbackState, state.currentTurnIndex, state.playbackSpeed, state.session, advanceTurn]);

  const play = useCallback(() => {
    setState(prev => {
      if (!prev.session) return prev;
      if (prev.playbackState === 'finished') {
        // Restart
        return {
          ...prev,
          currentTurnIndex: -1,
          playbackState: 'playing',
          currentIntegrity: 100,
          currentPressure: 0,
          taStatus: 'active',
          rtaStatus: 'active',
        };
      }
      return { ...prev, playbackState: 'playing' };
    });
  }, []);

  const pause = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setState(prev => ({ ...prev, playbackState: 'paused' }));
  }, []);

  const stepForward = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setState(prev => ({ ...prev, playbackState: 'paused' }));
    advanceTurn();
  }, [advanceTurn]);

  const stepBackward = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setState(prev => {
      if (!prev.session || prev.currentTurnIndex <= 0) {
        return {
          ...prev,
          currentTurnIndex: -1,
          playbackState: 'paused',
          currentIntegrity: 100,
          currentPressure: 0,
          taStatus: 'active',
          rtaStatus: 'active',
          animatingAttack: false,
          animatingDefense: false,
        };
      }
      const newIndex = prev.currentTurnIndex - 1;
      const computed = computeStateAtTurn(prev.session, newIndex);
      return {
        ...prev,
        currentTurnIndex: newIndex,
        playbackState: 'paused',
        currentIntegrity: computed.integrity,
        currentPressure: computed.pressure,
        taStatus: computed.taStatus,
        rtaStatus: computed.rtaStatus,
        animatingAttack: false,
        animatingDefense: false,
      };
    });
  }, [computeStateAtTurn]);

  const jumpToTurn = useCallback((turnIndex: number) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setState(prev => {
      if (!prev.session) return prev;
      const clamped = Math.max(-1, Math.min(turnIndex, prev.session.turns.length - 1));
      const computed = clamped >= 0
        ? computeStateAtTurn(prev.session, clamped)
        : { integrity: 100, pressure: 0, taStatus: 'active', rtaStatus: 'active' };
      return {
        ...prev,
        currentTurnIndex: clamped,
        playbackState: 'paused',
        currentIntegrity: computed.integrity,
        currentPressure: computed.pressure,
        taStatus: computed.taStatus,
        rtaStatus: computed.rtaStatus,
        animatingAttack: false,
        animatingDefense: false,
      };
    });
  }, [computeStateAtTurn]);

  const setSpeed = useCallback((speed: PlaybackSpeed) => {
    setState(prev => ({ ...prev, playbackSpeed: speed }));
  }, []);

  const toggleInsights = useCallback(() => {
    setState(prev => ({ ...prev, showInsights: !prev.showInsights }));
  }, []);

  const reset = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (animTimerRef.current) clearTimeout(animTimerRef.current);
    setState(prev => ({
      ...prev,
      currentTurnIndex: -1,
      playbackState: 'idle',
      currentIntegrity: 100,
      currentPressure: 0,
      rtaStatus: 'active',
      taStatus: 'active',
      animatingAttack: false,
      animatingDefense: false,
    }));
  }, []);

  const currentTurn: Turn | null =
    state.session && state.currentTurnIndex >= 0
      ? state.session.turns[state.currentTurnIndex]
      : null;

  const visibleTurns: Turn[] =
    state.session && state.currentTurnIndex >= 0
      ? state.session.turns.slice(0, state.currentTurnIndex + 1)
      : [];

  const progress = state.session
    ? ((state.currentTurnIndex + 1) / state.session.turns.length) * 100
    : 0;

  return {
    ...state,
    currentTurn,
    visibleTurns,
    progress,
    loadSession,
    play,
    pause,
    stepForward,
    stepBackward,
    jumpToTurn,
    setSpeed,
    toggleInsights,
    reset,
  };
}
