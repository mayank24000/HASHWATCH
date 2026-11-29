import { motion } from 'framer-motion';
import {
  ShieldCheck,
  ShieldAlert,
  ScanLine,
  Database,
  ArrowRight,
  Clock,
  FolderKanban,
  Activity,
  AlertTriangle,
} from 'lucide-react';
import { StatusBadge } from '../components/common/StatusBadge';
import { EmptyState } from '../components/common/EmptyState';
import { formatBytes, formatTimestamp, getFileName, shortHash } from '../utils/formatters';

function getOverviewCopy(dashboard) {
  if (!dashboard || dashboard.targets_count === 0) {
    return {
      eyebrow: 'AWAITING CONFIGURATION',
      title: 'No Monitored Targets Selected',
      summary:
        'Select local files or folders in File Monitoring to establish a cryptographic SHA-256 baseline.',
      tone: 'text-hw-text',
    };
  }
  if (!dashboard.baseline_exists) {
    return {
      eyebrow: 'BASELINE REQUIRED',
      title: `${dashboard.targets_count} Target(s) Ready for Baseline`,
      summary:
        'Create a trusted SHA-256 baseline before running your first integrity verification scan.',
      tone: 'text-hw-accent',
    };
  }
  if (dashboard.overall_status === 'UNVERIFIED') {
    return {
      eyebrow: 'BASELINE ESTABLISHED',
      title: 'Ready for Integrity Verification',
      summary: `${dashboard.baseline_file_count} file(s) are recorded in the baseline. Run an integrity scan to verify current disk state.`,
      tone: 'text-hw-accent',
    };
  }
  if (dashboard.overall_status === 'SECURE') {
    return {
      eyebrow: 'INTEGRITY VERIFIED',
      title: 'All Monitored Files Match Baseline',
      summary: `Every verified file matches its trusted SHA-256 fingerprint. No unauthorized changes detected.`,
      tone: 'text-hw-success',
    };
  }
  if (dashboard.overall_status === 'WARNING') {
    return {
      eyebrow: 'SCAN WARNINGS',
      title: 'Inaccessible Files Encountered',
      summary:
        'One or more monitored files could not be read during the last scan. Review scan errors below.',
      tone: 'text-hw-warning',
    };
  }
  return {
    eyebrow: 'INTEGRITY ALERT',
    title: 'Filesystem Changes Detected',
    summary:
      'One or more monitored files differ from the trusted baseline. Review modified, deleted, or newly added files.',
    tone: 'text-hw-danger',
  };
}

