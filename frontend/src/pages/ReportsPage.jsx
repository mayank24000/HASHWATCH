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

function formatFileSize(bytes) {
  if (!bytes && bytes !== 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function Alert({ type = 'info', children }) {
  const cfg = {
    info:  { bg: 'bg-hw-accent/10 border-hw-accent/30',   text: 'text-hw-accent',   Icon: CheckCircle },
    error: { bg: 'bg-hw-danger/10 border-hw-danger/30',   text: 'text-hw-danger',   Icon: AlertTriangle },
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

export function ReportsPage({ dashboard, baselineInfo }) {
  const latestScan = dashboard?.latest_scan;

  const [reports, setReports]           = useState([]);
  const [loadingList, setLoadingList]   = useState(true);
  const [generating, setGenerating]     = useState(false);
  const [listError, setListError]       = useState('');
  const [alertMsg, setAlertMsg]         = useState(null);

  const fetchReports = useCallback(async () => {
    setLoadingList(true);
    setListError('');
    try {
      const data = await listReports();
      setReports(data.reports || []);
    } catch (err) {
      setListError(err.message || 'Could not load generated reports.');
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => { fetchReports(); }, [fetchReports]);

  const handleGenerate = async () => {
    if (!latestScan) return;
    setGenerating(true);
    setAlertMsg(null);
    try {
      const res = await generateReport(latestScan.scan_id);
      setAlertMsg({
        type: 'info',
        text: `Report generated: ${res.report.filename} (${formatFileSize(res.report.file_size_bytes)})`,
      });
      await fetchReports();
    } catch (err) {
      setAlertMsg({ type: 'error', text: err.message || 'Report generation failed.' });
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadJson = () => {
    if (!latestScan) return;
    const payload = {
      generated_by: 'HASHWATCH File Integrity Monitoring System',
      exported_at: new Date().toISOString(),
      baseline: { created_at: baselineInfo?.created_at || null, file_count: baselineInfo?.file_count || 0 },
      scan_summary: latestScan,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = `hashwatch-scan-${latestScan.scan_id}.json`; a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPdf = async (filename) => {
    setAlertMsg(null);
    try {
      const response = await fetch(getReportDownloadUrl(filename), { headers: { Accept: 'application/pdf' } });
      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        throw new Error(payload?.detail || `Download failed (${response.status}).`);
      }
      const blob = await response.blob();
      if (blob.type && blob.type !== 'application/pdf') throw new Error('The server did not return a PDF file.');
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      setAlertMsg({ type: 'info', text: `Downloaded ${filename}.` });
    } catch (err) {
      setAlertMsg({ type: 'error', text: err.message || 'PDF download failed.' });
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">

      {/* ── Header & actions ──────────────────────────────────────── */}
      <section className="bg-hw-card border border-hw-border rounded-xl p-6 shadow-panel space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-hw-text">Security Assessment Reports</h2>
            <p className="text-xs text-hw-text-secondary mt-1">
              Generate and download cryptographic integrity reports in PDF or JSON format.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            {/* PDF — Amber primary CTA */}
            <button
              type="button"
              onClick={handleGenerate}
              disabled={!latestScan || generating}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-hw-accent text-hw-bg hover:bg-hw-accent-hover transition-colors disabled:opacity-40"
            >
              {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <FilePlus className="w-4 h-4" />}
              {generating ? 'Generating...' : 'Generate PDF Report'}
            </button>
            {/* JSON — secondary */}
            <button
              type="button"
              onClick={handleDownloadJson}
              disabled={!latestScan}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-hw-card-elevated hover:bg-hw-border border border-hw-border-strong text-hw-text transition-colors disabled:opacity-40"
            >
              <Download className="w-4 h-4 text-hw-accent" />
              Export JSON
            </button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {alertMsg && <Alert key="alert" type={alertMsg.type}>{alertMsg.text}</Alert>}
        </AnimatePresence>

        {!latestScan && (
          <div className="bg-hw-bg border border-hw-border rounded-lg px-4 py-3 flex items-start gap-2.5 text-xs text-hw-text-secondary">
            <AlertTriangle className="w-4 h-4 text-hw-warning shrink-0 mt-0.5" />
            <p>Run an integrity scan first to enable PDF report generation.</p>
          </div>
        )}
      </section>

      {/* ── Latest scan preview ───────────────────────────────────── */}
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

          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3 text-xs tabular-nums">
            {[
              { label: 'Scanned',   value: latestScan.files_scanned ?? Math.max(0, latestScan.total_files - (latestScan.deleted || 0)), color: 'text-hw-text' },
              { label: 'Unchanged', value: latestScan.unchanged,   color: 'text-hw-success' },
              { label: 'Modified',  value: latestScan.modified,    color: 'text-hw-warning' },
              { label: 'Deleted',   value: latestScan.deleted,     color: 'text-hw-danger' },
              { label: 'New',       value: latestScan.new,         color: 'text-hw-accent' },
              { label: 'Errors',    value: latestScan.errors ?? 0, color: 'text-hw-danger' },
            ].map(({ label, value, color }) => (
              <div key={label} className="bg-hw-bg border border-hw-border rounded-lg p-3">
                <span className="text-hw-text-muted">{label}</span>
                <p className={`text-lg font-semibold mt-1 ${color}`}>{value}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── Generated reports list ────────────────────────────────── */}
      <section className="bg-hw-card border border-hw-border rounded-xl p-6 shadow-panel space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-hw-text">Generated PDF Reports</h3>
          <button
            type="button"
            onClick={fetchReports}
            disabled={loadingList}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs bg-hw-bg hover:bg-hw-card-elevated border border-hw-border text-hw-text-secondary transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingList ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {loadingList ? (
          <div className="flex items-center justify-center py-10 text-hw-text-muted text-xs gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            Loading reports...
          </div>
        ) : listError ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-hw-danger/25 bg-hw-danger/[.06] px-4 py-4" role="alert">
            <div><p className="text-xs font-medium text-hw-danger">Reports unavailable</p><p className="text-xs text-hw-text-secondary mt-1">{listError}</p></div>
            <button type="button" onClick={fetchReports} className="px-3 py-2 rounded-md border border-hw-border bg-hw-bg text-xs text-hw-text-secondary hover:text-hw-text">Retry</button>
          </div>
        ) : reports.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No PDF Reports Yet"
            description="Click 'Generate PDF Report' above after running an integrity scan."
          />
        ) : (
          <div className="divide-y divide-hw-border/50">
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
                    <p className="text-xs font-mono text-hw-text truncate">{report.filename}</p>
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
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-hw-accent/10 hover:bg-hw-accent/20 border border-hw-accent/30 text-hw-accent transition-colors shrink-0"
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
