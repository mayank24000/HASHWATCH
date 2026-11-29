import { motion } from 'framer-motion';

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="bg-hw-card/50 border border-dashed border-hw-border-strong rounded-xl p-10 text-center flex flex-col items-center justify-center"
    >
      {Icon && (
        <div className="w-11 h-11 rounded-lg bg-hw-card-elevated border border-hw-border flex items-center justify-center text-hw-text-muted mb-4">
          <Icon className="w-5 h-5" />
        </div>
      )}
      <h3 className="text-base font-semibold text-hw-text">{title}</h3>
      <p className="text-sm text-hw-text-secondary max-w-md mt-1.5 leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </motion.div>
  );
}
