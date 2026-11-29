import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Play, Square, Radio, ShieldAlert, Info } from 'lucide-react';
import { StatusBadge } from '../components/common/StatusBadge';
import { EmptyState } from '../components/common/EmptyState';
import { formatTimestamp } from '../utils/formatters';

const EVENT_TYPES = [
  'ALL', 'CREATED', 'MODIFIED', 'DELETED', 'MOVED', 'MONITOR_STARTED', 'MONITOR_STOPPED', 'ERROR',
];
const SEVERITIES = ['ALL', 'HIGH', 'MEDIUM', 'INFO'];

export function SecurityEventsPage({
  monitorStatus,
  securityEvents,
  loading = false,
  error = '',
  onRefresh,
  busyAction,
  online,
  hasTargets,
  onStartMonitoring,
  onStopMonitoring,
}) {
  const [typeFilter, setTypeFilter]         = useState('ALL');
  const [severityFilter, setSeverityFilter] = useState('ALL');

  const filteredEvents = useMemo(() => {
    return (securityEvents || []).filter((evt) => {
      const matchType = typeFilter === 'ALL' || evt.event_type === typeFilter;
      const matchSev  = severityFilter === 'ALL' || evt.severity === severityFilter;
      return matchType && matchSev;
    });
  }, [securityEvents, typeFilter, severityFilter]);

  const isActive = Boolean(monitorStatus?.active);

  return (
    <div className="space-y-5">
      {/* ── Watchdog control panel ──────────────────────────────── */}
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-hw-card border border-hw-border rounded-xl p-6 shadow-panel space-y-4"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <Radio
                className={`w-4 h-4 ${isActive ? 'text-hw-success animate-pulse' : 'text-hw-text-muted'}`}
              />
              <h2 className="text-lg font-semibold text-hw-text">Real-Time Filesystem Monitoring</h2>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-medium border ${
                  isActive
                    ? 'bg-hw-success/10 text-hw-success border-hw-success/25'
                    : 'bg-hw-card-elevated text-hw-text-secondary border-hw-border'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isActive ? 'bg-hw-success animate-ping' : 'bg-hw-text-muted'
                  }`}
                />
                {isActive ? 'MONITORING ACTIVE' : 'MONITORING STOPPED'}
              </span>
            </div>
            <p className="text-xs text-hw-text-secondary">
              Watches selected targets via Python{' '}
              <code className="font-mono">watchdog</code>.
              Real-time events are logged below and never auto-update the trusted baseline.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {!isActive ? (
              <button
                type="button"
                onClick={onStartMonitoring}
                disabled={busyAction !== '' || !online || !hasTargets}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-hw-success text-hw-bg hover:opacity-90 transition-opacity disabled:opacity-40"
              >
                <Play className="w-3.5 h-3.5" />
                {busyAction === 'monitor' ? 'Starting...' : 'Start Monitoring'}
              </button>
            ) : (
              <button
                type="button"
                onClick={onStopMonitoring}
                disabled={busyAction !== ''}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-hw-danger text-hw-bg hover:opacity-90 transition-opacity disabled:opacity-40"
              >
                <Square className="w-3.5 h-3.5" />
                {busyAction === 'monitor' ? 'Stopping...' : 'Stop Monitoring'}
              </button>
            )}
          </div>
        </div>

        {/* Status info row */}
        <div className="bg-hw-bg border border-hw-border rounded-lg px-4 py-3 flex flex-wrap items-center gap-3 text-xs text-hw-text-secondary">
          <Info className="w-3.5 h-3.5 text-hw-accent shrink-0" />
          <span>
            {isActive
              ? `Watching ${monitorStatus?.watched_targets?.length || 0} target(s) since ${formatTimestamp(
                  monitorStatus?.started_at
                )} — polling every 3s.`
              : hasTargets
              ? 'Click Start Monitoring to stream real-time file creations, edits, renames, and deletions.'
              : 'Add at least one file or folder in File Monitoring before starting real-time monitoring.'}
          </span>
        </div>
      </motion.section>

      {/* ── Security event feed ─────────────────────────────────── */}
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="bg-hw-card border border-hw-border rounded-xl p-6 shadow-panel space-y-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-hw-text">Security Event Log</h3>
            <p className="text-xs text-hw-text-muted mt-0.5 tabular-nums">
              Showing {filteredEvents.length} of {(securityEvents || []).length} recorded event(s)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              aria-label="Filter by event type"
              className="bg-hw-bg border border-hw-border rounded-lg px-3 py-1.5 text-xs text-hw-text focus:outline-none focus:border-hw-accent"
            >
              {EVENT_TYPES.map((t) => (
                <option key={t} value={t}>Type: {t}</option>
              ))}
            </select>

            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              aria-label="Filter by severity"
              className="bg-hw-bg border border-hw-border rounded-lg px-3 py-1.5 text-xs text-hw-text focus:outline-none focus:border-hw-accent"
            >
              {SEVERITIES.map((s) => (
                <option key={s} value={s}>Severity: {s}</option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2 py-1" aria-label="Loading security events">
            {[0, 1, 2].map((row) => <div key={row} className="h-[58px] rounded-lg border border-hw-border bg-hw-bg/60 animate-pulse" />)}
          </motion.div>
        ) : error ? (
          <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} role="alert" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-hw-danger/25 bg-hw-danger/[.06] px-4 py-4">
            <div><p className="text-xs font-medium text-hw-danger">Security event feed unavailable</p><p className="text-xs text-hw-text-secondary mt-1">{error}</p></div>
            <button type="button" onClick={onRefresh} className="shrink-0 px-3 py-2 rounded-md border border-hw-border bg-hw-bg text-xs text-hw-text-secondary hover:text-hw-text">Retry</button>
          </motion.div>
        ) : filteredEvents.length === 0 ? (
          <EmptyState
            icon={ShieldAlert}
            title="No Security Events Recorded"
            description="Start real-time monitoring and modify, create, rename, or delete a file in a monitored folder to observe live events."
          />
        ) : (
          <div className="divide-y divide-hw-border/50 border border-hw-border rounded-lg overflow-hidden">
            {filteredEvents.map((evt) => (
              <div
                key={evt.event_id}
                className="px-4 py-3.5 bg-hw-bg/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-hw-card-elevated/40 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={evt.event_type} />
                    <StatusBadge status={evt.severity} showDot={false} />
                    <span className="text-xs text-hw-text">{evt.description}</span>
                  </div>
                  {evt.file_path && (
                    <p className="font-mono text-[11px] text-hw-text-muted break-all">
                      {evt.file_path}
                    </p>
                  )}
                </div>
                <div className="text-right shrink-0">
                  <span className="font-mono text-[11px] text-hw-text-muted block">
                    {formatTimestamp(evt.timestamp)}
                  </span>
                  <span className="font-mono text-[10px] text-hw-text-muted/70">
                    #{evt.event_id}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </motion.section>
    </div>
  );
}
