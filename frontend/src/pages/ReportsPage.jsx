import { motion } from 'framer-motion';
import { FileText, Download, Info } from 'lucide-react';
import { StatusBadge } from '../components/common/StatusBadge';
import { EmptyState } from '../components/common/EmptyState';
import { formatTimestamp } from '../utils/formatters';

export function ReportsPage({ dashboard, baselineInfo }) {
  const latestScan = dashboard?.latest_scan;

  const handleDownloadJsonSummary = () => {
    if (!latestScan) return;
    const payload = {
      generated_by: 'HASHWATCH File Integrity Monitoring System',
      exported_at: new Date().toISOString(),
      baseline: {
        created_at: baselineInfo?.created_at || null,
        file_count: baselineInfo?.file_count || 0,
      },
      scan_summary: latestScan,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hashwatch-scan-${latestScan.scan_id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <section className="bg-hw-card border border-hw-border rounded-xl p-6 shadow-panel space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-hw-text">Security Assessment Reports</h2>
            <p className="text-xs text-hw-text-secondary mt-1">
              Export real integrity verification findings for auditing and viva demonstration.
            </p>
          </div>

          <button
            type="button"
            onClick={handleDownloadJsonSummary}
            disabled={!latestScan}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-hw-card-elevated hover:bg-hw-border border border-hw-border-strong text-hw-text transition-colors disabled:opacity-40"
          >
            <Download className="w-4 h-4 text-hw-accent" />
            Export Latest Scan (JSON)
          </button>
        </div>

        <div className="bg-hw-bg-secondary border border-hw-border rounded-lg p-3.5 flex items-start gap-2.5 text-xs text-hw-text-secondary">
          <Info className="w-4 h-4 text-hw-accent shrink-0 mt-0.5" />
          <p>
            Automated PDF report generation (via <code className="font-mono text-hw-text">ReportLab</code>)
            will be enabled in the dedicated Reporting phase. You can export the verified JSON scan
            report above right now.
          </p>
        </div>
      </section>

      {!latestScan ? (
        <EmptyState
          icon={FileText}
          title="No Scan Report Available"
          description="Run an integrity scan first to generate exportable verification results."
        />
      ) : (
        <section className="bg-hw-card border border-hw-border rounded-xl p-6 shadow-panel space-y-4">
          <div className="flex items-center justify-between border-b border-hw-border pb-4">
            <div>
              <h3 className="text-sm font-semibold text-hw-text">
                Latest Assessment Preview — Scan #{latestScan.scan_id}
              </h3>
              <p className="text-xs font-mono text-hw-text-muted mt-0.5">
                {formatTimestamp(latestScan.scanned_at)}
              </p>
            </div>
            <StatusBadge status={latestScan.overall_status} />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs tabular-nums">
            <div className="bg-hw-bg-secondary border border-hw-border rounded-lg p-3">
              <span className="text-hw-text-muted">Total</span>
              <p className="text-lg font-semibold text-hw-text mt-1">{latestScan.total_files}</p>
            </div>
            <div className="bg-hw-bg-secondary border border-hw-border rounded-lg p-3">
              <span className="text-hw-text-muted">Unchanged</span>
              <p className="text-lg font-semibold text-hw-success mt-1">{latestScan.unchanged}</p>
            </div>
            <div className="bg-hw-bg-secondary border border-hw-border rounded-lg p-3">
              <span className="text-hw-text-muted">Modified</span>
              <p className="text-lg font-semibold text-hw-warning mt-1">{latestScan.modified}</p>
            </div>
            <div className="bg-hw-bg-secondary border border-hw-border rounded-lg p-3">
              <span className="text-hw-text-muted">Deleted</span>
              <p className="text-lg font-semibold text-hw-danger mt-1">{latestScan.deleted}</p>
            </div>
            <div className="bg-hw-bg-secondary border border-hw-border rounded-lg p-3">
              <span className="text-hw-text-muted">New</span>
              <p className="text-lg font-semibold text-hw-accent mt-1">{latestScan.new}</p>
            </div>
          </div>
        </section>
      )}
    </motion.div>
  );
}
