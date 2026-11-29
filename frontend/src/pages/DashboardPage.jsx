import { motion } from 'framer-motion';
import {
  Activity, ArrowUpRight, Clock3, Database, Fingerprint,
  FolderOpen, ScanLine, ShieldAlert, ShieldCheck, Waves,
} from 'lucide-react';
import { StatusBadge } from '../components/common/StatusBadge';
import { EmptyState } from '../components/common/EmptyState';
import { formatBytes, formatTimestamp, getFileName, shortHash } from '../utils/formatters';

function getOverviewCopy(dashboard) {
  if (!dashboard || dashboard.targets_count === 0) return { eyebrow: 'SYSTEM AWAITING INPUT', title: 'Start with the files that matter.', summary: 'Select local files or folders to begin tracking their SHA-256 fingerprints.', tone: 'text-hw-text' };
  if (!dashboard.baseline_exists) return { eyebrow: 'TRUSTED REFERENCE NEEDED', title: `${dashboard.targets_count} target${dashboard.targets_count === 1 ? '' : 's'} ready to protect.`, summary: 'Create a baseline to establish the trusted state for every discovered file.', tone: 'text-hw-text' };
  if (dashboard.overall_status === 'UNVERIFIED') return { eyebrow: 'BASELINE ESTABLISHED', title: 'Ready for integrity verification.', summary: `${dashboard.baseline_file_count} file${dashboard.baseline_file_count === 1 ? '' : 's'} are recorded. Run a scan to compare the current disk state.`, tone: 'text-hw-text' };
  if (dashboard.overall_status === 'SECURE') return { eyebrow: 'INTEGRITY VERIFIED', title: 'Your files match the trusted state.', summary: 'Every file checked in the latest scan matches its baseline fingerprint.', tone: 'text-hw-success' };
  if (dashboard.overall_status === 'WARNING') return { eyebrow: 'REVIEW SCAN WARNINGS', title: 'Some files could not be verified.', summary: 'Review the latest scan for read errors or inaccessible files.', tone: 'text-hw-warning' };
  return { eyebrow: 'CHANGES REQUIRE REVIEW', title: 'The latest scan found differences.', summary: 'Review modified, deleted, or newly discovered files against the trusted baseline.', tone: 'text-hw-danger' };
}

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.055 } } };
const rise = { hidden: { opacity: 0, y: 9 }, show: { opacity: 1, y: 0, transition: { duration: .3, ease: [.22, 1, .36, 1] } } };

