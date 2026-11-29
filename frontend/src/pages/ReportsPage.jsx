import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText,
  Download,
  RefreshCw,
  FilePlus,
  CheckCircle,
  AlertTriangle,
  Loader2,
  Clock,
} from 'lucide-react';
import { StatusBadge } from '../components/common/StatusBadge';
import { EmptyState } from '../components/common/EmptyState';
import { formatTimestamp } from '../utils/formatters';
import { generateReport, listReports, getReportDownloadUrl } from '../services/api';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatFileSize(bytes) {
  if (!bytes && bytes !== 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function Alert({ type = 'info', children }) {
  const cfg = {
    info:    { bg: 'bg-hw-accent/10 border-hw-accent/30',   text: 'text-hw-accent',   Icon: CheckCircle },
    warn:    { bg: 'bg-hw-warning/10 border-hw-warning/30', text: 'text-hw-warning',  Icon: AlertTriangle },
    error:   { bg: 'bg-hw-danger/10 border-hw-danger/30',   text: 'text-hw-danger',   Icon: AlertTriangle },
  };
  const { bg, text, Icon } = cfg[type] || cfg.info;
  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      className={`flex items-start gap-2.5 rounded-lg border px-4 py-3 text-xs ${bg}`}
    >
      <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${text}`} />
      <span className="text-hw-text leading-relaxed">{children}</span>
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function ReportsPage({ dashboard, baselineInfo }) {
  const latestScan = dashboard?.latest_scan;

  // ---- state ---------------------------------------------------------------
  const [reports, setReports]           = useState([]);
  const [loadingList, setLoadingList]   = useState(true);
  const [generating, setGenerating]     = useState(false);
  const [alertMsg, setAlertMsg]         = useState(null); // { type, text }
  const [lastGenerated, setLastGenerated] = useState(null);

  // ---- fetch existing reports ---------------------------------------------
  const fetchReports = useCallback(async () => {
    setLoadingList(true);
    try {
      const data = await listReports();
      setReports(data.reports || []);
    } catch {
      setReports([]);
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => { fetchReports(); }, [fetchReports]);

  // ---- generate PDF -------------------------------------------------------
  const handleGenerate = async () => {
    if (!latestScan) return;
    setGenerating(true);
    setAlertMsg(null);
    try {
      const res = await generateReport();
      setLastGenerated(res.report);
      setAlertMsg({
        type: 'info',
        text: `Report generated: ${res.report.filename} (${formatFileSize(res.report.file_size_bytes)})`,
      });
      await fetchReports(); // refresh list
    } catch (err) {
      setAlertMsg({ type: 'error', text: err.message || 'Report generation failed.' });
    } finally {
      setGenerating(false);
    }
  };

  // ---- JSON export --------------------------------------------------------
  const handleDownloadJson = () => {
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
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `hashwatch-scan-${latestScan.scan_id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ---- download PDF -------------------------------------------------------
  const handleDownloadPdf = (filename) => {
    const url = getReportDownloadUrl(filename);
    const a   = document.createElement('a');
    a.href    = url;
    a.download = filename;
    a.click();
  };

  // --------------------------------------------------------------------------
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* ── Header ─────────────────────────────────────────────────── */}
      <section className="bg-hw-card border border-hw-border rounded-xl p-6 shadow-panel space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-hw-text">Security Assessment Reports</h2>
            <p className="text-xs text-hw-text-secondary mt-1">
              Generate and download cryptographic integrity reports in PDF or JSON format.
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap gap-2 shrink-0">
            {/* PDF generate */}
            <button
              type="button"
              onClick={handleGenerate}
              disabled={!latestScan || generating}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold
                         bg-hw-accent/10 hover:bg-hw-accent/20 border border-hw-accent/40
                         text-hw-accent transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {generating
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <FilePlus className="w-4 h-4" />}
              {generating ? 'Generating…' : 'Generate PDF Report'}
            </button>

            {/* JSON export */}
            <button
              type="button"
              onClick={handleDownloadJson}
              disabled={!latestScan}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold
                         bg-hw-card-elevated hover:bg-hw-border border border-hw-border-strong
                         text-hw-text transition-colors disabled:opacity-40"
            >
              <Download className="w-4 h-4 text-hw-accent" />
              Export JSON
            </button>
          </div>
        </div>

        {/* Alert banner */}
        <AnimatePresence mode="wait">
          {alertMsg && (
            <Alert key="alert" type={alertMsg.type}>
              {alertMsg.text}
            </Alert>
          )}
        </AnimatePresence>

        {/* No scan warning */}
        {!latestScan && (
          <div className="bg-hw-bg-secondary border border-hw-border rounded-lg px-4 py-3 flex items-start gap-2.5 text-xs text-hw-text-secondary">
            <AlertTriangle className="w-4 h-4 text-hw-warning shrink-0 mt-0.5" />
            <p>
              Run an integrity scan first to enable PDF report generation. JSON export is also unavailable until a scan is complete.
            </p>
          </div>
        )}
      </section>

      {/* ── Latest Scan Preview ────────────────────────────────────── */}
      {latestScan && (
        <section className="bg-hw-card border border-hw-border rounded-xl p-6 shadow-panel space-y-4">
          <div className="flex items-center justify-between border-b border-hw-border pb-4">
            <div>
              <h3 className="text-sm font-semibold text-hw-text">
                Latest Assessment — Scan #{latestScan.scan_id}
              </h3>
              <p className="text-xs font-mono text-hw-text-muted mt-0.5">
                {formatTimestamp(latestScan.scanned_at)}
              </p>
            </div>
            <StatusBadge status={latestScan.overall_status} />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs tabular-nums">
            {[
              { label: 'Total',     value: latestScan.total_files, color: 'text-hw-text' },
              { label: 'Unchanged', value: latestScan.unchanged,   color: 'text-hw-success' },
              { label: 'Modified',  value: latestScan.modified,    color: 'text-hw-warning' },
              { label: 'Deleted',   value: latestScan.deleted,     color: 'text-hw-danger' },
              { label: 'New',       value: latestScan.new,         color: 'text-hw-accent' },
            ].map(({ label, value, color }) => (
              <div key={label} className="bg-hw-bg-secondary border border-hw-border rounded-lg p-3">
                <span className="text-hw-text-muted">{label}</span>
                <p className={`text-lg font-semibold mt-1 ${color}`}>{value}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── Generated Reports List ─────────────────────────────────── */}
      <section className="bg-hw-card border border-hw-border rounded-xl p-6 shadow-panel space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-hw-text">Generated PDF Reports</h3>
          <button
            type="button"
            onClick={fetchReports}
            disabled={loadingList}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs
                       bg-hw-card-elevated hover:bg-hw-border border border-hw-border
                       text-hw-text-secondary transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingList ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {loadingList ? (
          <div className="flex items-center justify-center py-10 text-hw-text-muted text-xs gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            Loading reports…
          </div>
        ) : reports.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No PDF Reports Yet"
            description="Click 'Generate PDF Report' above after running an integrity scan."
          />
        ) : (
          <div className="divide-y divide-hw-border">
            {reports.map((report, idx) => (
              <motion.div
                key={report.filename}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.04 }}
                className="flex items-center justify-between py-3 gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <FileText className="w-4 h-4 text-hw-accent shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-mono text-hw-text truncate">
                      {report.filename}
                    </p>
                    <div className="flex items-center gap-3 mt-0.5 text-xs text-hw-text-muted">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatTimestamp(report.generated_at)}
                      </span>
                      <span>{formatFileSize(report.file_size_bytes)}</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleDownloadPdf(report.filename)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium
                             bg-hw-accent/10 hover:bg-hw-accent/20 border border-hw-accent/30
                             text-hw-accent transition-colors shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download
                </button>
              </motion.div>
            ))}
          </div>
        )}
      </section>
    </motion.div>
  );
}
