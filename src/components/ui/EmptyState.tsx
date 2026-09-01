import { ReactNode } from 'react';

interface Props {
  icon?: ReactNode;
  title?: string;
  message?: string;
  children?: ReactNode;
}

export default function EmptyState({
  icon = '📭',
  title = 'No data available',
  message = 'There is nothing to display here yet.',
  children,
}: Props) {
  return (
    <div className="flex w-full flex-col items-center justify-center gap-3 py-16 text-center">
      <div className="text-5xl">{icon}</div>
      <h3 className="text-lg font-semibold text-slate-200">{title}</h3>
      <p className="max-w-sm text-sm text-slate-400">{message}</p>
      {children}
    </div>
  );
}

