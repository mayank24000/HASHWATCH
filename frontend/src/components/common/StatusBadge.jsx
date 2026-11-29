/**
 * StatusBadge — Tactical Modern palette.
 *
 * Uses only Deep Forest / Mist / Amber plus semantic red/green.
 * No cyan, purple, blue, or neon colours.
 */

const STATUS_CONFIG = {
  // Integrity scan results
  UNCHANGED: {
    dot:   'bg-hw-success',
    style: 'bg-hw-success/10 text-hw-success border-hw-success/25',
  },
  SECURE: {
    dot:   'bg-hw-success',
    style: 'bg-hw-success/10 text-hw-success border-hw-success/25',
  },
  CLEAN: {
    dot:   'bg-hw-success',
    style: 'bg-hw-success/10 text-hw-success border-hw-success/25',
  },
  MODIFIED: {
    dot:   'bg-hw-warning',
    style: 'bg-hw-warning/10 text-hw-warning border-hw-warning/25',
  },
  WARNING: {
    dot:   'bg-hw-warning',
    style: 'bg-hw-warning/10 text-hw-warning border-hw-warning/25',
  },
  DELETED: {
    dot:   'bg-hw-danger',
    style: 'bg-hw-danger/10 text-hw-danger border-hw-danger/25',
  },
  ERROR: {
    dot:   'bg-hw-danger',
    style: 'bg-hw-danger/10 text-hw-danger border-hw-danger/25',
  },
  ALERT: {
    dot:   'bg-hw-danger',
    style: 'bg-hw-danger/10 text-hw-danger border-hw-danger/25',
  },
  // New file detected — Amber (meaningful action colour)
  NEW: {
    dot:   'bg-hw-accent',
    style: 'bg-hw-accent/10 text-hw-accent border-hw-accent/25',
  },
  CREATED: {
    dot:   'bg-hw-accent',
    style: 'bg-hw-accent/10 text-hw-accent border-hw-accent/25',
  },
  // File moved — muted amber-green
  MOVED: {
    dot:   'bg-hw-text-secondary',
    style: 'bg-hw-card-elevated text-hw-text-secondary border-hw-border-strong',
  },
  // Monitor lifecycle
  MONITOR_STARTED: {
    dot:   'bg-hw-success',
    style: 'bg-hw-success/10 text-hw-success border-hw-success/25',
  },
  MONITOR_STOPPED: {
    dot:   'bg-hw-text-muted',
    style: 'bg-hw-card-elevated text-hw-text-secondary border-hw-border',
  },
  // Severity levels
  HIGH: {
    dot:   'bg-hw-danger',
    style: 'bg-hw-danger/10 text-hw-danger border-hw-danger/25',
  },
  MEDIUM: {
    dot:   'bg-hw-warning',
    style: 'bg-hw-warning/10 text-hw-warning border-hw-warning/25',
  },
  INFO: {
    dot:   'bg-hw-text-secondary',
    style: 'bg-hw-card-elevated text-hw-text-secondary border-hw-border',
  },
  // Fallback states
  PENDING: {
    dot:   'bg-hw-text-muted',
    style: 'bg-hw-card-elevated text-hw-text-secondary border-hw-border',
  },
  UNVERIFIED: {
    dot:   'bg-hw-text-muted',
    style: 'bg-hw-card-elevated text-hw-text-secondary border-hw-border',
  },
};

export function StatusBadge({ status, showDot = true }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.PENDING;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-medium tracking-wide border ${cfg.style}`}
    >
      {showDot && <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />}
      {status}
    </span>
  );
}
