import { Briefcase, FolderOpen, GraduationCap, House, Mail, Wrench } from 'lucide-react';

const items = [
  { id: 'hero', label: 'Home', icon: House },
  { id: 'work', label: 'Work experience', icon: Briefcase },
  { id: 'education', label: 'Education', icon: GraduationCap },
  { id: 'skills', label: 'Skills', icon: Wrench },
  { id: 'projects', label: 'Projects', icon: FolderOpen },
  { id: 'contact', label: 'Contact', icon: Mail },
] as const;

export function Navbar() {
  return (
    <nav aria-label="Sections" className="pointer-events-none fixed inset-x-0 bottom-4 z-30 px-2">
      <ul className="pointer-events-auto mx-auto flex w-fit max-w-full gap-1 rounded-full border border-border bg-card p-1.5 shadow-md sm:gap-2">
        {items.map(({ id, label, icon: Icon }) => (
          <li key={id}>
            <a
              href={`/#${id}`}
              aria-label={label}
              title={label}
              data-testid={`nav-${id}`}
              className="flex size-10 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Icon aria-hidden="true" className="size-5" />
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
