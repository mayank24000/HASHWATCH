import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Database, ShieldAlert, Search } from 'lucide-react';
import { EmptyState } from '../components/common/EmptyState';
import { formatBytes, formatTimestamp, getFileName, shortHash } from '../utils/formatters';

export function BaselinesPage({ baselineInfo, busyAction, online, onCreateBaseline }) {
  const [query, setQuery] = useState('');

  const entries = useMemo(() => {
    if (!baselineInfo?.files) return [];
    return Object.entries(baselineInfo.files)
      .map(([path, meta]) => ({ path, ...meta }))
      .filter((item) => item.path.toLowerCase().includes(query.toLowerCase()));
  }, [baselineInfo, query]);

  return (
    <div className="space-y-5">
      {/* ── Baseline info card ──────────────────────────────────── */}
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-hw-card border border-hw-border rounded-xl p-6 shadow-panel space-y-5"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-hw-border pb-5">
          <div>
            <h2 className="text-lg font-semibold text-hw-text">Trusted Baseline Reference</h2>
            <p className="text-xs text-hw-text-secondary mt-1">
              Establishing a baseline records known-clean SHA-256 fingerprints for selected targets.
            </p>
          </div>
          <button
            type="button"
            onClick={onCreateBaseline}
            disabled={busyAction !== '' || !online}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-hw-accent text-hw-bg hover:bg-hw-accent-hover transition-colors disabled:opacity-40"
          >
            <Database className="w-4 h-4" />
            {baselineInfo?.exists ? 'Update / Replace Baseline' : 'Create Baseline'}
          </button>
        </div>

        {baselineInfo?.exists ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-hw-bg border border-hw-border rounded-lg p-4">
              <span className="text-[11px] text-hw-text-muted">Schema Version</span>
              <p className="text-base font-mono font-semibold text-hw-text mt-1">
                v{baselineInfo.schema_version}
              </p>
            </div>
            <div className="bg-hw-bg border border-hw-border rounded-lg p-4">
              <span className="text-[11px] text-hw-text-muted">Created At</span>
              <p className="text-sm font-mono font-medium text-hw-text mt-1">
                {formatTimestamp(baselineInfo.created_at)}
              </p>
            </div>
            <div className="bg-hw-bg border border-hw-border rounded-lg p-4">
              <span className="text-[11px] text-hw-text-muted">Baselined Files</span>
              <p className="text-base font-mono font-semibold text-hw-accent mt-1 tabular-nums">
                {baselineInfo.file_count}
              </p>
            </div>
          </div>
        ) : (
          <EmptyState
            icon={Database}
            title="No Baseline Established"
            description="Select files or folders in File Monitoring, then click Create Baseline to record trusted SHA-256 hashes."
          />
        )}

        {/* Security notice */}
        <div className="bg-hw-warning/5 border border-hw-warning/20 rounded-lg p-4 flex items-start gap-3 text-xs text-hw-text-secondary">
          <ShieldAlert className="w-4 h-4 text-hw-warning shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong className="text-hw-text">Security Limitation:</strong> A baseline stored in a
            writable local directory (
            <code className="font-mono text-hw-text">backend/data/baseline.json</code>) can be
            tampered with if an attacker gains write access. Never silently overwrite a baseline
            after suspicious changes are detected.
          </p>
        </div>
      </motion.section>

      {/* ── Baseline hash inventory table ───────────────────────── */}
      {baselineInfo?.exists && (
        <section className="bg-hw-card border border-hw-border rounded-xl overflow-hidden shadow-panel">
          <div className="p-4 border-b border-hw-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-hw-text">Baseline Hash Inventory</h3>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-hw-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter baseline paths..."
                className="bg-hw-bg border border-hw-border rounded-lg pl-8 pr-3 py-1.5 text-xs text-hw-text focus:outline-none focus:border-hw-accent"
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-hw-bg text-hw-text-muted border-b border-hw-border uppercase text-[10px]">
                <tr>
                  <th className="px-4 py-2.5 font-medium">File</th>
                  <th className="px-4 py-2.5 font-medium">Size</th>
                  <th className="px-4 py-2.5 font-medium">Modified</th>
                  <th className="px-4 py-2.5 font-medium">Trusted SHA-256</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hw-border/50">
                {entries.map((entry) => (
                  <tr key={entry.path} className="hover:bg-hw-card-elevated/40">
                    <td className="px-4 py-3 max-w-md">
                      <div className="font-medium text-hw-text truncate">
                        {getFileName(entry.path)}
                      </div>
                      <div className="font-mono text-[11px] text-hw-text-muted truncate">
                        {entry.path}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-hw-text-secondary tabular-nums">
                      {formatBytes(entry.size)}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-hw-text-secondary">
                      {formatTimestamp(entry.modified_at)}
                    </td>
                    <td className="px-4 py-3 font-mono text-hw-accent">
                      {shortHash(entry.sha256, 12, 10)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
