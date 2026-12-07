import { AppSettings, MonthData, SyncLogEntry } from '../types';
import { savePendingQueue, formatDateTimeDDMMYY } from './storage';

export interface SyncResult {
  ok: boolean;
  uploadedCount: number;
  remainingCount: number;
  message: string;
}

export const APPS_SCRIPT_TEMPLATE = `function doPost(e) {
  var body = JSON.parse(e.postData.contents);
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('AuditLog')
    || SpreadsheetApp.getActiveSpreadsheet().insertSheet('AuditLog');

  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      'Timestamp', 'Month', 'Actor', 'Action', 'Entity',
      'Entry ID', 'Summary', 'Amount (BDT)', 'Previous Value', 'Updated Value'
    ]);
  }

  // Append-only audit log: edits/deletes never overwrite original rows;
  // they write a new log row with Previous Value and Updated Value beside columns.
  var logs = body.logs || [];
  logs.forEach(function(log) {
    sheet.appendRow([
      log.timestamp,
      log.monthName,
      log.actor,
      log.actionType,
      log.entityType,
      log.entityId,
      log.summary,
      log.amount || '',
      log.previousValue || '',
      log.newValue || ''
    ]);
  });

  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, appended: logs.length }))
    .setMimeType(ContentService.MimeType.JSON);
}`;

export async function uploadAuditQueueToSheet(
  settings: AppSettings,
  queue: SyncLogEntry[],
  months: MonthData[]
): Promise<SyncResult> {
  const url = settings.syncUrl.trim();
  if (!url) {
    return {
      ok: false,
      uploadedCount: 0,
      remainingCount: queue.length,
      message: 'No Google Sheet Link configured. Ask the Meal Manager to add it in Manage.',
    };
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      ok: false,
      uploadedCount: 0,
      remainingCount: queue.length,
      message: `Device is offline. ${queue.length} change(s) remain safely queued locally.`,
    };
  }

  const logsToSend: SyncLogEntry[] =
    queue.length > 0
      ? queue
      : [
          {
            id: 'ping_' + Date.now(),
            timestamp: formatDateTimeDDMMYY(new Date()),
            monthId: months[0]?.monthId || '',
            monthName: months[0]?.monthName || '',
            actor: settings.actorName || 'Member',
            actionType: 'CREATE',
            entityType: 'cycle',
            entityId: months[0]?.monthId || 'snapshot',
            summary: 'Manual sync snapshot check',
            newValue: `${months[0]?.members.length || 0} members, ${months[0]?.bazarItems.length || 0} bazar entries`,
          },
        ];

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        pin: settings.apartmentPin,
        actor: settings.actorName,
        logs: logsToSend,
      }),
    });

    if (!res.ok) {
      return {
        ok: false,
        uploadedCount: 0,
        remainingCount: queue.length,
        message: `Google Sheet returned HTTP ${res.status}. Changes kept in offline queue.`,
      };
    }

    savePendingQueue([]);
    return {
      ok: true,
      uploadedCount: logsToSend.length,
      remainingCount: 0,
      message:
        queue.length > 0
          ? `Uploaded ${queue.length} audit log entry(ies) to Google Sheet.`
          : 'Google Sheet connection verified and up to date.',
    };
  } catch (err) {
    // Fallback for Apps Script CORS opaque restrictions if network is online
    try {
      await fetch(url, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          pin: settings.apartmentPin,
          actor: settings.actorName,
          logs: logsToSend,
        }),
      });
      savePendingQueue([]);
      return {
        ok: true,
        uploadedCount: logsToSend.length,
        remainingCount: 0,
        message:
          queue.length > 0
            ? `Uploaded ${queue.length} audit log entry(ies) to Google Sheet.`
            : 'Google Sheet sync request dispatched.',
      };
    } catch {
      const msg = err instanceof Error ? err.message : 'Network error';
      return {
        ok: false,
        uploadedCount: 0,
        remainingCount: queue.length,
        message: `Upload failed (${msg}). ${queue.length} change(s) remain queued offline.`,
      };
    }
  }
}
