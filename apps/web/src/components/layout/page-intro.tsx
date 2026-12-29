import type { ReactNode } from 'react';

/** Title block at the top of every inner customer page. */
export function PageIntro({
  title,
  children,
  before,
}: {
  title: string;
  children?: ReactNode;
  before?: ReactNode;
}) {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-8 pt-10 sm:px-6 sm:pb-10 sm:pt-14">
      {before}
      <h1 className="max-w-3xl text-3xl font-bold leading-[1.15] tracking-tight text-zinc-950 sm:text-[2.75rem]">
        {title}
      </h1>
      {children ? (
        <div className="mt-3 max-w-2xl text-base leading-relaxed text-zinc-600">{children}</div>
      ) : null}
    </section>
  );
}
