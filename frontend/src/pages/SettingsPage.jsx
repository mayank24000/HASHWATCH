import { motion } from 'framer-motion';
import { Lock, Shield, Cpu } from 'lucide-react';

export function SettingsPage({ online }) {
  const rows = [
    {
      icon: Lock,
      title: 'Local API Binding',
      description: 'FastAPI backend is restricted strictly to localhost with CORS limited to Vite.',
      value: 'http://127.0.0.1:8000',
    },
    {
      icon: Cpu,
      title: 'Cryptographic Hashing Engine',
      description: 'Streaming 64 KB chunked SHA-256 verification via Python hashlib.',
      value: 'SHA-256 (64 KB chunks)',
    },
    {
      icon: Shield,
      title: 'Filesystem Safety Policy',
      description:
        'Non-destructive read-only scanning. Symbolic links are skipped and internal data directories are excluded.',
      value: 'Read-Only • No Symlinks',
    },
  ];

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-hw-card border border-hw-border rounded-xl p-6 shadow-panel space-y-5"
    >
      <div className="border-b border-hw-border pb-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-hw-text">System & Security Configuration</h2>
          <p className="text-xs text-hw-text-secondary mt-0.5">
            Active runtime posture of the HASHWATCH security engine.
          </p>
        </div>
        <span
          className={`text-xs font-mono px-2.5 py-1 rounded border ${
            online
              ? 'bg-hw-success/10 text-hw-success border-hw-success/25'
              : 'bg-hw-danger/10 text-hw-danger border-hw-danger/25'
          }`}
        >
          {online ? 'BACKEND ONLINE' : 'BACKEND OFFLINE'}
        </span>
      </div>

      <div className="divide-y divide-hw-border/60">
        {rows.map((row) => {
          const Icon = row.icon;
          return (
            <div
              key={row.title}
              className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-hw-bg-secondary border border-hw-border flex items-center justify-center text-hw-accent shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-medium text-hw-text">{row.title}</h3>
                  <p className="text-xs text-hw-text-secondary mt-0.5">{row.description}</p>
                </div>
              </div>
              <span className="font-mono text-xs text-hw-text bg-hw-bg-secondary border border-hw-border rounded-md px-3 py-1.5 shrink-0">
                {row.value}
              </span>
            </div>
          );
        })}
      </div>
    </motion.section>
  );
}
