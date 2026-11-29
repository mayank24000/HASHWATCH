import { Fragment, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  FolderPlus,
  Search,
  Trash2,
  ChevronDown,
  ChevronRight,
  Eye,
  FolderSearch,
} from 'lucide-react';
import { StatusBadge } from '../components/common/StatusBadge';
import { EmptyState } from '../components/common/EmptyState';
import { formatBytes, formatTimestamp, getFileName, shortHash } from '../utils/formatters';

const STATUS_FILTERS = ['ALL', 'UNCHANGED', 'MODIFIED', 'DELETED', 'NEW', 'ERROR', 'PENDING'];

export function FileMonitoringPage({
  filesData,
  busyAction,
  onAddPath,
  onRemovePath,
  onInspectFile,
}) {
  const [pathInput, setPathInput]   = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [expandedRow, setExpandedRow]   = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = pathInput.trim();
    if (!trimmed) return;
    const ok = await onAddPath(trimmed);
    if (ok) setPathInput('');
  };

  const filteredFiles = useMemo(() => {
    return (filesData.files || []).filter((item) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        item.path.toLowerCase().includes(q) || getFileName(item.path).toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'ALL' || item.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [filesData.files, searchQuery, statusFilter]);

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-2">
        <div><p className="eyebrow mb-2">Attack surface / inventory</p><h2 className="text-[26px] sm:text-[32px] font-semibold tracking-[-.04em] leading-tight">File monitoring</h2><p className="text-sm text-hw-text-secondary mt-2">Choose what HASHWATCH watches and inspect each file’s current fingerprint.</p></div>
        <div className="flex items-center gap-3 text-xs text-hw-text-muted font-mono"><span className="text-xl text-hw-text font-semibold tabular-nums">{filesData.total_discovered ?? 0}</span> FILES DISCOVERED</div>
      </div>
      {/* ── Path Selection ──────────────────────────────────────── */}
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-hw-card border border-hw-border rounded-xl p-5 sm:p-6 space-y-4"
      >
        <div>
          <h2 className="text-sm font-semibold text-hw-text">Select files and folders</h2>
          <p className="text-xs text-hw-text-secondary mt-0.5">
            Add local file or folder paths to include in HASHWATCH SHA-256 verification.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={pathInput}
            onChange={(e) => setPathInput(e.target.value)}
            placeholder="Enter Windows file or folder path (e.g. D:\TestMonitor)"
            className="flex-1 bg-hw-bg border border-hw-border rounded-lg px-3.5 py-2.5 text-sm font-mono text-hw-text placeholder:text-hw-text-muted placeholder:font-sans focus:outline-none focus:border-hw-accent"
          />
          <button
            type="submit"
            disabled={busyAction !== '' || !pathInput.trim()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-hw-accent text-hw-bg hover:bg-hw-accent-hover transition-colors disabled:opacity-40"
          >
            <FolderPlus className="w-4 h-4" />
            Add monitored path
          </button>
        </form>

        {/* Target chips */}
        {filesData.targets?.length > 0 && (
          <div className="pt-3 border-t border-hw-border">
            <p className="text-[11px] font-medium text-hw-text-muted uppercase tracking-wider mb-2">
              Selected Targets ({filesData.targets.length})
            </p>
            <div className="flex flex-wrap gap-2">
              {filesData.targets.map((target) => (
                <div
                  key={target}
                  className="inline-flex items-center gap-2 bg-hw-bg border border-hw-border rounded-md px-2.5 py-1.5 text-xs font-mono text-hw-text"
                >
                  <span className="truncate max-w-xs sm:max-w-md">{target}</span>
                  <button
                    type="button"
                    onClick={() => onRemovePath(target)}
                    disabled={busyAction !== ''}
                    className="text-hw-text-muted hover:text-hw-danger transition-colors"
                    title="Remove target"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </motion.section>

      {/* ── File Inventory Table ─────────────────────────────────── */}
        <section className="bg-hw-card border border-hw-border rounded-xl overflow-hidden">
        {/* Table toolbar */}
        <div className="p-4 border-b border-hw-border flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h3 className="text-sm font-semibold text-hw-text">Discovered File Inventory</h3>
            <span className="px-2 py-0.5 rounded bg-hw-bg border border-hw-border text-xs font-mono text-hw-accent tabular-nums">
              {filesData.total_discovered ?? 0} files
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-hw-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search file or path..."
                className="bg-hw-bg border border-hw-border rounded-lg pl-8 pr-3 py-1.5 text-xs text-hw-text focus:outline-none focus:border-hw-accent"
              />
            </div>

            {/* Status filter pills */}
            <div className="flex flex-wrap gap-1 bg-hw-bg border border-hw-border rounded-lg p-1">
              {STATUS_FILTERS.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                    statusFilter === st
                      ? 'bg-hw-accent/15 text-hw-accent'
                      : 'text-hw-text-muted hover:text-hw-text'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>

        {(filesData.files || []).length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={FolderSearch}
              title="No Monitored Files Discovered"
              description="Add a file or folder path above to begin tracking cryptographic SHA-256 fingerprints."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-hw-bg text-hw-text-muted border-b border-hw-border uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="w-8 px-3 py-3" />
                  <th className="px-4 py-3 font-medium">File Name &amp; Path</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Size</th>
                  <th className="px-4 py-3 font-medium">Last Modified</th>
                  <th className="px-4 py-3 font-medium">SHA-256 Digest</th>
                  <th className="px-4 py-3 font-medium text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hw-border/50">
                {filteredFiles.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-hw-text-muted">
                      No files match your search or status filter.
                    </td>
                  </tr>
                ) : (
                  filteredFiles.map((file) => {
                    const isExpanded = expandedRow === file.path;
                    return (
                      <Fragment key={file.path}>
                        <tr className="hover:bg-hw-card-elevated/50 transition-colors">
                          <td className="px-3 py-3 text-hw-text-muted">
                            <button
                              type="button"
                              onClick={() => setExpandedRow(isExpanded ? null : file.path)}
                              className="p-1 hover:text-hw-text"
                              aria-label="Toggle hash details"
                            >
                              {isExpanded ? (
                                <ChevronDown className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </td>
                          <td className="px-4 py-3 max-w-xs">
                            <div className="font-medium text-hw-text truncate">
                              {getFileName(file.path)}
                            </div>
                            <div className="font-mono text-[11px] text-hw-text-muted truncate">
                              {file.path}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={file.status} />
                          </td>
                          <td className="px-4 py-3 font-mono text-hw-text-secondary tabular-nums">
                            {formatBytes(file.size)}
                          </td>
                          <td className="px-4 py-3 font-mono text-[11px] text-hw-text-secondary">
                            {formatTimestamp(file.modified_at)}
                          </td>
                          <td className="px-4 py-3 font-mono text-hw-accent">
                            {shortHash(file.current_sha256 || file.baseline_sha256)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => onInspectFile(file)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-hw-bg hover:bg-hw-card-elevated border border-hw-border text-[11px] text-hw-text-secondary hover:text-hw-text transition-colors"
                            >
                              <Eye className="w-3 h-3" />
                              Details
                            </button>
                          </td>
                        </tr>

                        {isExpanded && (
                          <tr className="bg-hw-bg/80">
                            <td colSpan={7} className="px-6 py-3.5 text-[11px] font-mono space-y-1.5">
                              <div className="flex flex-col sm:flex-row sm:gap-4">
                                <span className="text-hw-text-muted w-32 shrink-0">FULL PATH:</span>
                                <span className="text-hw-text break-all">{file.path}</span>
                              </div>
                              <div className="flex flex-col sm:flex-row sm:gap-4">
                                <span className="text-hw-text-muted w-32 shrink-0">BASELINE SHA-256:</span>
                                <span className="text-hw-text-secondary break-all">
                                  {file.baseline_sha256 || 'Not in baseline'}
                                </span>
                              </div>
                              <div className="flex flex-col sm:flex-row sm:gap-4">
                                <span className="text-hw-text-muted w-32 shrink-0">CURRENT SHA-256:</span>
                                <span
                                  className={
                                    file.current_sha256 &&
                                    file.baseline_sha256 &&
                                    file.current_sha256 !== file.baseline_sha256
                                      ? 'text-hw-warning break-all'
                                      : 'text-hw-text-secondary break-all'
                                  }
                                >
                                  {file.current_sha256 || 'Pending scan / unavailable'}
                                </span>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
