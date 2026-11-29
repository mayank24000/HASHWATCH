import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { ShieldAlert } from 'lucide-react';
import { StatusBadge } from '../components/common/StatusBadge';
import { EmptyState } from '../components/common/EmptyState';
import { formatTimestamp } from '../utils/formatters';

export function SecurityEventsPage({ scanHistory, onInspectFile }) {
  const events = useMemo(() => {
    const items = [];
    for (const scan of scanHistory || []) {
      const flagged = (scan.results || []).filter((r) => r.status !== 'UNCHANGED');
      if (flagged.length === 0) {
        items.push({
          id: `${scan.scan_id}-secure`,
          type: 'SECURE',
          timestamp: scan.scanned_at,
          path: null,
          description: `Integrity scan #${scan.scan_id} verified ${scan.unchanged} file(s) with zero discrepancies.`,
          fileObj: null,
        });
      } else {
        for (const f of flagged) {
          items.push({
            id: `${scan.scan_id}-${f.path}-${f.status}`,
            type: f.status,
            timestamp: scan.scanned_at,
            path: f.path,
            description:
              f.status === 'MODIFIED'
                ? `SHA-256 mismatch detected during scan #${scan.scan_id}.`
                : f.status === 'DELETED'
                ? `Baselined file missing from disk during scan #${scan.scan_id}.`
                : f.status === 'NEW'
                ? `Untracked file discovered outside baseline during scan #${scan.scan_id}.`
                : f.error || `File read error during scan #${scan.scan_id}.`,
            fileObj: f,
          });
        }
      }
    }
    return items;
  }, [scanHistory]);

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-hw-card border border-hw-border rounded-xl p-6 shadow-panel"
    >
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-lg font-semibold text-hw-text">Security Events</h2>
          <p className="text-xs text-hw-text-secondary mt-0.5">
            Chronological log of integrity verifications and detected filesystem anomalies.
          </p>
        </div>
        <span className="text-xs font-mono text-hw-text-muted tabular-nums">
          {events.length} event(s)
        </span>
      </div>

      {events.length === 0 ? (
        <EmptyState
          icon={ShieldAlert}
          title="No Security Events Yet"
          description="Events are generated from real integrity scans. Run a scan to begin recording security telemetry."
        />
      ) : (
        <div className="divide-y divide-hw-border/60 border border-hw-border rounded-lg overflow-hidden">
          {events.map((evt) => (
            <div
              key={evt.id}
              onClick={() => evt.fileObj && onInspectFile(evt.fileObj)}
              className={`px-4 py-3.5 bg-hw-bg-secondary/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                evt.fileObj ? 'hover:bg-hw-card-elevated/60 cursor-pointer' : ''
              } transition-colors`}
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2.5">
                  <StatusBadge status={evt.type} />
                  <span className="text-xs text-hw-text">{evt.description}</span>
                </div>
                {evt.path && (
                  <p className="font-mono text-[11px] text-hw-text-muted truncate">{evt.path}</p>
                )}
              </div>
              <span className="font-mono text-[11px] text-hw-text-muted shrink-0">
                {formatTimestamp(evt.timestamp)}
              </span>
            </div>
          ))}
        </div>
      )}
    </motion.section>
  );
}
