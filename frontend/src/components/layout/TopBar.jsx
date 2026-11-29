import { Database, Menu, RefreshCw, ScanLine } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { NAV_ITEMS } from './Sidebar';

export function TopBar({
  activePage,
  overallStatus,
  monitorActive,
  online,
  loading,
  busyAction,
  baselineExists,
  onRunScan,
  onCreateBaseline,
  onRefresh,
  onOpenMobileNav,
}) {
  const currentNav = NAV_ITEMS.find((n) => n.id === activePage) || NAV_ITEMS[0];

  return (
    <header className="h-16 sticky top-0 z-20 border-b border-hw-border bg-hw-bg-secondary/95 backdrop-blur px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
      {/* Left: Page title */}
      <div className="flex items-center gap-3 min-w-0">
        {/* Mobile hamburger */}
        <button
          type="button"
          onClick={onOpenMobileNav}
          className="md:hidden p-2 rounded-lg bg-hw-card border border-hw-border text-hw-text-secondary hover:text-hw-text"
          aria-label="Open navigation"
        >
          <Menu className="w-4 h-4" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-sm sm:text-base font-semibold text-hw-text truncate">
              {currentNav.label}
            </h1>
            {overallStatus && <StatusBadge status={overallStatus} />}
            {/* Live Watch indicator — Amber pulse */}
            {monitorActive && (
              <span className="hidden lg:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium bg-hw-accent/15 text-hw-accent border border-hw-accent/30">
                <span className="w-1.5 h-1.5 rounded-full bg-hw-accent animate-pulse" />
                Live Watch
              </span>
            )}
          </div>
          <p className="text-[11px] text-hw-text-muted hidden sm:block">
            HASHWATCH • Every File. Every Change. Every Time.
          </p>
        </div>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Refresh */}
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          title="Refresh backend state"
          className="p-2 rounded-lg bg-hw-card hover:bg-hw-card-elevated border border-hw-border text-hw-text-secondary hover:text-hw-text transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>

        {/* Create Baseline — secondary action */}
        <button
          type="button"
          onClick={onCreateBaseline}
          disabled={busyAction !== '' || !online}
          className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium bg-hw-card hover:bg-hw-card-elevated border border-hw-border-strong text-hw-text-secondary hover:text-hw-text transition-colors disabled:opacity-40"
        >
          <Database className="w-3.5 h-3.5 text-hw-text-muted" />
          {busyAction === 'baseline' ? 'Creating...' : 'Create Baseline'}
        </button>

        {/* Run Scan — primary Amber CTA */}
        <button
          type="button"
          onClick={onRunScan}
          disabled={busyAction !== '' || !online || !baselineExists}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-hw-accent text-hw-bg hover:bg-hw-accent-hover transition-colors disabled:opacity-40"
        >
          <ScanLine className={`w-3.5 h-3.5 ${busyAction === 'scan' ? 'animate-pulse' : ''}`} />
          {busyAction === 'scan' ? 'Scanning...' : 'Run Integrity Scan'}
        </button>
      </div>
    </header>
  );
}
