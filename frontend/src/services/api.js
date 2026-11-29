import { API_BASE_URL } from '../constants/theme';

async function requestJson(endpoint, options = {}) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const error = new Error(data?.detail || `Request failed with status ${response.status}`);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export function checkBackendHealth() {
  return requestJson('/health');
}

export function getDashboard() {
  return requestJson('/dashboard');
}

export function getMonitoredFiles() {
  return requestJson('/files');
}

export function selectPaths(paths) {
  return requestJson('/files/select', {
    method: 'POST',
    body: JSON.stringify({ paths }),
  });
}

export function removePath(path) {
  return requestJson('/files/remove', {
    method: 'POST',
    body: JSON.stringify({ path }),
  });
}

export function getBaseline() {
  return requestJson('/baseline');
}

export function createBaseline(confirmReplace = false) {
  return requestJson('/baseline/create', {
    method: 'POST',
    body: JSON.stringify({ confirm_replace: confirmReplace }),
  });
}

export function runIntegrityScan() {
  return requestJson('/scan', {
    method: 'POST',
  });
}

export function getScanHistory() {
  return requestJson('/scan/history');
}

export function startMonitoring() {
  return requestJson('/monitor/start', {
    method: 'POST',
  });
}

export function stopMonitoring() {
  return requestJson('/monitor/stop', {
    method: 'POST',
  });
}

export function getMonitoringStatus() {
  return requestJson('/monitor/status');
}

export function getSecurityEvents(eventType = 'ALL', severity = 'ALL') {
  const params = new URLSearchParams();
  if (eventType && eventType !== 'ALL') params.set('event_type', eventType);
  if (severity && severity !== 'ALL') params.set('severity', severity);
  const qs = params.toString();
  return requestJson(`/events${qs ? `?${qs}` : ''}`);
}

// --- Reports ----------------------------------------------------------------

/** Trigger PDF generation for the latest scan (or a specific scan_id). */
export function generateReport(scanId = null) {
  const qs = scanId ? `?scan_id=${encodeURIComponent(scanId)}` : '';
  return requestJson(`/reports/generate${qs}`, { method: 'POST' });
}

/** List all previously generated PDF reports. */
export function listReports() {
  return requestJson('/reports');
}

/**
 * Returns the full download URL for a given PDF filename.
 * The browser can be redirected to this URL to trigger a file download.
 */
export function getReportDownloadUrl(filename) {
  return `${API_BASE_URL}/reports/${encodeURIComponent(filename)}`;
}
