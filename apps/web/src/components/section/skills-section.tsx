import { profile } from '@/data/profile';
import { Section } from './section';

export function SkillsSection() {
  return (
    <Section id="skills" title="Skills">
      <ul className="flex flex-wrap gap-2">
        {profile.skills.map((skill) => (
          <li
            key={skill}
            className="flex h-8 items-center rounded-lg border border-border px-4 text-sm font-medium"
          >
            {skill}
          </li>
        ))}
      </ul>
    </Section>
  );
}
