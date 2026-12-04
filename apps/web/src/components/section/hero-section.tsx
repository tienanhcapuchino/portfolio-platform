import { profile } from '@/data/profile';

export function HeroSection() {
  return (
    <section id="hero" className="rise flex flex-col justify-between gap-6 md:flex-row">
      <div className="order-2 flex min-w-0 flex-col gap-2 md:order-1">
        <h1 className="text-3xl font-semibold tracking-tighter sm:text-4xl lg:text-5xl">
          Hi, I&apos;m {profile.name}
        </h1>
        <p className="max-w-xl text-muted-foreground md:text-lg">{profile.headline}</p>
      </div>
      <div
        aria-hidden="true"
        className="order-1 flex size-24 flex-none items-center justify-center rounded-full border border-border bg-muted text-2xl font-semibold shadow-md md:order-2 md:size-32"
      >
        {profile.initials}
      </div>
    </section>
  );
}
