import { api } from './api.js';
import { pendingAll, pendingDelete } from './idb.js';

/**
 * Sends saved reports to the server one by one.
 * A report is removed from the device ONLY after the server confirms it (HTTP 201).
 * Network failures stop the run and keep everything for next time.
 * Duplicates (409) and rejected reports (other 4xx) are removed and counted as failed.
 */
export async function flushPending(token) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return { sent: 0, failed: 0 };

  const items = await pendingAll();
  let sent = 0;
  let failed = 0;

  for (const item of items) {
    try {
      await api('/reports', {
        method: 'POST',
        token,
        body: {
          locationId: item.locationId,
          queueLevel: item.queueLevel,
          estimatedWaitMinutes: item.estimatedWaitMinutes
        }
      });
      await pendingDelete(item.id);
      sent++;
    } catch (err) {
      if (err.status === 0) break;      // still offline: keep the rest for later
      await pendingDelete(item.id);     // server rejected it: do not retry forever
      failed++;
    }
  }
  return { sent, failed };
}
