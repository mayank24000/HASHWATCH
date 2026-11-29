import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import {
  checkBackendHealth,
  createBaseline,
  getBaseline,
  getDashboard,
  getMonitoredFiles,
  getMonitoringStatus,
  getScanHistory,
  getSecurityEvents,
  removePath,
  runIntegrityScan,
  selectPaths,
  startMonitoring,
  stopMonitoring,
} from './services/api';
import { Sidebar, NAV_ITEMS } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { ConfirmModal } from './components/common/ConfirmModal';
import { FileInspectModal } from './components/common/FileInspectModal';
import { DashboardPage } from './pages/DashboardPage';
import { FileMonitoringPage } from './pages/FileMonitoringPage';
import { IntegrityScansPage } from './pages/IntegrityScansPage';
import { BaselinesPage } from './pages/BaselinesPage';
import { SecurityEventsPage } from './pages/SecurityEventsPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';

function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [online, setOnline] = useState(false);
  const [loading, setLoading] = useState(true);
  const [dataError, setDataError] = useState('');
  const [busyAction, setBusyAction] = useState('');

  const [dashboard, setDashboard] = useState(null);
  const [filesData, setFilesData] = useState({
    targets: [],
    total_discovered: 0,
    files: [],
    errors: [],
  });
  const [baselineInfo, setBaselineInfo] = useState(null);
  const [scanHistory, setScanHistory] = useState([]);
  const [monitorStatus, setMonitorStatus] = useState({
    active: false,
    started_at: null,
    watched_targets: [],
    event_count: 0,
    last_error: null,
  });
  const [securityEvents, setSecurityEvents] = useState([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsError, setEventsError] = useState('');

  const [toast, setToast] = useState(null);
  const [confirmReplaceOpen, setConfirmReplaceOpen] = useState(false);
  const [inspectedFile, setInspectedFile] = useState(null);

  const showToast = useCallback((type, message) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 5000);
  }, []);

  const refreshEvents = useCallback(async (showLoading = false) => {
    if (showLoading) setEventsLoading(true);
    try {
      const [monStat, evts] = await Promise.all([
        getMonitoringStatus(),
        getSecurityEvents(),
      ]);
      setMonitorStatus(monStat);
      setSecurityEvents(evts.events || []);
      setEventsError('');
      return true;
    } catch (err) {
      setEventsError(err.message || 'Unable to load security events.');
      return false;
    } finally {
      if (showLoading) setEventsLoading(false);
    }
  }, []);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    try {
      await checkBackendHealth();
      setOnline(true);
      const [dash, files, base, hist, monStat, evts] = await Promise.all([
        getDashboard(),
        getMonitoredFiles(),
        getBaseline(),
        getScanHistory(),
        getMonitoringStatus(),
        getSecurityEvents(),
      ]);
      setDashboard(dash);
      setFilesData(files);
      setBaselineInfo(base);
      setScanHistory(hist.scans || []);
      setMonitorStatus(monStat);
      setSecurityEvents(evts.events || []);
      setEventsError('');
      setDataError('');
    } catch (err) {
      setOnline(false);
      setDataError(err.message || 'Unable to load HASHWATCH data.');
      setEventsError(err.message || 'Unable to load security events.');
      showToast('error', err.message || 'Backend engine is unreachable at 127.0.0.1:8000');
    } finally {
      setLoading(false);
      setEventsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  // Lightweight polling while real-time watchdog monitoring is active
  useEffect(() => {
    if (!monitorStatus?.active || !online) return undefined;
    const timer = setInterval(() => { refreshEvents(); }, 3000);
    return () => clearInterval(timer);
  }, [monitorStatus?.active, online, refreshEvents]);

  const handleStartMonitoring = async () => {
    setBusyAction('monitor');
    try {
      const status = await startMonitoring();
      setMonitorStatus(status);
      await refreshEvents();
      showToast('success', 'Real-time monitoring started.');
    } catch (err) {
      setEventsError(err.message || 'Unable to start monitoring.');
      showToast('error', err.message);
    } finally {
      setBusyAction('');
    }
  };

  const handleStopMonitoring = async () => {
    setBusyAction('monitor');
    try {
      const status = await stopMonitoring();
      setMonitorStatus(status);
      await refreshEvents();
      showToast('success', 'Real-time monitoring stopped.');
    } catch (err) {
      setEventsError(err.message || 'Unable to stop monitoring.');
      showToast('error', err.message);
    } finally {
      setBusyAction('');
    }
  };

  const handleAddPath = async (rawPath) => {
    setBusyAction('select');
    try {
      const res = await selectPaths([rawPath]);
      if (res.rejected?.length > 0 && res.added?.length === 0) {
        showToast('error', res.rejected[0].error);
        return false;
      }
      showToast('success', `Monitoring path added (${res.added.length} new).`);
      await refreshAll();
      return true;
    } catch (err) {
      showToast('error', err.message);
      return false;
    } finally {
      setBusyAction('');
    }
  };

  const handleRemovePath = async (targetPath) => {
    setBusyAction('remove');
    try {
      await removePath(targetPath);
      showToast('success', 'Removed path from monitoring.');
      await refreshAll();
    } catch (err) {
      showToast('error', err.message);
    } finally {
      setBusyAction('');
    }
  };

  const handleCreateBaseline = async (confirmReplace = false) => {
    setBusyAction('baseline');
    try {
      const res = await createBaseline(confirmReplace);
      setConfirmReplaceOpen(false);
      showToast('success', `Trusted baseline created for ${res.file_count} file(s).`);
      await refreshAll();
    } catch (err) {
      if (err.status === 409) {
        setConfirmReplaceOpen(true);
      } else {
        showToast('error', err.message);
      }
    } finally {
      setBusyAction('');
    }
  };

  const handleRunScan = async () => {
    setBusyAction('scan');
    try {
      const summary = await runIntegrityScan();
      showToast(
        summary.overall_status === 'SECURE' ? 'success' : 'error',
        `Scan #${summary.scan_id}: ${summary.overall_status} (${summary.unchanged} unchanged, ${summary.modified} modified, ${summary.deleted} deleted, ${summary.new} new)`
      );
      await refreshAll();
    } catch (err) {
      showToast('error', err.message);
    } finally {
      setBusyAction('');
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-hw-bg text-hw-text flex app-backdrop">
        {/* Desktop Sidebar */}
        <Sidebar
          activePage={activePage}
          onNavigate={setActivePage}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          online={online}
          loading={loading}
        />

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileNavOpen && (
            <div className="fixed inset-0 z-50 md:hidden flex">
              <div
                className="fixed inset-0 bg-black/70"
                onClick={() => setMobileNavOpen(false)}
              />
              <motion.div
                initial={{ x: -260 }}
                animate={{ x: 0 }}
                exit={{ x: -260 }}
                transition={{ duration: 0.2 }}
                className="relative w-64 bg-hw-bg-secondary border-r border-hw-border h-full p-4 flex flex-col"
              >
                <div className="flex items-center justify-between mb-6">
                  <span className="text-sm font-bold tracking-[.14em] text-hw-text">HASHWATCH</span>
                  <button
                    type="button"
                    onClick={() => setMobileNavOpen(false)}
                    className="text-hw-text-muted hover:text-hw-text"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <nav className="space-y-0.5">
                  {NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active = activePage === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setActivePage(item.id);
                          setMobileNavOpen(false);
                        }}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors ${
                          active
                            ? 'bg-hw-accent/15 text-hw-accent'
                            : 'text-hw-text-secondary hover:text-hw-text hover:bg-hw-card/60'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        {item.label}
                      </button>
                    );
                  })}
                </nav>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Main Workspace */}
        <div className="flex-1 min-w-0 flex flex-col">
          <TopBar
            activePage={activePage}
            overallStatus={dashboard?.overall_status}
            monitorActive={Boolean(monitorStatus?.active)}
            online={online}
            loading={loading}
            busyAction={busyAction}
            baselineExists={Boolean(dashboard?.baseline_exists)}
            onRunScan={handleRunScan}
            onCreateBaseline={() => handleCreateBaseline(false)}
            onRefresh={refreshAll}
            onOpenMobileNav={() => setMobileNavOpen(true)}
          />

          {/* Toast */}
          <AnimatePresence>
            {toast && (
              <div className="max-w-[1400px] w-full mx-auto px-4 sm:px-6 pt-4">
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className={`flex items-center justify-between gap-3 px-4 py-3 rounded-lg border text-xs sm:text-sm ${
                    toast.type === 'success'
                      ? 'bg-hw-success/10 border-hw-success/30 text-hw-success'
                      : 'bg-hw-danger/10 border-hw-danger/30 text-hw-danger'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {toast.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{toast.message}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setToast(null)}
                    className="opacity-70 hover:opacity-100"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </motion.div>
              </div>
            )}
          </AnimatePresence>

          <main className="flex-1 max-w-[1560px] w-full mx-auto px-4 sm:px-7 lg:px-9 py-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={activePage}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
              >
                {activePage === 'dashboard' && (
                  <DashboardPage
                    dashboard={dashboard}
                    filesData={filesData}
                    scanHistory={scanHistory}
                    securityEvents={securityEvents}
                    busyAction={busyAction}
                    online={online}
                    onRunScan={handleRunScan}
                    onCreateBaseline={() => handleCreateBaseline(false)}
                    onNavigate={setActivePage}
                    onInspectFile={setInspectedFile}
                  />
                )}
                {activePage === 'files' && (
                  <FileMonitoringPage
                    filesData={filesData}
                    busyAction={busyAction}
                    onAddPath={handleAddPath}
                    onRemovePath={handleRemovePath}
                    onInspectFile={setInspectedFile}
                  />
                )}
                {activePage === 'scans' && (
                  <IntegrityScansPage
                    dashboard={dashboard}
                    scanHistory={scanHistory}
                    busyAction={busyAction}
                    online={online}
                    loading={loading}
                    error={dataError}
                    onRefresh={refreshAll}
                    onRunScan={handleRunScan}
                    onInspectFile={setInspectedFile}
                  />
                )}
                {activePage === 'baselines' && (
                  <BaselinesPage
                    baselineInfo={baselineInfo}
                    busyAction={busyAction}
                    online={online}
                    onCreateBaseline={() => handleCreateBaseline(false)}
                  />
                )}
                {activePage === 'events' && (
                  <SecurityEventsPage
                    monitorStatus={monitorStatus}
                    securityEvents={securityEvents}
                    loading={eventsLoading}
                    error={eventsError}
                    onRefresh={() => refreshEvents(true)}
                    busyAction={busyAction}
                    online={online}
                    hasTargets={(filesData.targets || []).length > 0}
                    onStartMonitoring={handleStartMonitoring}
                    onStopMonitoring={handleStopMonitoring}
                  />
                )}
                {activePage === 'reports' && (
                  <ReportsPage dashboard={dashboard} baselineInfo={baselineInfo} />
                )}
                {activePage === 'settings' && <SettingsPage online={online} />}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        <ConfirmModal
          open={confirmReplaceOpen}
          title="Replace Existing Trusted Baseline?"
          message="A trusted baseline already exists. Replacing it will overwrite the previous reference hashes and accept the current state of your monitored files as trusted. Are you sure you want to continue?"
          confirmLabel="Replace Baseline"
          loading={busyAction === 'baseline'}
          onConfirm={() => handleCreateBaseline(true)}
          onCancel={() => setConfirmReplaceOpen(false)}
        />

        <FileInspectModal file={inspectedFile} onClose={() => setInspectedFile(null)} />
      </div>
    </MotionConfig>
  );
}

export default App;
