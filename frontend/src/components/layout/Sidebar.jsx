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
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'files', label: 'File Monitoring', icon: FolderSearch },
  { id: 'scans', label: 'Integrity Scans', icon: ScanLine },
  { id: 'baselines', label: 'Baselines', icon: Database },
  { id: 'events', label: 'Security Events', icon: ShieldAlert },
  { id: 'reports', label: 'Reports', icon: FileText },
  { id: 'settings', label: 'Settings', icon: Settings },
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
      animate={{ width: collapsed ? 72 : 244 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="hidden md:flex flex-col shrink-0 bg-hw-bg-secondary border-r border-hw-border h-screen sticky top-0 select-none"
    >
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-hw-border">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="w-9 h-9 rounded-lg bg-hw-card border border-hw-border-strong flex items-center justify-center shrink-0">
            <HashwatchLogo className="w-5 h-5" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="text-sm font-semibold tracking-tight text-hw-text truncate">
                {BRAND.name}
              </div>
              <div className="text-[11px] text-hw-text-muted truncate">
                FIM Security Console
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-2.5 py-4 space-y-1 overflow-y-auto">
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
                  ? 'bg-hw-card-elevated text-hw-text border border-hw-border-strong'
                  : 'text-hw-text-secondary hover:text-hw-text hover:bg-hw-card/60 border border-transparent'
              }`}
            >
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
      <div className="p-3 border-t border-hw-border space-y-2">
        <div
          className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg bg-hw-bg border border-hw-border ${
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
              <p className="text-[10px] font-mono text-hw-text-muted truncate">
                127.0.0.1:8000
              </p>
            </div>
          )}
        </div>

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
