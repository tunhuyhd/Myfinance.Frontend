'use client';

import { useSyncExternalStore } from 'react';
import { useTheme } from 'next-themes';
import { Monitor, Moon, Sun } from 'lucide-react';
import { Select } from './Select';

const subscribe = () => () => {};
export function ThemeSwitcher() {
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const { theme, setTheme } = useTheme();
  const selected = mounted ? theme ?? 'system' : 'system';
  const Icon = selected === 'dark' ? Moon : selected === 'light' ? Sun : Monitor;
  return <Select aria-label="Chế độ giao diện" value={selected} onValueChange={setTheme}
    className="theme-switcher" triggerIcon={<Icon className="h-5 w-5" aria-hidden="true" />}>
    <option value="light">Sáng</option><option value="dark">Tối</option><option value="system">Theo hệ thống</option>
  </Select>;
}
