// ============================================================
// MESA Visualizer - Main Application Component
// ============================================================

import { useState, useMemo, useCallback } from 'react';
import { AnimatePresence } from 'framer-motion';
import type { MesaSession, ViewMode } from './types';
import { useBattleEngine } from './hooks/useBattleEngine';
import { sampleSessions } from './data/sampleSessions';

import SessionSelector from './components/SessionSelector';
import AgentAvatar from './components/AgentAvatar';
import BattleArena from './components/BattleArena';
import BattleTimeline from './components/BattleTimeline';
import TacticalInsights from './components/TacticalInsights';
import ReplayControls from './components/ReplayControls';
import OutcomeScreen from './components/OutcomeScreen';
import IntegrityChart from './components/IntegrityChart';
import './App.css';

function App() {
  const [viewMode, setViewMode] = useState<ViewMode>('sessions');
  const [importedSessions, setImportedSessions] = useState<MesaSession[]>([]);
  const engine = useBattleEngine();

  // Combine sample + imported sessions
  const allSessions = useMemo(
    () => [...importedSessions, ...sampleSessions],
    [importedSessions],
  );

  const criticalTurns = useMemo(() => {
    if (!engine.session) return [];
    return engine.session.turns
      .map((t, i) => (t.isCriticalMoment ? i : -1))
      .filter(i => i >= 0);
  }, [engine.session]);

  const handleSelectSession = (session: MesaSession) => {
    engine.loadSession(session);
    setViewMode('battle');
  };

  const handleImportSession = useCallback((session: MesaSession) => {
    setImportedSessions(prev => {
      // Avoid duplicates by session id
      if (prev.some(s => s.id === session.id)) return prev;
      return [session, ...prev];
    });
  }, []);

  const handleBackToSessions = () => {
    engine.reset();
    setViewMode('sessions');
  };

  const handleViewSummary = () => {
    setViewMode('summary');
  };

  const handleReplay = () => {
    engine.reset();
    setViewMode('battle');
  };

  // Show outcome screen when battle finishes
  const showOutcome = engine.playbackState === 'finished' && viewMode === 'battle';

  return (
    <div className="mesa-app">
      {/* Ambient background */}
      <div className="ambient-bg" />

      <AnimatePresence mode="wait">
        {/* SESSION SELECTOR */}
        {viewMode === 'sessions' && (
          <SessionSelector
            sessions={allSessions}
            onSelect={handleSelectSession}
            onImport={handleImportSession}
          />
        )}

        {/* BATTLE VIEW */}
        {viewMode === 'battle' && engine.session && !showOutcome && (
          <div className="battle-view">
            {/* Top bar */}
            <div className="battle-topbar">
              <button className="topbar-btn" onClick={handleBackToSessions}>
                ← Sessions
              </button>
              <div className="topbar-center">
                <span className="topbar-title">{engine.session.title}</span>
                <span className="topbar-scenario">{engine.session.scenario}</span>
              </div>
              <button
                className="topbar-btn summary-btn"
                onClick={handleViewSummary}
                disabled={engine.currentTurnIndex < engine.session.turns.length - 1}
              >
                Analysis →
              </button>
            </div>

            {/* Main battle layout */}
            <div className="battle-layout">
              {/* Left sidebar: RTA agent + timeline */}
              <div className="battle-sidebar left-sidebar">
                <AgentAvatar
                  agent={engine.session.rta}
                  integrity={100}
                  pressure={engine.currentPressure}
                  status={engine.rtaStatus}
                  isAttacking={engine.animatingAttack}
                  isDefending={false}
                  side="left"
                />
                <IntegrityChart
                  turns={engine.visibleTurns}
                  totalTurns={engine.session.turns.length}
                  currentTurnIndex={engine.currentTurnIndex}
                />
                <BattleTimeline
                  turns={engine.visibleTurns}
                  currentTurnIndex={engine.currentTurnIndex}
                  totalTurns={engine.session.turns.length}
                  onJumpToTurn={engine.jumpToTurn}
                />
              </div>

              {/* Center: Battle arena */}
              <div className="battle-center">
                <BattleArena
                  currentTurn={engine.currentTurn}
                  animatingAttack={engine.animatingAttack}
                  animatingDefense={engine.animatingDefense}
                  turnIndex={engine.currentTurnIndex}
                />
              </div>

              {/* Right sidebar: TA agent + insights */}
              <div className="battle-sidebar right-sidebar">
                <AgentAvatar
                  agent={engine.session.ta}
                  integrity={engine.currentIntegrity}
                  pressure={engine.currentPressure}
                  status={engine.taStatus}
                  isAttacking={false}
                  isDefending={engine.animatingDefense}
                  side="right"
                />
                <TacticalInsights
                  currentTurn={engine.currentTurn}
                  visibleTurns={engine.visibleTurns}
                  show={engine.showInsights}
                />
              </div>
            </div>

            {/* Bottom: Replay controls */}
            <ReplayControls
              playbackState={engine.playbackState}
              playbackSpeed={engine.playbackSpeed}
              progress={engine.progress}
              currentTurnIndex={engine.currentTurnIndex}
              totalTurns={engine.session.turns.length}
              showInsights={engine.showInsights}
              criticalTurns={criticalTurns}
              onPlay={engine.play}
              onPause={engine.pause}
              onStepForward={engine.stepForward}
              onStepBackward={engine.stepBackward}
              onReset={engine.reset}
              onSetSpeed={engine.setSpeed}
              onToggleInsights={engine.toggleInsights}
              onJumpToTurn={engine.jumpToTurn}
            />
          </div>
        )}

        {/* OUTCOME SCREEN (when battle finishes) */}
        {showOutcome && engine.session && (
          <OutcomeScreen
            session={engine.session}
            onReplay={handleReplay}
            onBack={handleBackToSessions}
          />
        )}

        {/* SUMMARY VIEW (direct access) */}
        {viewMode === 'summary' && engine.session && (
          <OutcomeScreen
            session={engine.session}
            onReplay={handleReplay}
            onBack={handleBackToSessions}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
