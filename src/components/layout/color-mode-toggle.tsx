'use client';

import { Monitor, Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useColorMode, type ColorMode } from '@/lib/color-mode';

const OPTIONS: { value: ColorMode; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'Same as device', icon: Monitor },
];

/** Light, dark, or follow the device. */
export default function ColorModeToggle() {
  const { mode, setMode, dark } = useColorMode();
  const Icon = mode === 'system' ? Monitor : dark ? Moon : Sun;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Colour mode" className="text-(--d-muted) hover:text-(--d-ink)" />}>
        <Icon className="h-4 w-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {OPTIONS.map(({ value, label, icon: I }) => (
          <DropdownMenuItem key={value} onClick={() => setMode(value)} className={mode === value ? 'font-semibold' : undefined}>
            <I className="mr-2 h-4 w-4" /> {label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
