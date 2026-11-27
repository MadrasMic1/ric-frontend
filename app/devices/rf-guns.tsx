import { api } from '../../services/api';
import { useModuleData } from '../../hooks/use-module-data';
import { deviceRows } from '../../services/adapters';

import React from 'react';
import { DeviceItem, DeviceListScreen } from '../devices';

const loadDevices = () => api.deviceList('rf_gun');

export default function RfGunsPage() {
  const { data: rows } = useModuleData(loadDevices, []);
  const items: DeviceItem[] = deviceRows(rows, 'remote');

  return <DeviceListScreen pageTitle="RF Guns" items={items} />;
}
