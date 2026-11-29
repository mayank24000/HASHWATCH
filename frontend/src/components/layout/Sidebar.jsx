import { motion } from 'framer-motion';
import {
  LayoutDashboard, FolderSearch, ScanLine, Database, ShieldAlert, FileText,
  Settings, PanelLeftClose, PanelLeftOpen, Fingerprint,
} from 'lucide-react';
import { HashwatchLogo } from '../common/HashwatchLogo';
import { BRAND } from '../../constants/theme';

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'files', label: 'File monitoring', icon: FolderSearch },
  { id: 'scans', label: 'Integrity scans', icon: ScanLine },
  { id: 'baselines', label: 'Baselines', icon: Database },
  { id: 'events', label: 'Security events', icon: ShieldAlert },
  { id: 'reports', label: 'Reports', icon: FileText },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({ activePage, onNavigate, collapsed, onToggleCollapse, online, loading }) {
  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 76 : 252 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      className="hidden md:flex flex-col shrink-0 bg-hw-bg-secondary border-r border-hw-border h-screen sticky top-0 select-none overflow-hidden"
    >
      <div className={`h-[76px] px-5 flex items-center ${collapsed ? 'justify-center' : 'gap-3'} border-b border-hw-border shrink-0`}>
        <div className="w-9 h-9 rounded-xl bg-hw-accent/10 border border-hw-accent/25 flex items-center justify-center shrink-0 shadow-[0_0_24px_rgba(115,224,255,.08)]">
          <HashwatchLogo className="w-[19px] h-[19px]" />
        </div>
        {!collapsed && <div className="min-w-0">
          <div className="text-[14px] font-bold tracking-[.12em] text-hw-text truncate">{BRAND.name}</div>
          <div className="text-[10px] text-hw-text-muted tracking-wide mt-0.5">{BRAND.descriptor}</div>
        </div>}
      </div>

      <div className={`px-5 pt-7 pb-2 eyebrow ${collapsed ? 'text-center' : ''}`}>{collapsed ? 'HW' : 'Workspace'}</div>
      <nav aria-label="Primary navigation" className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activePage === id;
          return <button key={id} type="button" onClick={() => onNavigate(id)} title={collapsed ? label : undefined}
            aria-current={active ? 'page' : undefined}
            className={`group relative w-full flex items-center gap-3 px-3 py-[11px] rounded-lg text-[13px] font-medium transition-all ${collapsed ? 'justify-center' : ''} ${active ? 'bg-[#182738] text-hw-text' : 'text-hw-text-secondary hover:text-hw-text hover:bg-white/[.035]'}`}>
            {active && <motion.span layoutId="sidebar-active-indicator" className="absolute left-0 top-2 bottom-2 w-[2px] rounded-r bg-hw-accent shadow-[0_0_10px_rgba(115,224,255,.45)]" />}
            <Icon className={`w-[17px] h-[17px] shrink-0 ${active ? 'text-hw-accent' : 'text-hw-text-muted group-hover:text-hw-text-secondary'}`} strokeWidth={1.8} />
            {!collapsed && <span className="truncate">{label}</span>}
          </button>;
        })}
      </nav>

      <div className="p-3 border-t border-hw-border space-y-2 shrink-0">
        <div className={`flex items-center gap-3 px-3 py-3 rounded-lg bg-hw-bg border border-hw-border ${collapsed ? 'justify-center px-2' : ''}`} title={online ? 'Local engine connected' : 'Engine offline'}>
          <span className={`relative flex w-2 h-2 shrink-0 rounded-full ${loading ? 'bg-hw-warning animate-pulse' : online ? 'bg-hw-success' : 'bg-hw-danger'}`}>
            {online && !loading && <span className="absolute inset-0 rounded-full bg-hw-success animate-ping opacity-20" />}
          </span>
          {!collapsed && <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium text-hw-text">{loading ? 'Connecting to engine' : online ? 'Engine connected' : 'Engine offline'}</p>
            <p className="text-[10px] font-mono text-hw-text-muted mt-1 truncate">127.0.0.1:8000</p>
          </div>}
          {!collapsed && <Fingerprint className="w-4 h-4 text-hw-text-muted" strokeWidth={1.6} />}
        </div>
        <button type="button" onClick={onToggleCollapse} className={`w-full flex items-center ${collapsed ? 'justify-center' : ''} gap-2 px-3 py-2 rounded-md text-[11px] text-hw-text-muted hover:text-hw-text hover:bg-white/[.035]`} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
          {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <><PanelLeftClose className="w-4 h-4" /><span>Collapse sidebar</span></>}
        </button>
      </div>
    </motion.aside>
  );
}
