import { Share, Alert, Platform } from 'react-native';

export function convertToCSV(records: any[]): string {
  const headers = ['Employee ID', 'Name', 'Timestamp', 'Zone', 'Liveness Score', 'Shift ID', 'Status'];
  const rows = records.map(r => [
    r.empId,
    r.empName,
    r.timestamp,
    r.locationZone,
    `${(r.livenessScore * 100).toFixed(0)}%`,
    r.shiftId || 'DEFAULT',
    r.synced === 1 ? 'Synced' : 'Pending',
  ]);

  const csvContent = [
    headers.join(','),
    ...rows.map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(',')),
  ].join('\n');

  return csvContent;
}

export function convertToHTML(records: any[], title: string): string {
  const dateStr = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const tableRows = records.map(r => `
    <tr>
      <td>${r.empId}</td>
      <td>${r.empName}</td>
      <td>${new Date(r.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</td>
      <td>${r.locationZone}</td>
      <td>${(r.livenessScore * 100).toFixed(0)}%</td>
      <td>${r.synced === 1 ? 'SYNCED' : 'PENDING'}</td>
    </tr>
  `).join('');

  return `
    <html>
      <head>
        <style>
          body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; margin: 20px; color: #1a202c; }
          .header { border-bottom: 2px solid #0f2537; padding-bottom: 10px; margin-bottom: 20px; text-align: center; }
          .logo-text { font-size: 20px; font-weight: bold; letter-spacing: 2px; color: #0f2537; }
          .title { font-size: 16px; font-weight: 600; color: #e65f00; margin-top: 4px; text-transform: uppercase; }
          .meta { font-size: 11px; color: #718096; margin-top: 6px; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th { background-color: #0f2537; color: white; font-size: 12px; text-align: left; padding: 10px; }
          td { border-bottom: 1px solid #e2e8f0; font-size: 12px; padding: 10px; }
          tr:nth-child(even) { background-color: #f7fafc; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="logo-text">GOVERNMENT OF INDIA</div>
          <div class="title">${title}</div>
          <div class="meta">Generated Offline on: ${dateStr} | DRISHTI Secure Registry</div>
        </div>
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Time</th>
              <th>Zone</th>
              <th>Liveness</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows}
          </tbody>
        </table>
      </body>
    </html>
  `;
}

export async function shareReportFile(content: string, filename: string, mimeType: string) {
  try {
    await Share.share({
      title: filename,
      message: content, // Sharing string directly avoids native file systems permissions
    });
  } catch (error) {
    Alert.alert('Export Failed', 'Unable to share report.');
  }
}
