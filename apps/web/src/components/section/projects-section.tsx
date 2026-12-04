import { Badge } from '@/components/ui/badge';
import { profile } from '@/data/profile';
import { Section } from './section';

export function ProjectsSection() {
  return (
    <Section id="projects" title="Projects">
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {profile.projects.map((project) => (
          <li
            key={project.title}
            className="flex min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-6 text-card-foreground"
          >
            <div className="flex flex-col gap-1">
              <h3 className="font-semibold">{project.title}</h3>
              <p className="text-xs text-muted-foreground">{project.period}</p>
            </div>
            <p className="flex-1 text-sm text-muted-foreground">{project.description}</p>
            <div className="flex flex-wrap gap-1">
              {project.tags.map((tag) => (
                <Badge key={tag}>{tag}</Badge>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}
