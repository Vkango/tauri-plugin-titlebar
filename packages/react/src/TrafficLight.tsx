import type { ReactNode } from 'react';
import { useTitleBar } from './context';

export interface TrafficLightProps {
  className?: string;
  children?: ReactNode;
}

export function TrafficLight({ className, children }: TrafficLightProps) {
  const ctx = useTitleBar();

  return (
    <div
      className={className ? `tb-traffic-light ${className}` : 'tb-traffic-light'}
      data-tauri-drag-region=""
      aria-hidden="true"
    >
      {ctx.isPreviewing ? (
        <>
          <span className="tb-traffic-dot" />
          <span className="tb-traffic-dot" />
          <span className="tb-traffic-dot" />
        </>
      ) : (
        children
      )}
    </div>
  );
}
