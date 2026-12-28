import type { ReactNode } from 'react';

export interface MovableRegionProps {
  ariaLabel?: string;
  className?: string;
  children?: ReactNode;
}

export function MovableRegion({ ariaLabel = 'Move window', className, children }: MovableRegionProps) {
  return (
    <div
      className={className ? `tb-movable ${className}` : 'tb-movable'}
      data-tauri-drag-region=""
      aria-label={ariaLabel}
    >
      {children}
    </div>
  );
}
