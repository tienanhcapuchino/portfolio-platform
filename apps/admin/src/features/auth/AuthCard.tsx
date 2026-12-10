import type { ReactNode } from 'react';
import { LanguageSwitch } from '@/features/shell/LanguageSwitch';

/** The frame of the screens before a session exists: a centred card with the language switch (L2, E1). */
export function AuthCard({
  title,
  testId,
  wide = false,
  children,
}: {
  title: string;
  testId: string;
  /** The setup shows a QR code and ten codes, so its card is wider. */
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <main
      className={`mx-auto flex min-h-screen flex-col justify-center gap-6 p-6 ${wide ? 'max-w-lg' : 'max-w-sm'}`}
    >
      <div className="self-end">
        <LanguageSwitch />
      </div>
      <section
        className="flex flex-col gap-4 rounded-lg border border-border bg-card p-6 text-card-foreground"
        data-testid={testId}
      >
        <h1 className="text-xl font-semibold">{title}</h1>
        {children}
      </section>
    </main>
  );
}