export function DashboardPage({
  dashboard,
  filesData,
  scanHistory,
  busyAction,
  online,
  onRunScan,
  onCreateBaseline,
  onNavigate,
  onInspectFile,
}) {
  const overview = getOverviewCopy(dashboard);
  const counts = dashboard?.counts || {
    total_files: 0,
    unchanged: 0,
    modified: 0,
    deleted: 0,
    new: 0,
    errors: 0,
  };

  const hasScan = Boolean(dashboard?.latest_scan);
  const totalEvaluated =
    counts.unchanged + counts.modified + counts.deleted + counts.new + counts.errors;

  // Prioritize changed/errored files at the top of the overview table
  const priorityOrder = { MODIFIED: 0, DELETED: 1, NEW: 2, ERROR: 3, UNCHANGED: 4, PENDING: 5 };
  const previewFiles = [...(dashboard?.latest_scan?.results || filesData.files || [])]
    .sort((a, b) => (priorityOrder[a.status] ?? 9) - (priorityOrder[b.status] ?? 9))
    .slice(0, 7);

  const segments = [
    { label: 'Unchanged', count: counts.unchanged, bar: 'bg-hw-success', text: 'text-hw-success' },
    { label: 'Modified', count: counts.modified, bar: 'bg-hw-warning', text: 'text-hw-warning' },
    { label: 'Deleted', count: counts.deleted, bar: 'bg-hw-danger', text: 'text-hw-danger' },
    { label: 'New', count: counts.new, bar: 'bg-hw-accent', text: 'text-hw-accent' },
    { label: 'Errors', count: counts.errors, bar: 'bg-hw-accent-secondary', text: 'text-hw-accent-secondary' },
  ];

  return (
    <div className="space-y-6">
      {/* Top Asymmetric Hero Band */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: Integrity Overview & Command Panel */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="xl:col-span-7 bg-hw-card border border-hw-border rounded-xl p-6 shadow-panel flex flex-col justify-between relative overflow-hidden"
        >
          {/* Subtle animated scan beam when scanning */}
          {busyAction === 'scan' && (
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: '200%' }}
              transition={{ repeat: Infinity, duration: 1.4, ease: 'linear' }}
              className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-hw-accent to-transparent"
            />
          )}

          <div>
            <div className="flex items-center justify-between gap-4 mb-4">
              <span className="text-[11px] font-mono uppercase tracking-widest text-hw-accent">
                {overview.eyebrow}
              </span>
              {dashboard && <StatusBadge status={dashboard.overall_status} />}
            </div>

            <h2 className={`text-2xl sm:text-3xl font-semibold tracking-tight ${overview.tone}`}>
              {overview.title}
            </h2>
            <p className="text-sm text-hw-text-secondary mt-2 max-w-2xl leading-relaxed">
              {overview.summary}
            </p>
          </div>

          <div className="mt-6 pt-5 border-t border-hw-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-5 text-xs text-hw-text-secondary">
              <div className="flex items-center gap-1.5">
                <FolderKanban className="w-3.5 h-3.5 text-hw-text-muted" />
                <span className="tabular-nums font-medium text-hw-text">
                  {dashboard?.targets_count ?? 0}
                </span>{' '}
                target(s)
              </div>
              <div className="flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-hw-text-muted" />
                <span className="tabular-nums font-medium text-hw-text">
                  {dashboard?.baseline_file_count ?? 0}
                </span>{' '}
                baselined
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-hw-text-muted" />
                <span className="font-mono text-[11px]">
                  {formatTimestamp(dashboard?.last_scan_at)}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onCreateBaseline}
                disabled={busyAction !== '' || !online}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium bg-hw-bg-secondary hover:bg-hw-card-elevated border border-hw-border-strong text-hw-text transition-colors disabled:opacity-40"
              >
                <Database className="w-3.5 h-3.5 text-hw-accent-secondary" />
                {busyAction === 'baseline' ? 'Creating Baseline...' : 'Create Baseline'}
              </button>

              <button
                type="button"
                onClick={onRunScan}
                disabled={busyAction !== '' || !online || !dashboard?.baseline_exists}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-hw-accent text-hw-bg hover:bg-hw-accent/90 transition-colors disabled:opacity-40"
              >
                <ScanLine className={`w-3.5 h-3.5 ${busyAction === 'scan' ? 'animate-pulse' : ''}`} />
                {busyAction === 'scan' ? 'Scanning Files...' : 'Run Integrity Scan'}
              </button>
            </div>
          </div>
        </motion.section>

        {/* Right: Real Integrity Distribution Panel */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.06 }}
          className="xl:col-span-5 bg-hw-card border border-hw-border rounded-xl p-6 shadow-panel flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-hw-text">Integrity Distribution</h3>
              <span className="text-xs font-mono text-hw-text-muted tabular-nums">
                {hasScan ? `${counts.total_files} evaluated` : 'No scan data'}
              </span>
            </div>

            {hasScan && totalEvaluated > 0 ? (
              <>
                {/* Segmented Bar */}
                <div className="h-2.5 w-full rounded-full bg-hw-bg-secondary overflow-hidden flex border border-hw-border">
                  {segments.map((seg) => {
                    if (seg.count === 0) return null;
                    const pct = (seg.count / totalEvaluated) * 100;
                    return (
                      <div
                        key={seg.label}
                        style={{ width: `${pct}%` }}
                        className={`${seg.bar} transition-all duration-300`}
                        title={`${seg.label}: ${seg.count}`}
                      />
                    );
                  })}
                </div>

                {/* Numeric Breakdown */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-5">
                  {segments.map((seg) => (
                    <div
                      key={seg.label}
                      className="bg-hw-bg-secondary border border-hw-border rounded-lg px-3 py-2.5"
                    >
                      <div className="flex items-center gap-1.5 text-[11px] text-hw-text-secondary">
                        <span className={`w-2 h-2 rounded-full ${seg.bar}`} />
                        {seg.label}
                      </div>
                      <p className={`text-xl font-semibold tabular-nums mt-1 ${seg.text}`}>
                        {seg.count}
                      </p>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="py-8 text-center bg-hw-bg-secondary/60 border border-dashed border-hw-border rounded-lg">
                <Activity className="w-6 h-6 text-hw-text-muted mx-auto mb-2" />
                <p className="text-xs font-medium text-hw-text-secondary">
                  Distribution will appear after your first scan
                </p>
                <p className="text-[11px] text-hw-text-muted mt-1">
                  HASHWATCH never displays simulated metrics.
                </p>
              </div>
            )}
          </div>
        </motion.section>
      </div>

      {/* Lower Asymmetric Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: File Integrity Overview Table */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.1 }}
          className="xl:col-span-7 bg-hw-card border border-hw-border rounded-xl overflow-hidden shadow-panel"
        >
          <div className="px-5 py-4 border-b border-hw-border flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-hw-text">File Integrity Overview</h3>
              <p className="text-xs text-hw-text-muted mt-0.5">
                Prioritizing modified, deleted, and newly discovered files
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('files')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-hw-accent hover:underline"
            >
              Manage Files
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {previewFiles.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={ShieldCheck}
                title="No Files Monitored Yet"
                description="Go to File Monitoring to add a local folder or file path, then create a baseline."
                action={
                  <button
                    type="button"
                    onClick={() => onNavigate('files')}
                    className="px-4 py-2 rounded-lg text-xs font-medium bg-hw-card-elevated hover:bg-hw-border text-hw-text border border-hw-border-strong transition-colors"
                  >
                    Select Files or Folders
                  </button>
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-hw-bg-secondary text-hw-text-muted border-b border-hw-border uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">File</th>
                    <th className="px-4 py-2.5 font-medium">Status</th>
                    <th className="px-4 py-2.5 font-medium">Size</th>
                    <th className="px-4 py-2.5 font-medium">SHA-256</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hw-border/60">
                  {previewFiles.map((file) => (
                    <tr
                      key={file.path}
                      onClick={() => onInspectFile(file)}
                      className="hover:bg-hw-card-elevated/60 cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-3 max-w-[260px]">
                        <div className="font-medium text-hw-text truncate">
                          {getFileName(file.path)}
                        </div>
                        <div className="font-mono text-[11px] text-hw-text-muted truncate">
                          {file.path}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={file.status} />
                      </td>
                      <td className="px-4 py-3 font-mono text-hw-text-secondary tabular-nums">
                        {formatBytes(file.size)}
                      </td>
                      <td className="px-4 py-3 font-mono text-hw-accent">
                        {shortHash(file.current_sha256 || file.baseline_sha256, 8, 6)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </motion.section>

        {/* Right: Recent Scan Activity & Security Events */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.14 }}
          className="xl:col-span-5 bg-hw-card border border-hw-border rounded-xl p-5 shadow-panel flex flex-col"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-hw-text">Recent Scan Activity</h3>
              <p className="text-xs text-hw-text-muted mt-0.5">
                Real verification timeline from local history
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('events')}
              className="inline-flex items-center gap-1 text-xs font-medium text-hw-accent hover:underline"
            >
              Events
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {scanHistory.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-center bg-hw-bg-secondary/50 border border-dashed border-hw-border rounded-lg">
              <AlertTriangle className="w-6 h-6 text-hw-text-muted mb-2" />
              <p className="text-xs font-medium text-hw-text-secondary">No Scan History Recorded</p>
              <p className="text-[11px] text-hw-text-muted mt-1 max-w-xs">
                Completed integrity scans and detected discrepancies will appear here chronologically.
              </p>
            </div>
          ) : (
            <div className="space-y-3 overflow-y-auto max-h-[340px] pr-1">
              {scanHistory.slice(0, 6).map((scan) => (
                <div
                  key={scan.scan_id}
                  className="bg-hw-bg-secondary border border-hw-border rounded-lg p-3.5 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-medium text-hw-text">
                        Scan #{scan.scan_id}
                      </span>
                      <span className="text-[11px] text-hw-text-muted">
                        {formatTimestamp(scan.scanned_at)}
                      </span>
                    </div>
                    <p className="text-xs text-hw-text-secondary mt-1 tabular-nums">
                      {scan.unchanged} unchanged · {scan.modified} modified · {scan.deleted} deleted
                      · {scan.new} new
                    </p>
                  </div>
                  <StatusBadge status={scan.overall_status} />
                </div>
              ))}
            </div>
          )}
        </motion.section>
      </div>
    </div>
  );
}
