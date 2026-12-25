'use client';

import { useEffect, useRef, type MouseEvent, type ReactNode } from 'react';

export interface TocItem {
  readonly id: string;
  readonly label: string;
}

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Takes the reader to the heading of a part and puts the focus on it (prototype `initToc`). */
function go(id: string) {
  const heading = document.querySelector<HTMLElement>(`#sec-${id} h2`);
  if (!heading) {
    return false;
  }
  heading.tabIndex = -1;
  heading.scrollIntoView({ behavior: reduced() ? 'instant' : 'smooth', block: 'start' });
  heading.focus({ preventScroll: true });
  return true;
}

/** `runSim` of the prototype: start the simulation of the page (play all, or walk the loan one step every 1.5 s). */
function runSimulation(timer: { current: ReturnType<typeof setInterval> | undefined }) {
  clearInterval(timer.current);
  const play = document.querySelector<HTMLButtonElement>('#flow-play');
  const next = document.querySelector<HTMLButtonElement>('#loan-next');
  if (play) {
    if (play.textContent === 'Play it all' || play.textContent === 'Chạy hết') {
      play.click();
    }
    return;
  }
  if (!next) {
    return;
  }
  const steps = [...document.querySelectorAll('#loan-steps li')];
  const at = () => steps.findIndex((item) => item.classList.contains('on'));
  if (at() === steps.length - 1) {
    next.click();
  }
  next.addEventListener('pointerdown', () => clearInterval(timer.current), { once: true });
  timer.current = setInterval(() => {
    if (!next.isConnected || at() === steps.length - 1) {
      clearInterval(timer.current);
      return;
    }
    next.click();
  }, 1500);
}

/** The contents of a case study: a link per part, the one being read marked `on`. */
export function ProjectToc({
  items,
  label,
}: {
  readonly items: readonly TocItem[];
  readonly label: string;
}) {
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const links = [...(nav.current?.querySelectorAll<HTMLAnchorElement>('a') ?? [])];
    const observer = new IntersectionObserver(
      (records) => {
        for (const record of records) {
          if (record.isIntersecting) {
            links.forEach((link) => {
              const current = link.dataset.sec === record.target.id.replace('sec-', '');
              link.classList.toggle('on', current);
              // The same mark for a screen reader.
              if (current) {
                link.setAttribute('aria-current', 'location');
              } else {
                link.removeAttribute('aria-current');
              }
            });
          }
        }
      },
      { rootMargin: '-30% 0px -60% 0px' },
    );
    document.querySelectorAll('.doc section').forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);
  return (
    <nav className="toc" aria-label={label} ref={nav} data-parity="toc" data-testid="project-toc">
      {items.map((item) => (
        <a
          key={item.id}
          href={`#sec-${item.id}`}
          data-sec={item.id}
          onClick={(event: MouseEvent) => {
            if (go(item.id)) {
              event.preventDefault();
            }
          }}
        >
          {item.label}
        </a>
      ))}
    </nav>
  );
}

/** "Run the simulation" of the banner: goes to the part, then starts the simulation. */
export function RunSimulation({
  id,
  children,
}: {
  readonly id: string;
  readonly children: ReactNode;
}) {
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const start = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(
    () => () => {
      clearTimeout(start.current);
      clearInterval(timer.current);
    },
    [],
  );
  return (
    <a
      className="btn primary"
      href={`#sec-${id}`}
      data-sim=""
      onClick={(event) => {
        if (!go(id)) {
          return;
        }
        event.preventDefault();
        clearTimeout(start.current);
        start.current = setTimeout(() => runSimulation(timer), reduced() ? 0 : 700);
      }}
    >
      {children}
    </a>
  );
}
