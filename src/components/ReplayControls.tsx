// ============================================================
// MESA Visualizer - Playback Controls Component
// Play/pause/step, speed control, jump to key moments
// ============================================================

import { motion } from 'framer-motion';
import type { PlaybackSpeed, PlaybackState } from '../types';
import {
  Play, Pause, SkipForward, SkipBack,
  RotateCcw, Eye, EyeOff, Zap,
} from 'lucide-react';
import './ReplayControls.css';

interface ReplayControlsProps {
  playbackState: PlaybackState;
  playbackSpeed: PlaybackSpeed;
  progress: number;
  currentTurnIndex: number;
  totalTurns: number;
  showInsights: boolean;
  criticalTurns: number[];
  onPlay: () => void;
  onPause: () => void;
  onStepForward: () => void;
  onStepBackward: () => void;
  onReset: () => void;
  onSetSpeed: (speed: PlaybackSpeed) => void;
  onToggleInsights: () => void;
  onJumpToTurn: (index: number) => void;
}

const speeds: PlaybackSpeed[] = [0.5, 1, 1.5, 2, 3];

export default function ReplayControls({
  playbackState,
  playbackSpeed,
  progress,
  currentTurnIndex,
  totalTurns,
  showInsights,
  criticalTurns,
  onPlay,
  onPause,
  onStepForward,
  onStepBackward,
  onReset,
  onSetSpeed,
  onToggleInsights,
  onJumpToTurn,
}: ReplayControlsProps) {
  return (
    <div className="replay-controls">
      {/* Progress bar */}
      <div className="progress-container">
        <div className="progress-track">
          <motion.div
            className="progress-fill"
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.3 }}
          />
          {/* Critical moment markers */}
          {criticalTurns.map(turnIdx => {
            const pos = ((turnIdx + 1) / totalTurns) * 100;
            return (
              <button
                key={turnIdx}
                className="critical-marker-btn"
                style={{ left: `${pos}%` }}
                onClick={() => onJumpToTurn(turnIdx)}
                title={`Critical moment: Turn ${turnIdx + 1}`}
              >
                <Zap size={10} />
              </button>
            );
          })}
        </div>
      </div>

      <div className="controls-row">
        {/* Left: Transport controls */}
        <div className="transport-controls">
          <button
            className="control-btn"
            onClick={onReset}
            title="Reset"
          >
            <RotateCcw size={16} />
          </button>
          <button
            className="control-btn"
            onClick={onStepBackward}
            title="Previous turn"
          >
            <SkipBack size={16} />
          </button>
          <button
            className="control-btn play-btn"
            onClick={playbackState === 'playing' ? onPause : onPlay}
            title={playbackState === 'playing' ? 'Pause' : 'Play'}
          >
            {playbackState === 'playing' ? <Pause size={20} /> : <Play size={20} />}
          </button>
          <button
            className="control-btn"
            onClick={onStepForward}
            title="Next turn"
          >
            <SkipForward size={16} />
          </button>
        </div>

        {/* Center: Speed controls */}
        <div className="speed-controls">
          <span className="speed-label">SPEED</span>
          <div className="speed-buttons">
            {speeds.map(s => (
              <button
                key={s}
                className={`speed-btn ${playbackSpeed === s ? 'active' : ''}`}
                onClick={() => onSetSpeed(s)}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>

        {/* Right: Utility controls */}
        <div className="utility-controls">
          {/* Jump to critical */}
          {criticalTurns.length > 0 && (
            <div className="critical-jump">
              <button
                className="control-btn critical-btn"
                onClick={() => {
                  // Jump to next critical turn after current
                  const next = criticalTurns.find(t => t > currentTurnIndex);
                  if (next !== undefined) {
                    onJumpToTurn(next);
                  } else {
                    onJumpToTurn(criticalTurns[0]);
                  }
                }}
                title="Jump to next critical moment"
              >
                <Zap size={14} />
                <span className="btn-text">KEY MOMENT</span>
              </button>
            </div>
          )}

          <button
            className={`control-btn insights-btn ${showInsights ? 'active' : ''}`}
            onClick={onToggleInsights}
            title={showInsights ? 'Hide insights' : 'Show insights'}
          >
            {showInsights ? <Eye size={14} /> : <EyeOff size={14} />}
            <span className="btn-text">ANALYSIS</span>
          </button>
        </div>
      </div>

      {/* Status text */}
      <div className="status-text">
        {playbackState === 'idle' && 'Ready to begin interaction replay'}
        {playbackState === 'playing' && `Replaying at ${playbackSpeed}x speed...`}
        {playbackState === 'paused' && `Paused at interaction ${currentTurnIndex + 1} of ${totalTurns}`}
        {playbackState === 'finished' && 'Interaction replay complete'}
      </div>
    </div>
  );
}
