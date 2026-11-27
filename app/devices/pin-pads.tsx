import { api } from '../../services/api';
import { useModuleData } from '../../hooks/use-module-data';
import { deviceRows } from '../../services/adapters';

import React from 'react';
import { DeviceItem, DeviceListScreen } from '../devices';

const loadDevices = () => api.deviceList('pin_pad');

export default function PinPadsPage() {
  const { data: rows } = useModuleData(loadDevices, []);
  const items: DeviceItem[] = deviceRows(rows, 'dialpad');

  return <DeviceListScreen pageTitle="Pin Pads" items={items} />;
}
