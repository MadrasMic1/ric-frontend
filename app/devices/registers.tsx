import { api } from '../../services/api';
import { useModuleData } from '../../hooks/use-module-data';
import { deviceRows } from '../../services/adapters';

// app/devices/registers.tsx
import React from 'react';
import { DeviceItem, DeviceListScreen } from '../devices';

const loadDevices = () => api.deviceList('register');

export default function RegistersPage() {
  const { data: rows } = useModuleData(loadDevices, []);
  const items: DeviceItem[] = deviceRows(rows, 'note-edit');

  return <DeviceListScreen pageTitle="Registers" items={items} />;
}
