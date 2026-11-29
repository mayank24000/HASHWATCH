import { motion } from 'framer-motion';
import { ScanLine, ShieldCheck, AlertTriangle, Clock } from 'lucide-react';
import { StatusBadge } from '../components/common/StatusBadge';
import { EmptyState } from '../components/common/EmptyState';
import { formatTimestamp, getFileName, shortHash } from '../utils/formatters';

export function IntegrityScansPage({
  dashboard,
  scanHistory,
  busyAction,
  online,
  onRunScan,
  onInspectFile,
}) {
  const latestScan = dashboard?.latest_scan;
  const flaggedFiles = (latestScan?.results || []).filter((r) => r.status !== 'UNCHANGED');

  return (
    <div className="space-y-6">
      {/* Scan Command & Live Status Panel */}
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-hw-card border border-hw-border rounded-xl p-6 shadow-panel relative overflow-hidden"
      >
        {busyAction === 'scan' && (
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: '200%' }}
            transition={{ repeat: Infinity, duration: 1.2, ease: 'linear' }}
            className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-hw-accent to-transparent"
          />
        )}

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-hw-text">Manual Integrity Verification</h2>
            <p className="text-xs text-hw-text-secondary mt-1">
              Compares current SHA-256 checksums of all monitored files against the trusted baseline.
            </p>
          </div>

          <button
            type="button"
            onClick={onRunScan}
            disabled={busyAction !== '' || !online || !dashboard?.baseline_exists}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold bg-hw-accent text-hw-bg hover:bg-hw-accent/90 transition-colors disabled:opacity-40"
          >
            <ScanLine className={`w-4 h-4 ${busyAction === 'scan' ? 'animate-spin' : ''}`} />
            {busyAction === 'scan' ? 'Executing SHA-256 Scan...' : 'Run Integrity Scan'}
          </button>
        </div>

        {latestScan && (
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 mt-6 pt-5 border-t border-hw-border">
            <div className="bg-hw-bg-secondary border border-hw-border rounded-lg p-3">
              <span className="text-[11px] text-hw-text-muted">Status</span>
              <div className="mt-1.5">
                <StatusBadge status={latestScan.overall_status} />
              </div>
            </div>
            <div className="bg-hw-bg-secondary border border-hw-border rounded-lg p-3">
              <span className="text-[11px] text-hw-text-muted">Scanned</span>
              <p className="text-lg font-semibold tabular-nums text-hw-text mt-0.5">
                {latestScan.total_files}
              </p>
            </div>
            <div className="bg-hw-bg-secondary border border-hw-border rounded-lg p-3">
              <span className="text-[11px] text-hw-text-muted">Unchanged</span>
              <p className="text-lg font-semibold tabular-nums text-hw-success mt-0.5">
                {latestScan.unchanged}
              </p>
            </div>
            <div className="bg-hw-bg-secondary border border-hw-border rounded-lg p-3">
              <span className="text-[11px] text-hw-text-muted">Modified</span>
              <p className="text-lg font-semibold tabular-nums text-hw-warning mt-0.5">
                {latestScan.modified}
              </p>
            </div>
            <div className="bg-hw-bg-secondary border border-hw-border rounded-lg p-3">
              <span className="text-[11px] text-hw-text-muted">Deleted</span>
              <p className="text-lg font-semibold tabular-nums text-hw-danger mt-0.5">
                {latestScan.deleted}
              </p>
            </div>
            <div className="bg-hw-bg-secondary border border-hw-border rounded-lg p-3">
              <span className="text-[11px] text-hw-text-muted">New</span>
              <p className="text-lg font-semibold tabular-nums text-hw-accent mt-0.5">
                {latestScan.new}
              </p>
            </div>
          </div>
        )}
      </motion.section>

      {/* Discrepancies Highlight */}
      {latestScan && flaggedFiles.length > 0 && (
        <section className="bg-hw-card border border-hw-warning/30 rounded-xl overflow-hidden shadow-panel">
          <div className="px-5 py-3.5 bg-hw-warning/5 border-b border-hw-border flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-hw-warning" />
            <h3 className="text-sm font-semibold text-hw-text">
              Detected Changes & Anomalies ({flaggedFiles.length})
            </h3>
          </div>
          <div className="divide-y divide-hw-border/60">
            {flaggedFiles.map((item) => (
              <div
                key={item.path}
                onClick={() => onInspectFile(item)}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-hw-card-elevated/50 cursor-pointer transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs font-medium text-hw-text">
                      {getFileName(item.path)}
                    </span>
                    <StatusBadge status={item.status} />
                  </div>
                  <p className="font-mono text-[11px] text-hw-text-muted truncate mt-1">
                    {item.path}
                  </p>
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

      {/* Full Scan History */}
      <section className="bg-hw-card border border-hw-border rounded-xl p-5 shadow-panel">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-hw-accent" />
            <h3 className="text-sm font-semibold text-hw-text">Scan Execution History</h3>
          </div>
          <span className="text-xs font-mono text-hw-text-muted">
            {scanHistory.length} recorded
          </span>
        </div>

        {scanHistory.length === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title="No Integrity Scans Recorded"
            description="Create a baseline and run your first integrity scan to inspect verification history."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-hw-bg-secondary text-hw-text-muted border-b border-hw-border uppercase text-[10px]">
                <tr>
                  <th className="px-4 py-2.5">Scan ID</th>
                  <th className="px-4 py-2.5">Timestamp</th>
                  <th className="px-4 py-2.5">Result</th>
                  <th className="px-4 py-2.5">Unchanged</th>
                  <th className="px-4 py-2.5">Modified</th>
                  <th className="px-4 py-2.5">Deleted</th>
                  <th className="px-4 py-2.5">New</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hw-border/60 tabular-nums">
                {scanHistory.map((scan) => (
                  <tr key={scan.scan_id} className="hover:bg-hw-card-elevated/40">
                    <td className="px-4 py-3 font-mono text-hw-text">#{scan.scan_id}</td>
                    <td className="px-4 py-3 font-mono text-hw-text-secondary">
                      {formatTimestamp(scan.scanned_at)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={scan.overall_status} />
                    </td>
                    <td className="px-4 py-3 text-hw-success">{scan.unchanged}</td>
                    <td className="px-4 py-3 text-hw-warning">{scan.modified}</td>
                    <td className="px-4 py-3 text-hw-danger">{scan.deleted}</td>
                    <td className="px-4 py-3 text-hw-accent">{scan.new}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
