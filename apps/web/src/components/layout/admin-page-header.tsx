import type { ReactNode } from 'react';

export function AdminPageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950">{title}</h1>
        <p className="mt-1 max-w-2xl text-sm text-zinc-600">{subtitle}</p>
      </div>
      {action}
    </div>
  );
}
