import { ChevronDown } from 'lucide-react';
import { profile } from '@/data/profile';
import { Section } from './section';

/** One entry open at a time, using the native disclosure element: no script is needed. */
export function WorkSection() {
  return (
    <Section id="work" title="Work Experience">
      <div className="grid gap-6">
        {profile.work.map((job, index) => (
          <details key={job.company} name="work" className="group">
            <summary
              className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-md [&::-webkit-details-marker]:hidden"
              data-testid={`work-toggle-${index}`}
            >
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="flex items-center gap-2 font-semibold">
                  {job.company}
                  <ChevronDown
                    aria-hidden="true"
                    className="size-4 text-muted-foreground transition-transform group-open:rotate-180"
                  />
                </span>
                <span className="text-sm text-muted-foreground">{job.title}</span>
              </span>
              <span className="flex-none text-right text-xs tabular-nums text-muted-foreground">
                {job.period}
              </span>
            </summary>
            <p className="pt-2 text-sm text-muted-foreground">{job.description}</p>
          </details>
        ))}
      </div>
    </Section>
  );
}
