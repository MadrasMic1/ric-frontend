import { api } from '../../services/api';
import { useModuleData } from '../../hooks/use-module-data';
import { deviceRows } from '../../services/adapters';

import React from 'react';
import { DeviceItem, DeviceListScreen } from '../devices';


const loadDevices = () => api.deviceList('workstation');

export default function WorkstationsPage() {
  const { data: rows } = useModuleData(loadDevices, []);
  const items: DeviceItem[] = deviceRows(rows, 'laptop');

  return <DeviceListScreen pageTitle="Workstations" items={items} />;
}
