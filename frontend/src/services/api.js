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
