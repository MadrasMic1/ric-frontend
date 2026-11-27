import { api } from '../../services/api';
import { useModuleData } from '../../hooks/use-module-data';
import { deviceRows } from '../../services/adapters';

import React from 'react';
import { DeviceItem, DeviceListScreen } from '../devices';

const loadDevices = () => api.deviceList('printer');

export default function PrintersPage() {
  const { data: rows } = useModuleData(loadDevices, []);
  const items: DeviceItem[] = deviceRows(rows, 'printer');

  return <DeviceListScreen pageTitle="Printers" items={items} />;
}
