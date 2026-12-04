import Link from 'next/link';

export default function NotFound() {
  return (
    <main
      className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center"
      data-testid="not-found"
    >
      <p className="font-mono text-6xl font-semibold">404</p>
      <h1 className="text-3xl font-semibold tracking-tight">Page Not Found</h1>
      <p className="text-balance text-muted-foreground">
        The page you&apos;re looking for doesn&apos;t exist or may have been moved.
      </p>
      <Link
        href="/"
        className="rounded-md border border-input px-4 py-2 text-sm font-medium hover:bg-muted"
        data-testid="not-found-home"
      >
        Go to Home
      </Link>
    </main>
  );
}
