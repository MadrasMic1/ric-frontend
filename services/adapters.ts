import type { DeviceItem, IncidentItem, NetworkResponse, NotificationItem } from './types';
export function deviceRows(rows: DeviceItem[], icon: string) {
  return rows.map(d => ({ id: d.id, title: d.name, subtitle: d.location || '', icon, status: d.status,
    incident: d.incidents.length ? 'INC' : undefined, incidentId: d.incidents[0]?.id }));
}
export function incidentRow(row: IncidentItem) {
  return { ...row, subtitle: row.subtitle || '', service: row.service || undefined, summary: row.summary || undefined,
    reportedAt: new Date(row.reportedAt), resolutionETA: row.resolutionETA || '', resolutionGroup: row.resolutionGroup || '',
    severity: row.severity as 'high' | 'medium' | 'low', status: row.status as 'open' | 'pending' | 'resolved' };
}
export function networkRows(row: NetworkResponse) {
  return { wired: row.wiredTiles.map(t => ({ ...t, sub: t.sub || '', icon: t.elementType === 'router' ? 'router' : '🔀' })),
    connections: row.wiredConnections, accessPoints: row.accessPoints.map(ap => ({ ...ap, location: ap.location || '', port: ap.port || '' })),
    links: row.wanLinks };
}
export function notificationGroup(row: NotificationItem): 'Appointment' | 'Incidents' | 'Maintenance' {
  // Keep the original three accordion headings. Other announcement categories
  // belong to the existing general announcements section, not new UI sections.
  const category = row.category.toLowerCase();
  return category === 'appointment' ? 'Appointment' : category === 'incidents' ? 'Incidents' : 'Maintenance';
}
// The untouched DIY flow links to highlight=pos-02. API inventory uses UUIDs.
// Match that existing display-name alias without replacing the server's ID.
export function matchesDeviceHighlight(id: string, name: string, highlight: string | null) {
  if (!highlight) return false;
  if (highlight === id) return true;
  const alias = /^pos-(\d+)$/i.exec(highlight);
  const label = /^POS\s+Terminal\s+(\d+)$/i.exec(name.trim());
  return !!alias && !!label && Number(alias[1]) === Number(label[1]);
}
