import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  FolderSearch,
  ScanLine,
  Database,
  ShieldAlert,
  FileText,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { HashwatchLogo } from '../common/HashwatchLogo';
import { BRAND } from '../../constants/theme';

export const NAV_ITEMS = [
  { id: 'dashboard',  label: 'Dashboard',        icon: LayoutDashboard },
  { id: 'files',      label: 'File Monitoring',   icon: FolderSearch },
  { id: 'scans',      label: 'Integrity Scans',   icon: ScanLine },
  { id: 'baselines',  label: 'Baselines',          icon: Database },
  { id: 'events',     label: 'Security Events',    icon: ShieldAlert },
  { id: 'reports',    label: 'Reports',            icon: FileText },
  { id: 'settings',   label: 'Settings',           icon: Settings },
];

export function Sidebar({
  activePage,
  onNavigate,
  collapsed,
  onToggleCollapse,
  online,
  loading,
}) {
  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 68 : 240 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="hidden md:flex flex-col shrink-0 bg-hw-bg-secondary border-r border-hw-border h-screen sticky top-0 select-none overflow-hidden"
    >
      {/* Brand Header */}
      <div className="h-16 px-3.5 flex items-center justify-between border-b border-hw-border shrink-0">
        <div className="flex items-center gap-3 overflow-hidden">
          {/* Logo mark — always visible */}
          <div className="w-8 h-8 rounded-lg bg-hw-accent/15 border border-hw-accent/30 flex items-center justify-center shrink-0">
            <HashwatchLogo className="w-4.5 h-4.5" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="text-sm font-bold tracking-tight text-hw-text truncate">
                {BRAND.name}
              </div>
              <div className="text-[11px] text-hw-text-muted truncate">
                FIM Security Console
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2 py-4 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              title={collapsed ? item.label : undefined}
              className={`group relative w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-medium transition-colors ${
                active
                  ? 'bg-hw-accent/15 text-hw-accent'
                  : 'text-hw-text-secondary hover:text-hw-text hover:bg-hw-card/70 border border-transparent'
              }`}
            >
              {/* Active left indicator */}
              {active && (
                <motion.span
                  layoutId="sidebar-active-indicator"
                  className="absolute left-0 top-2 bottom-2 w-0.5 rounded-r bg-hw-accent"
                />
              )}
              <Icon
                className={`w-4 h-4 shrink-0 transition-colors ${
                  active ? 'text-hw-accent' : 'text-hw-text-muted group-hover:text-hw-text-secondary'
                }`}
              />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* Engine Status & Collapse Toggle */}
      <div className="p-2.5 border-t border-hw-border space-y-1.5 shrink-0">
        {/* Engine status pill */}
        <div
          className={`flex items-center gap-2 px-2.5 py-2 rounded-lg bg-hw-bg border border-hw-border ${
            collapsed ? 'justify-center' : ''
          }`}
          title={online ? 'Local Engine Connected (127.0.0.1:8000)' : 'Engine Offline'}
        >
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              loading
                ? 'bg-hw-warning animate-pulse'
                : online
                ? 'bg-hw-success'
                : 'bg-hw-danger'
            }`}
          />
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-medium text-hw-text truncate">
                {loading ? 'Connecting...' : online ? 'Engine Online' : 'Engine Offline'}
              </p>
              <p className="text-[10px] font-mono text-hw-text-muted truncate">127.0.0.1:8000</p>
            </div>
          )}
        </div>

        {/* Collapse toggle */}
        <button
          type="button"
          onClick={onToggleCollapse}
          className="w-full flex items-center justify-center gap-2 px-2.5 py-2 rounded-lg text-xs text-hw-text-muted hover:text-hw-text hover:bg-hw-card/60 transition-colors"
        >
          {collapsed ? (
            <PanelLeftOpen className="w-4 h-4" />
          ) : (
            <>
              <PanelLeftClose className="w-4 h-4" />
              <span>Collapse Sidebar</span>
            </>
          )}
        </button>
      </div>
    </motion.aside>
  );
}
