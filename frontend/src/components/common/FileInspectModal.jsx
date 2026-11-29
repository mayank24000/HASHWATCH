import { AnimatePresence, motion } from 'framer-motion';
import { FileText, X } from 'lucide-react';
import { StatusBadge } from './StatusBadge';

export function FileInspectModal({ file, onClose }) {
  return (
    <AnimatePresence>
      {file && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18 }}
            className="w-full max-w-2xl bg-hw-card border border-hw-border rounded-xl p-6 shadow-modal"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-hw-border pb-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-hw-accent/10 border border-hw-accent/25 flex items-center justify-center text-hw-accent">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-hw-text">File Integrity Details</h3>
                  <p className="text-xs text-hw-text-muted">SHA-256 Cryptographic Inspection</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="text-hw-text-muted hover:text-hw-text transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 mt-5 text-sm">
              {/* Full path */}
              <div>
                <span className="text-xs uppercase tracking-wider text-hw-text-muted block mb-1">
                  Full File Path
                </span>
                <p className="font-mono text-xs bg-hw-bg border border-hw-border rounded-lg p-3 break-all text-hw-text">
                  {file.path}
                </p>
              </div>

              {/* Status / size / modified */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-hw-bg border border-hw-border rounded-lg p-3">
                  <span className="text-xs text-hw-text-muted block mb-1">Status</span>
                  <StatusBadge status={file.status} />
                </div>
                <div className="bg-hw-bg border border-hw-border rounded-lg p-3">
                  <span className="text-xs text-hw-text-muted block mb-1">File Size</span>
                  <span className="font-mono text-xs text-hw-text">
                    {file.size !== null && file.size !== undefined ? `${file.size} bytes` : 'N/A'}
                  </span>
                </div>
                <div className="bg-hw-bg border border-hw-border rounded-lg p-3">
                  <span className="text-xs text-hw-text-muted block mb-1">Modified (UTC)</span>
                  <span className="font-mono text-xs text-hw-text">
                    {file.modified_at ? new Date(file.modified_at).toLocaleString() : 'N/A'}
                  </span>
                </div>
              </div>

              {/* Baseline hash */}
              <div>
                <span className="text-xs uppercase tracking-wider text-hw-text-muted block mb-1">
                  Baseline SHA-256
                </span>
                <p className="font-mono text-xs bg-hw-bg border border-hw-border rounded-lg p-3 break-all text-hw-text-secondary">
                  {file.baseline_sha256 || 'Not recorded in baseline'}
                </p>
              </div>

              {/* Current hash — Amber when it differs */}
              <div>
                <span className="text-xs uppercase tracking-wider text-hw-text-muted block mb-1">
                  Current SHA-256
                </span>
                <p
                  className={`font-mono text-xs bg-hw-bg border rounded-lg p-3 break-all ${
                    file.current_sha256 &&
                    file.baseline_sha256 &&
                    file.current_sha256 !== file.baseline_sha256
                      ? 'border-hw-warning/40 text-hw-warning'
                      : 'border-hw-border text-hw-text-secondary'
                  }`}
                >
                  {file.current_sha256 || 'Unavailable — pending scan or file missing'}
                </p>
              </div>

              {file.error && (
                <div className="bg-hw-danger/10 border border-hw-danger/30 rounded-lg p-3 text-xs text-hw-danger">
                  <strong>Error:</strong> {file.error}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
