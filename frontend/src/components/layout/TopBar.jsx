import { Database, Menu, RefreshCw, ScanLine } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { NAV_ITEMS } from './Sidebar';

export function TopBar({ activePage, overallStatus, monitorActive, online, loading, busyAction, baselineExists, onRunScan, onCreateBaseline, onRefresh, onOpenMobileNav }) {
  const currentNav = NAV_ITEMS.find((n) => n.id === activePage) || NAV_ITEMS[0];
  return (
    <header className="min-h-[72px] sticky top-0 z-20 border-b border-hw-border bg-hw-bg-secondary/90 backdrop-blur-xl px-4 sm:px-7 flex items-center justify-between gap-4 shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <button type="button" onClick={onOpenMobileNav} className="md:hidden p-2 rounded-lg bg-hw-card border border-hw-border text-hw-text-secondary hover:text-hw-text" aria-label="Open navigation"><Menu className="w-4 h-4" /></button>
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="hidden sm:inline-block eyebrow !text-[9px] !tracking-[.16em]">HASHWATCH /</span>
            <h1 className="text-sm sm:text-[15px] font-semibold text-hw-text truncate">{currentNav.label}</h1>
            {activePage === 'dashboard' && overallStatus && <StatusBadge status={overallStatus} />}
            {monitorActive && <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded border border-hw-success/20 bg-hw-success/[.07] text-[10px] text-hw-success font-medium"><span className="w-1.5 h-1.5 rounded-full bg-hw-success animate-pulse" />Live watch</span>}
          </div>
          <p className="text-[11px] text-hw-text-muted mt-1 hidden sm:block">Every File. Every Change. Every Time.</p>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <div className="hidden lg:flex items-center gap-2 mr-2 text-[10px] font-mono text-hw-text-muted"><span className={`w-1.5 h-1.5 rounded-full ${loading ? 'bg-hw-warning animate-pulse' : online ? 'bg-hw-success' : 'bg-hw-danger'}`} />{loading ? 'SYNCING' : online ? 'CONNECTED' : 'OFFLINE'}</div>
        <button type="button" onClick={onRefresh} disabled={loading} title="Refresh backend state" className="p-2.5 rounded-lg bg-transparent hover:bg-white/[.05] border border-transparent hover:border-hw-border text-hw-text-secondary hover:text-hw-text disabled:opacity-50"><RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /></button>
        <button type="button" onClick={onCreateBaseline} disabled={busyAction !== '' || !online} className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-xs font-medium bg-hw-card hover:bg-hw-card-elevated border border-hw-border text-hw-text-secondary hover:text-hw-text disabled:opacity-40"><Database className="w-3.5 h-3.5" />{busyAction === 'baseline' ? 'Creating…' : 'Create baseline'}</button>
        <button type="button" onClick={onRunScan} disabled={busyAction !== '' || !online || !baselineExists} className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2.5 rounded-lg text-xs font-semibold bg-hw-accent text-[#07111A] hover:bg-hw-accent-hover shadow-[0_4px_20px_rgba(115,224,255,.12)] disabled:opacity-40"><ScanLine className={`w-3.5 h-3.5 ${busyAction === 'scan' ? 'animate-pulse' : ''}`} />{busyAction === 'scan' ? 'Scanning…' : <span className="hidden sm:inline">Run integrity scan</span>}{busyAction !== 'scan' && <span className="sm:hidden">Scan</span>}</button>
      </div>
    </header>
  );
}
