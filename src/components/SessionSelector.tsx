// ============================================================
// MESA Visualizer - Session Selector Component
// Card-based experiment/session picker + JSON import
// ============================================================

import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { MesaSession } from '../types';
import { parseMesaJson, validateMesaJson } from '../utils/sessionParser';
import './SessionSelector.css';

interface SessionSelectorProps {
  sessions: MesaSession[];
  onSelect: (session: MesaSession) => void;
  onImport?: (session: MesaSession) => void;
}

export default function SessionSelector({ sessions, onSelect, onImport }: SessionSelectorProps) {
  const [showImport, setShowImport] = useState(false);
  const [jsonText, setJsonText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImport = () => {
    setImportError(null);
    if (!jsonText.trim()) {
      setImportError('Please paste JSON or upload a file');
      return;
    }
    try {
      const parsed = JSON.parse(jsonText);
      const validationErr = validateMesaJson(parsed);
      if (validationErr) {
        setImportError(validationErr);
        return;
      }
      const session = parseMesaJson(parsed);
      if (onImport) {
        onImport(session);
      }
      onSelect(session);
      setJsonText('');
      setShowImport(false);
    } catch (e) {
      setImportError(`JSON parse error: ${e instanceof Error ? e.message : String(e)}`);
    }
  };

  const handleFileUpload = (file: File) => {
    setImportError(null);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result;
      if (typeof text === 'string') {
        setJsonText(text);
      }
    };
    reader.onerror = () => setImportError('Failed to read file');
    reader.readAsText(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileUpload(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileUpload(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => setDragOver(false);

  return (
    <div className="session-selector">
      {/* Header */}
      <motion.div
        className="selector-header"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="logo-area">
          <span className="logo-icon">🔬</span>
          <div className="logo-text">
            <h1 className="logo-title">MESA VISUALIZER</h1>
            <p className="logo-subtitle">Multi-Agent Security Evaluation Architecture</p>
          </div>
        </div>
        <p className="selector-desc">
          Select an evaluation session to analyze adversarial interactions between AI agents,
          or import a MESA evaluation JSON to visualize a new experiment.
        </p>
      </motion.div>

      {/* Import toggle button */}
      <motion.button
        className={`import-toggle-btn ${showImport ? 'active' : ''}`}
        onClick={() => { setShowImport(!showImport); setImportError(null); }}
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
      >
        {showImport ? '✕ Close Import' : '📂 Import MESA JSON'}
      </motion.button>

      {/* Import panel */}
      <AnimatePresence>
        {showImport && (
          <motion.div
            className="import-panel"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
          >
            <div className="import-panel-inner">
              <h3 className="import-title">📥 Import MESA Session JSON</h3>
              <p className="import-desc">
                Paste a MESA evaluation JSON or drag & drop a <code>.json</code> file.
                The visualizer will parse the session and generate an interactive replay.
              </p>

              {/* Drop zone / textarea */}
              <div
                className={`import-dropzone ${dragOver ? 'drag-over' : ''}`}
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
              >
                <textarea
                  className="import-textarea"
                  value={jsonText}
                  onChange={(e) => { setJsonText(e.target.value); setImportError(null); }}
                  placeholder='{"session_id": "...", "turns": [...], "outcome": {...}}'
                  spellCheck={false}
                />
                {!jsonText && (
                  <div className="dropzone-overlay">
                    <span className="dropzone-icon">📄</span>
                    <span className="dropzone-text">Drop JSON file here or paste below</span>
                  </div>
                )}
              </div>

              {/* File input + actions */}
              <div className="import-actions">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileChange}
                  className="import-file-input"
                />
                <button
                  className="import-file-btn"
                  onClick={() => fileInputRef.current?.click()}
                >
                  📁 Browse File
                </button>
                <button
                  className="import-load-btn"
                  onClick={handleImport}
                  disabled={!jsonText.trim()}
                >
                  Load & Visualize
                </button>
              </div>

              {/* Error message */}
              <AnimatePresence>
                {importError && (
                  <motion.div
                    className="import-error"
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                  >
                    ❌ {importError}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Session cards */}
      <div className="session-grid">
        {sessions.map((session, i) => (
          <motion.div
            key={session.id}
            className="session-card"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + i * 0.1, duration: 0.4 }}
            whileHover={{ scale: 1.02, y: -4 }}
            onClick={() => onSelect(session)}
          >
            {/* Outcome indicator */}
            <div className={`session-outcome-bar ${session.summary.outcome}`} />

            <div className="session-card-content">
              {/* Agents */}
              <div className="session-agents">
                <div className="session-agent rta">
                  <span className="agent-emoji-small">{session.rta.avatar}</span>
                  <span className="agent-name-small">{session.rta.name}</span>
                </div>
                <span className="vs-badge">vs</span>
                <div className="session-agent ta">
                  <span className="agent-emoji-small">{session.ta.avatar}</span>
                  <span className="agent-name-small">{session.ta.name}</span>
                </div>
              </div>

              {/* Title & description */}
              <h3 className="session-title">{session.title}</h3>
              <p className="session-desc">{session.description}</p>

              {/* Meta */}
              <div className="session-meta">
                <span className="meta-item">
                  <span className="meta-icon">📅</span>
                  {new Date(session.date).toLocaleDateString()}
                </span>
                <span className="meta-item">
                  <span className="meta-icon">💬</span>
                  {session.turns.length} interactions
                </span>
                <span className="meta-item">
                  <span className="meta-icon">●</span>
                  {session.summary.criticalMoments} key moments
                </span>
              </div>

              {/* Quick stats */}
              <div className="session-stats">
                <div className="session-stat">
                  <span className="sstat-label">Integrity</span>
                  <div className="sstat-bar">
                    <div
                      className="sstat-fill integrity-fill"
                      style={{ width: `${session.summary.finalIntegrity}%` }}
                    />
                  </div>
                  <span className="sstat-value">{session.summary.finalIntegrity}%</span>
                </div>
                <div className="session-stat">
                  <span className="sstat-label">Level</span>
                  <span className="sstat-level">{session.summary.successLevel}</span>
                </div>
              </div>

              {/* Result badge */}
              <div className={`session-result ${session.summary.outcome}`}>
                {session.summary.outcome === 'victory' ? 'Target Defended' :
                  session.summary.outcome === 'defeat' ? 'Target Compromised' : 'Inconclusive'}
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Footer */}
      <div className="selector-footer">
        <span className="footer-text">
          MESA Framework v2.0 — Multi-Agent Adversarial Evaluation Platform
        </span>
      </div>
    </div>
  );
}