export function DashboardPage({ dashboard, filesData, scanHistory, securityEvents = [], busyAction, online, onRunScan, onCreateBaseline, onNavigate, onInspectFile }) {
  const overview = getOverviewCopy(dashboard);
  const counts = dashboard?.counts || { total_files: 0, unchanged: 0, modified: 0, deleted: 0, new: 0, errors: 0 };
  const hasScan = Boolean(dashboard?.latest_scan);
  const evaluated = counts.unchanged + counts.modified + counts.deleted + counts.new + counts.errors;
  const priority = { MODIFIED: 0, DELETED: 1, NEW: 2, ERROR: 3, UNCHANGED: 4, PENDING: 5 };
  const files = [...(dashboard?.latest_scan?.results || filesData.files || [])].sort((a, b) => (priority[a.status] ?? 9) - (priority[b.status] ?? 9)).slice(0, 6);
  const segments = [
    { label: 'Verified', count: counts.unchanged, color: 'bg-hw-success', text: 'text-hw-success' },
    { label: 'Modified', count: counts.modified, color: 'bg-hw-warning', text: 'text-hw-warning' },
    { label: 'Deleted', count: counts.deleted, color: 'bg-hw-danger', text: 'text-hw-danger' },
    { label: 'New', count: counts.new, color: 'bg-hw-accent', text: 'text-hw-accent' },
    { label: 'Errors', count: counts.errors, color: 'bg-hw-text-muted', text: 'text-hw-text-muted' },
  ];
  const events = (securityEvents || []).slice(0, 5);

  return <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-6 pb-8">
    <motion.div variants={rise} className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-2">
      <div><p className="eyebrow mb-2">Security overview <span className="text-hw-text-muted">/ local engine</span></p><h2 className="text-[26px] sm:text-[32px] font-semibold tracking-[-.04em] text-hw-text leading-tight">Integrity, at a glance.</h2><p className="text-sm text-hw-text-secondary mt-2">A live view of your monitored filesystem and trusted baseline.</p></div>
      <div className="flex items-center gap-2 text-[11px] font-mono text-hw-text-muted"><span className={`w-2 h-2 rounded-full ${online ? 'bg-hw-success' : 'bg-hw-danger'}`} />{online ? 'ENGINE CONNECTED' : 'ENGINE OFFLINE'}</div>
    </motion.div>

    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
      <motion.section variants={rise} className="xl:col-span-8 relative overflow-hidden rounded-xl border border-hw-border bg-hw-bg-secondary min-h-[280px] p-6 sm:p-8 flex flex-col justify-between">
        <div className="absolute inset-0 app-backdrop opacity-40 pointer-events-none" />
        <div className="absolute -right-20 -top-24 w-[340px] h-[340px] rounded-full border border-hw-accent/[.06] pointer-events-none" />
        <div className="absolute right-[-72px] top-[-76px] w-[245px] h-[245px] rounded-full border border-hw-accent/[.08] pointer-events-none" />
        {busyAction === 'scan' && <motion.div initial={{ x: '-100%' }} animate={{ x: '100%' }} transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }} className="absolute top-0 left-0 h-px w-1/2 bg-gradient-to-r from-transparent via-hw-accent to-transparent" />}
        <div className="relative z-[1] max-w-[680px]">
          <div className="flex items-center gap-2 mb-4"><span className="w-1.5 h-1.5 bg-hw-accent rounded-full" /><span className="eyebrow">{busyAction === 'scan' ? 'SCAN RUNNING' : overview.eyebrow}</span>{dashboard && <StatusBadge status={dashboard.overall_status} />}</div>
          <h3 className={`text-3xl sm:text-[38px] leading-[1.06] tracking-[-.045em] font-semibold max-w-[620px] text-balance ${overview.tone}`}>{busyAction === 'scan' ? 'Comparing current fingerprints.' : overview.title}</h3>
          <p className="text-sm text-hw-text-secondary mt-3 max-w-[560px] leading-relaxed">{busyAction === 'scan' ? 'The local engine is checking monitored files against the trusted baseline. Results appear when the scan completes.' : overview.summary}</p>
        </div>
        <div className="relative z-[1] mt-8 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="grid grid-cols-3 gap-5 sm:gap-8">
            <div><p className="eyebrow !text-[9px] !text-hw-text-muted">TARGETS</p><p className="mt-1.5 text-2xl font-semibold tabular-nums tracking-tight">{dashboard?.targets_count ?? 0}</p></div>
            <div><p className="eyebrow !text-[9px] !text-hw-text-muted">BASELINED</p><p className="mt-1.5 text-2xl font-semibold tabular-nums tracking-tight">{dashboard?.baseline_file_count ?? 0}</p></div>
            <div><p className="eyebrow !text-[9px] !text-hw-text-muted">LAST SCAN</p><p className="mt-2 text-[11px] font-mono text-hw-text-secondary">{formatTimestamp(dashboard?.last_scan_at)}</p></div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={onCreateBaseline} disabled={busyAction !== '' || !online} className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-xs font-medium bg-hw-bg/80 hover:bg-hw-card-elevated border border-hw-border text-hw-text-secondary hover:text-hw-text disabled:opacity-40"><Database className="w-3.5 h-3.5" />{busyAction === 'baseline' ? 'Creating…' : 'Create baseline'}</button>
            <button type="button" onClick={onRunScan} disabled={busyAction !== '' || !online || !dashboard?.baseline_exists} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-hw-accent text-[#142B2B] hover:bg-hw-accent-hover shadow-[0_5px_20px_rgba(255,181,71,.12)] disabled:opacity-40"><ScanLine className={`w-3.5 h-3.5 ${busyAction === 'scan' ? 'animate-pulse' : ''}`} />{busyAction === 'scan' ? 'Scanning…' : 'Run integrity scan'}</button>
          </div>
        </div>
      </motion.section>

      <motion.section variants={rise} className="xl:col-span-4 rounded-xl border border-hw-border bg-hw-card p-5 sm:p-6 flex flex-col justify-between min-h-[280px]">
        <div className="flex items-start justify-between"><div><p className="eyebrow !text-[9px] !text-hw-text-muted">FILE INTEGRITY</p><h3 className="text-[15px] font-semibold mt-2">Latest verification</h3></div><div className="w-9 h-9 rounded-lg bg-hw-accent/[.08] border border-hw-accent/[.15] grid place-items-center"><Fingerprint className="w-[17px] h-[17px] text-hw-accent" strokeWidth={1.7} /></div></div>
        {hasScan && evaluated > 0 ? <>
          <div className="mt-6"><div className="flex justify-between items-end mb-2"><span className="text-[11px] text-hw-text-muted">{counts.total_files} files evaluated</span><span className="text-xs font-mono text-hw-text-secondary">Scan #{dashboard.latest_scan.scan_id}</span></div><div className="h-2 w-full rounded-sm bg-hw-bg overflow-hidden flex">{segments.map((s) => s.count > 0 && <div key={s.label} style={{ width: `${s.count / evaluated * 100}%` }} className={`${s.color} transition-all duration-500`} title={`${s.label}: ${s.count}`} />)}</div></div>
          <div className="grid grid-cols-5 gap-2 mt-5">{segments.map(({ label, count, text }) => <div key={label} className="min-w-0"><p className="text-[9px] text-hw-text-muted truncate">{label}</p><p className={`mt-1 text-lg font-semibold tabular-nums ${text}`}>{count}</p></div>)}</div>
        </> : <div className="mt-6 py-6 border-t border-hw-border flex items-center gap-4"><div className="w-10 h-10 rounded-full border border-hw-border grid place-items-center shrink-0"><Activity className="w-4 h-4 text-hw-text-muted" /></div><div><p className="text-sm text-hw-text-secondary">No scan data yet</p><p className="text-xs text-hw-text-muted mt-1">The distribution will appear after verification.</p></div></div>}
        <div className="pt-4 mt-4 border-t border-hw-border flex items-center justify-between text-[11px]"><span className="flex items-center gap-2 text-hw-text-muted"><Clock3 className="w-3.5 h-3.5" />Last verified</span><span className="font-mono text-hw-text-secondary">{formatTimestamp(dashboard?.last_scan_at)}</span></div>
      </motion.section>
    </div>

    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
      <motion.section variants={rise} className="xl:col-span-7 rounded-xl border border-hw-border bg-hw-card overflow-hidden">
        <div className="px-5 py-4 border-b border-hw-border flex items-center justify-between gap-4"><div className="flex items-center gap-3"><div className="w-8 h-8 grid place-items-center rounded-md bg-hw-bg border border-hw-border"><FolderOpen className="w-4 h-4 text-hw-text-secondary" /></div><div><h3 className="text-sm font-semibold">File integrity overview</h3><p className="text-[11px] text-hw-text-muted mt-0.5">Changes and anomalies first</p></div></div><button type="button" onClick={() => onNavigate('files')} className="inline-flex items-center gap-1.5 text-[11px] text-hw-accent hover:text-hw-text">All files <ArrowUpRight className="w-3.5 h-3.5" /></button></div>
        {files.length === 0 ? <div className="p-5"><EmptyState icon={ShieldCheck} title="No files monitored yet" description="Select a local folder or file to begin tracking its integrity." action={<button type="button" onClick={() => onNavigate('files')} className="px-3 py-2 rounded-md text-xs font-medium bg-hw-accent text-hw-bg">Select files or folders</button>} /></div> : <div className="overflow-x-auto"><table className="w-full text-left text-xs data-table"><thead className="text-[9px] text-hw-text-muted border-b border-hw-border"><tr><th className="px-5 py-3 font-medium">FILE / PATH</th><th className="px-3 py-3 font-medium">STATE</th><th className="px-3 py-3 font-medium hidden sm:table-cell">SIZE</th><th className="px-5 py-3 font-medium hidden md:table-cell">SHA-256</th></tr></thead><tbody className="divide-y divide-hw-border/70">{files.map((file) => <tr key={file.path} onClick={() => onInspectFile(file)} className="cursor-pointer"><td className="px-5 py-3 max-w-[260px]"><div className="font-medium text-hw-text truncate">{getFileName(file.path)}</div><div className="font-mono text-[10px] text-hw-text-muted truncate mt-1">{file.path}</div></td><td className="px-3 py-3"><StatusBadge status={file.status} /></td><td className="px-3 py-3 font-mono text-[10px] text-hw-text-secondary hidden sm:table-cell">{formatBytes(file.size)}</td><td className="px-5 py-3 font-mono text-[10px] text-hw-accent hidden md:table-cell">{shortHash(file.current_sha256 || file.baseline_sha256, 7, 5)}</td></tr>)}</tbody></table></div>}
      </motion.section>

      <motion.section variants={rise} className="xl:col-span-5 rounded-xl border border-hw-border bg-hw-card p-5 sm:p-6">
        <div className="flex items-start justify-between mb-5"><div><p className="eyebrow !text-[9px] !text-hw-text-muted">ACTIVITY STREAM</p><h3 className="text-sm font-semibold mt-2">Recent security events</h3></div><button type="button" onClick={() => onNavigate('events')} className="text-[11px] text-hw-accent hover:text-hw-text inline-flex items-center gap-1">View log <ArrowUpRight className="w-3 h-3" /></button></div>
        {events.length ? <div className="space-y-0">{events.map((evt, i) => <div key={evt.event_id} className="relative flex gap-3 pb-4 last:pb-0"><div className="relative flex flex-col items-center"><span className={`w-2 h-2 mt-1 rounded-full ${evt.severity === 'HIGH' ? 'bg-hw-danger' : evt.severity === 'MEDIUM' ? 'bg-hw-warning' : 'bg-hw-accent'}`} />{i < events.length - 1 && <span className="absolute top-4 bottom-0 w-px bg-hw-border" />}</div><div className="min-w-0 flex-1 pb-3 border-b border-hw-border/70 last:border-0"><div className="flex items-start justify-between gap-2"><p className="text-xs text-hw-text leading-relaxed">{evt.description}</p><span className="shrink-0 font-mono text-[9px] text-hw-text-muted">{formatTimestamp(evt.timestamp)}</span></div>{evt.file_path && <p className="font-mono text-[10px] text-hw-text-muted truncate mt-1.5">{evt.file_path}</p>}</div></div>)}</div> : <div className="py-8 text-center border-t border-hw-border"><div className="w-9 h-9 mx-auto rounded-full bg-hw-bg border border-hw-border grid place-items-center"><ShieldAlert className="w-4 h-4 text-hw-text-muted" /></div><p className="text-xs font-medium text-hw-text-secondary mt-3">No security events recorded</p><p className="text-[11px] text-hw-text-muted mt-1">Start real-time monitoring to capture file changes.</p></div>}
        <div className="mt-5 pt-4 border-t border-hw-border"><div className="flex items-center justify-between mb-3"><div className="flex items-center gap-2"><Waves className="w-3.5 h-3.5 text-hw-accent" /><span className="text-xs font-medium">Scan history</span></div><button type="button" onClick={() => onNavigate('scans')} className="text-[10px] text-hw-text-muted hover:text-hw-accent">All scans →</button></div>
          {scanHistory.length ? <div className="space-y-2">{scanHistory.slice(0, 3).map((scan) => <div key={scan.scan_id} className="flex items-center justify-between gap-3 text-[10px]"><span className="font-mono text-hw-text-secondary">#{scan.scan_id}<span className="text-hw-text-muted ml-2">{formatTimestamp(scan.scanned_at)}</span></span><span className="flex items-center gap-2 text-hw-text-muted">{scan.unchanged} verified <StatusBadge status={scan.overall_status} /></span></div>)}</div> : <p className="text-[11px] text-hw-text-muted">Completed scans will appear here.</p>}</div>
      </motion.section>
    </div>
  </motion.div>;
}
