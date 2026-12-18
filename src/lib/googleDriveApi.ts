import { DriveFileMeta, LedgerData } from '../types/ledger';

export const LEDGER_FILE_NAME = 'byabshar_hisab_ledger.json';

export class DriveAuthError extends Error {
  constructor(message = 'গুগল ড্রাইভ সেশন শেষ হয়ে গেছে। অনুগ্রহ করে আবার সাইন-ইন করুন।') {
    super(message);
    this.name = 'DriveAuthError';
  }
}

async function handleResponse(res: Response) {
  if (res.status === 401 || res.status === 403) {
    throw new DriveAuthError();
  }
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`গুগল ড্রাইভ ত্রুটি (${res.status}): ${text || res.statusText}`);
  }
  return res;
}

export async function listAppDriveFiles(accessToken: string): Promise<DriveFileMeta[]> {
  const q = encodeURIComponent("trashed = false and (name = 'byabshar_hisab_ledger.json' or name contains 'hisab_report_')");
  const url = `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,modifiedTime,webViewLink)&orderBy=modifiedTime desc`;
  const res = await handleResponse(
    await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
  );
  const data = await res.json();
  return data.files || [];
}

export async function findLedgerFile(accessToken: string): Promise<DriveFileMeta | null> {
  const q = encodeURIComponent(`name = '${LEDGER_FILE_NAME}' and trashed = false`);
  const url = `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,modifiedTime,webViewLink)&orderBy=modifiedTime desc`;
  const res = await handleResponse(
    await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
  );
  const data = await res.json();
  const files: DriveFileMeta[] = data.files || [];
  return files.length > 0 ? files[0] : null;
}

export async function loadLedgerFromDrive(
  accessToken: string,
  fileId: string
): Promise<LedgerData> {
  const url = `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`;
  const res = await handleResponse(
    await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
  );
  const parsed = await res.json();
  return {
    shopName: typeof parsed.shopName === 'string' ? parsed.shopName : 'আমার ব্যবসা',
    products: Array.isArray(parsed.products) ? parsed.products : [],
    transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
    duePayments: Array.isArray(parsed.duePayments) ? parsed.duePayments : [],
    lastSyncedAt: typeof parsed.lastSyncedAt === 'string' ? parsed.lastSyncedAt : null,
  };
}

export async function createLedgerInDrive(
  accessToken: string,
  ledger: LedgerData
): Promise<DriveFileMeta> {
  const metadata = {
    name: LEDGER_FILE_NAME,
    mimeType: 'application/json',
  };
  const bodyContent = JSON.stringify({
    ...ledger,
    lastSyncedAt: new Date().toISOString(),
  });

  const boundary = '-------314159265358979323846';
  const multipartRequestBody =
    `\r\n--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n` +
    JSON.stringify(metadata) +
    `\r\n--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n` +
    bodyContent +
    `\r\n--${boundary}--`;

  const res = await handleResponse(
    await fetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,modifiedTime,webViewLink',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': `multipart/related; boundary="${boundary}"`,
        },
        body: multipartRequestBody,
      }
    )
  );
  return await res.json();
}

export async function updateLedgerInDrive(
  accessToken: string,
  fileId: string,
  ledger: LedgerData
): Promise<DriveFileMeta> {
  const bodyContent = JSON.stringify({
    ...ledger,
    lastSyncedAt: new Date().toISOString(),
  });

  const res = await handleResponse(
    await fetch(
      `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media&fields=id,name,modifiedTime,webViewLink`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json; charset=UTF-8',
        },
        body: bodyContent,
      }
    )
  );
  return await res.json();
}

export async function exportCsvSheetToDrive(
  accessToken: string,
  csvContent: string,
  fileName: string
): Promise<DriveFileMeta> {
  const metadata = {
    name: fileName,
    mimeType: 'application/vnd.google-apps.spreadsheet',
  };

  const boundary = '-------314159265358979323846';
  const multipartRequestBody =
    `\r\n--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n` +
    JSON.stringify(metadata) +
    `\r\n--${boundary}\r\nContent-Type: text/csv; charset=UTF-8\r\n\r\n` +
    csvContent +
    `\r\n--${boundary}--`;

  const res = await handleResponse(
    await fetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,modifiedTime,webViewLink',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': `multipart/related; boundary="${boundary}"`,
        },
        body: multipartRequestBody,
      }
    )
  );
  return await res.json();
}

export async function deleteDriveFile(accessToken: string, fileId: string): Promise<void> {
  await handleResponse(
    await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken}` },
    })
  );
}
