import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ScanLine, ShieldCheck, AlertTriangle, Clock, ChevronDown, ChevronRight, X } from 'lucide-react';
import { StatusBadge } from '../components/common/StatusBadge';
import { EmptyState } from '../components/common/EmptyState';
import { formatTimestamp, getFileName, shortHash, formatBytes } from '../utils/formatters';

// ── Scan Detail Modal ────────────────────────────────────────────
function ScanDetailModal({ scan, onClose }) {
  if (!scan) return null;
  const flagged  = (scan.results || []).filter((r) => r.status !== 'UNCHANGED');
  const unchanged = (scan.results || []).filter((r) => r.status === 'UNCHANGED');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        transition={{ duration: 0.18 }}
        className="w-full max-w-3xl bg-hw-card border border-hw-border rounded-xl shadow-modal flex flex-col max-h-[85vh]"
      >
        {/* Modal header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-hw-border shrink-0">
          <div>
            <h3 className="text-base font-semibold text-hw-text">
              Scan #{scan.scan_id} — Detail View
            </h3>
            <p className="text-xs text-hw-text-muted font-mono mt-0.5">
              {formatTimestamp(scan.scanned_at)} · {scan.files_scanned ?? Math.max(0, scan.total_files - (scan.deleted || 0))} file(s) scanned
              {scan.duration_seconds != null ? ` · ${Number(scan.duration_seconds).toFixed(3)}s` : ''}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <StatusBadge status={scan.overall_status} />
            <button type="button" onClick={onClose} className="text-hw-text-muted hover:text-hw-text">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Summary stats */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 px-6 py-4 border-b border-hw-border shrink-0">
          {[
            { label: 'Scanned',   value: scan.files_scanned ?? Math.max(0, scan.total_files - (scan.deleted || 0)), color: 'text-hw-text' },
            { label: 'Unchanged', value: scan.unchanged,   color: 'text-hw-success' },
            { label: 'Modified',  value: scan.modified,    color: 'text-hw-warning' },
            { label: 'Deleted',   value: scan.deleted,     color: 'text-hw-danger' },
            { label: 'New',       value: scan.new,         color: 'text-hw-accent' },
            { label: 'Errors',    value: scan.errors,      color: 'text-hw-danger' },
          ].map(({ label, value, color }) => (
            <div key={label} className="bg-hw-bg border border-hw-border rounded-lg px-3 py-2.5 text-center">
              <span className="text-[10px] text-hw-text-muted block">{label}</span>
              <span className={`text-xl font-semibold tabular-nums ${color}`}>{value}</span>
            </div>
          ))}
        </div>

        {/* Results list */}
        <div className="overflow-y-auto flex-1 px-6 py-4">
          {flagged.length > 0 && (
            <>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-hw-warning mb-2">
                Changes &amp; Anomalies ({flagged.length})
              </p>
              <div className="space-y-1.5 mb-5">
                {flagged.map((r) => (
                  <div
                    key={r.path}
                    className="flex items-start justify-between gap-3 bg-hw-bg border border-hw-border rounded-lg px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-hw-text">{getFileName(r.path)}</span>
                        <StatusBadge status={r.status} />
                      </div>
                      <p className="font-mono text-[10px] text-hw-text-muted truncate mt-0.5">{r.path}</p>
                    </div>
                    <span className="font-mono text-[10px] text-hw-text-muted shrink-0">
                      {r.current_sha256 ? shortHash(r.current_sha256, 6, 4) : r.error || '—'}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}

          {unchanged.length > 0 && (
            <>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-hw-text-muted mb-2">
                Verified Unchanged ({unchanged.length})
              </p>
              <div className="space-y-1">
                {unchanged.slice(0, 20).map((r) => (
                  <div
                    key={r.path}
                    className="flex items-center justify-between gap-3 bg-hw-bg/60 border border-hw-border/50 rounded px-3 py-2"
                  >
                    <span className="text-[11px] text-hw-text-secondary truncate">{r.path}</span>
                    <span className="font-mono text-[10px] text-hw-success shrink-0">✓ OK</span>
                  </div>
                ))}
                {unchanged.length > 20 && (
                  <p className="text-[11px] text-hw-text-muted text-center pt-1">
                    … and {unchanged.length - 20} more unchanged files
                  </p>
                )}
              </div>
            </>
          )}

          {(scan.results || []).length === 0 && (
            <p className="text-xs text-hw-text-muted text-center py-8">
              No detailed results stored for this scan.
            </p>
          )}
        </div>
      </motion.div>
    </div>
  );
}

// ── Main page ────────────────────────────────────────────────────
export function IntegrityScansPage({
  dashboard,
  scanHistory,
  busyAction,
  online,
  loading = false,
  error = '',
  onRefresh,
  onRunScan,
  onInspectFile,
}) {
  const [selectedScan, setSelectedScan] = useState(null);
  const latestScan   = dashboard?.latest_scan;
  const flaggedFiles = (latestScan?.results || []).filter((r) => r.status !== 'UNCHANGED');

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-2">
        <div><p className="eyebrow mb-2">Verification / SHA-256</p><h2 className="text-[26px] sm:text-[32px] font-semibold tracking-[-.04em] leading-tight">Integrity scans</h2><p className="text-sm text-hw-text-secondary mt-2">Compare current file fingerprints with the trusted baseline.</p></div>
        <div className="text-[10px] font-mono text-hw-text-muted">{scanHistory.length} SCAN{scanHistory.length === 1 ? '' : 'S'} RECORDED</div>
      </div>
      {/* ── Scan command panel ──────────────────────────────────── */}
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-hw-bg-secondary border border-hw-border rounded-xl p-6 sm:p-7 relative overflow-hidden"
      >
        <div className="absolute right-[-34px] top-[-82px] w-64 h-64 rounded-full border border-hw-accent/[.07] pointer-events-none" />
        <div className="absolute right-[-4px] top-[-52px] w-48 h-48 rounded-full border border-hw-accent/[.07] pointer-events-none" />
        {busyAction === 'scan' && (
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: '200%' }}
            transition={{ repeat: Infinity, duration: 1.2, ease: 'linear' }}
            className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-hw-accent to-transparent"
          />
        )}

        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className={`relative w-[58px] h-[58px] rounded-full border border-hw-accent/20 bg-hw-accent/[.045] grid place-items-center shrink-0 ${busyAction === 'scan' ? 'animate-pulse' : ''}`}>
              <div className="absolute inset-[6px] rounded-full border border-hw-accent/20" />
              <div className="absolute inset-[13px] rounded-full border border-hw-accent/30" />
              <ScanLine className="w-5 h-5 text-hw-accent" strokeWidth={1.7} />
            </div>
            <div>
              <p className="eyebrow !text-[9px]">{busyAction === 'scan' ? 'ENGINE ACTIVE' : latestScan ? 'LATEST RESULT' : 'READY WHEN YOU ARE'}</p>
              <h3 className="text-lg font-semibold text-hw-text mt-1">{busyAction === 'scan' ? 'Verifying monitored files' : latestScan ? `Scan #${latestScan.scan_id}` : 'Manual integrity verification'}</h3>
              <p className="text-xs text-hw-text-secondary mt-1">{busyAction === 'scan' ? 'The local engine is comparing hashes. Results will appear when the scan completes.' : latestScan ? `Completed ${formatTimestamp(latestScan.scanned_at)} · ${latestScan.total_files} file(s) evaluated` : 'Compare current SHA-256 fingerprints against your trusted baseline.'}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onRunScan}
            disabled={busyAction !== '' || !online || !dashboard?.baseline_exists}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold bg-hw-accent text-hw-bg hover:bg-hw-accent-hover transition-colors disabled:opacity-40"
          >
            <ScanLine className={`w-4 h-4 ${busyAction === 'scan' ? 'animate-pulse' : ''}`} />
            {busyAction === 'scan' ? 'Scan in progress…' : 'Run integrity scan'}
          </button>
        </div>

        {latestScan && (
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 mt-6 pt-5 border-t border-hw-border">
            {[
              { label: 'Status',    content: <StatusBadge status={latestScan.overall_status} /> },
              { label: 'Scanned',   value: latestScan.total_files,  color: 'text-hw-text' },
              { label: 'Unchanged', value: latestScan.unchanged,    color: 'text-hw-success' },
              { label: 'Modified',  value: latestScan.modified,     color: 'text-hw-warning' },
              { label: 'Deleted',   value: latestScan.deleted,      color: 'text-hw-danger' },
              { label: 'New',       value: latestScan.new,          color: 'text-hw-accent' },
            ].map(({ label, value, color, content }) => (
              <div key={label} className="bg-hw-bg border border-hw-border rounded-lg p-3">
                <span className="text-[11px] text-hw-text-muted">{label}</span>
                <div className="mt-1.5">
                  {content || (
                    <p className={`text-lg font-semibold tabular-nums ${color}`}>{value}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </motion.section>

      {/* ── Detected changes ────────────────────────────────────── */}
      {latestScan && flaggedFiles.length > 0 && (
        <section className="bg-hw-card border border-hw-warning/30 rounded-xl overflow-hidden shadow-panel">
          <div className="px-5 py-3.5 bg-hw-warning/5 border-b border-hw-border flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-hw-warning" />
            <h3 className="text-sm font-semibold text-hw-text">
              Detected Changes &amp; Anomalies ({flaggedFiles.length})
            </h3>
          </div>
          <div className="divide-y divide-hw-border/50">
            {flaggedFiles.map((item) => (
              <div
                key={item.path}
                onClick={() => onInspectFile(item)}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-hw-card-elevated/40 cursor-pointer transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs font-medium text-hw-text">{getFileName(item.path)}</span>
                    <StatusBadge status={item.status} />
                  </div>
                  <p className="font-mono text-[11px] text-hw-text-muted truncate mt-1">{item.path}</p>
                </div>
                <div className="font-mono text-[11px] text-hw-text-secondary shrink-0">
                  {item.current_sha256
                    ? `Current: ${shortHash(item.current_sha256, 8, 6)}`
                    : item.error || 'Missing on disk'}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── Scan History Table ───────────────────────────────────── */}
      <section className="bg-hw-card border border-hw-border rounded-xl shadow-panel overflow-hidden">
        <div className="px-5 py-4 border-b border-hw-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-hw-accent" />
            <h3 className="text-sm font-semibold text-hw-text">Scan Execution History</h3>
          </div>
          <span className="text-xs font-mono text-hw-text-muted tabular-nums">
            {scanHistory.length} recorded
          </span>
        </div>

        {loading ? (
          <div className="space-y-2 p-5" aria-label="Loading scan history">
            {[0, 1, 2].map((row) => <div key={row} className="h-11 rounded-md bg-hw-bg border border-hw-border animate-pulse" />)}
          </div>
        ) : error ? (
          <div role="alert" className="m-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-hw-danger/25 bg-hw-danger/[.06] px-4 py-4">
            <div><p className="text-xs font-medium text-hw-danger">Scan history unavailable</p><p className="text-xs text-hw-text-secondary mt-1">{error}</p></div>
            <button type="button" onClick={onRefresh} className="px-3 py-2 rounded-md border border-hw-border bg-hw-bg text-xs text-hw-text-secondary hover:text-hw-text">Retry</button>
          </div>
        ) : scanHistory.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={ShieldCheck}
              title="No Integrity Scans Recorded"
              description="Create a baseline and run your first integrity scan to populate the history."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-hw-bg text-hw-text-muted border-b border-hw-border uppercase text-[10px]">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Scan ID</th>
                  <th className="px-4 py-2.5 font-medium">Timestamp</th>
                  <th className="px-4 py-2.5 font-medium">Duration</th>
                  <th className="px-4 py-2.5 font-medium">Files scanned</th>
                  <th className="px-4 py-2.5 font-medium">Result</th>
                  <th className="px-4 py-2.5 font-medium">Unchanged</th>
                  <th className="px-4 py-2.5 font-medium">Modified</th>
                  <th className="px-4 py-2.5 font-medium">Deleted</th>
                  <th className="px-4 py-2.5 font-medium">New</th>
                  <th className="px-4 py-2.5 font-medium">Errors</th>
                  <th className="px-4 py-2.5 font-medium text-right">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hw-border/50 tabular-nums">
                {scanHistory.map((scan) => (
                  <tr
                    key={scan.scan_id}
                    className="hover:bg-hw-card-elevated/40 transition-colors"
                  >
                    <td className="px-4 py-3 font-mono text-hw-text">#{scan.scan_id}</td>
                    <td className="px-4 py-3 font-mono text-hw-text-secondary">
                      {formatTimestamp(scan.scanned_at)}
                    </td>
                    <td className="px-4 py-3 font-mono text-hw-text-secondary">
                      {scan.duration_seconds != null ? `${Number(scan.duration_seconds).toFixed(3)}s` : '—'}
                    </td>
                    <td className="px-4 py-3 font-mono text-hw-text-secondary">
                      {scan.files_scanned ?? Math.max(0, scan.total_files - (scan.deleted || 0))}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={scan.overall_status} />
                    </td>
                    <td className="px-4 py-3 text-hw-success">{scan.unchanged}</td>
                    <td className="px-4 py-3 text-hw-warning">{scan.modified}</td>
                    <td className="px-4 py-3 text-hw-danger">{scan.deleted}</td>
                    <td className="px-4 py-3 text-hw-accent">{scan.new}</td>
                    <td className="px-4 py-3 text-hw-danger">{scan.errors ?? 0}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedScan(scan)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-hw-bg hover:bg-hw-card-elevated border border-hw-border text-[11px] text-hw-text-secondary hover:text-hw-text transition-colors"
                      >
                        <ChevronRight className="w-3 h-3" />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Scan detail modal */}
      <AnimatePresence>
        {selectedScan && (
          <ScanDetailModal scan={selectedScan} onClose={() => setSelectedScan(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}
