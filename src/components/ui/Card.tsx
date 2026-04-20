import type { CSSProperties, ReactNode } from 'react';
import clsx from 'clsx';

interface CardProps {
  title?: string;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}

export default function Card({ title, children, className, style }: CardProps) {
  return (
    <div className={clsx('card', className)} style={style}>
      {title && <div className="card-title">{title}</div>}
      {children}
    </div>
  );
}
