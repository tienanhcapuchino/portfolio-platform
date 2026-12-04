import { profile } from '@/data/profile';
import { Section } from './section';

export function EducationSection() {
  return (
    <Section id="education" title="Education">
      <ul className="flex flex-col gap-6">
        {profile.education.map((entry) => (
          <li key={entry.school} className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="font-semibold">{entry.school}</span>
              <span className="text-sm text-muted-foreground">{entry.degree}</span>
            </div>
            <span className="flex-none text-right text-xs tabular-nums text-muted-foreground">
              {entry.period}
            </span>
          </li>
        ))}
      </ul>
    </Section>
  );
}
