import type { ReactNode } from 'react';

export interface AppIconProps {
  label?: string;
  className?: string;
  children?: ReactNode;
}

export function AppIcon({ label, className, children }: AppIconProps) {
  return (
    <div className={className ? `tb-app-icon ${className}` : 'tb-app-icon'} data-tauri-drag-region="">
      {children ?? <span>{label}</span>}
    </div>
  );
}
