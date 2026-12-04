import { profile } from '@/data/profile';
import { Section } from './section';

export function AboutSection() {
  return (
    <Section id="about" title="About">
      <p className="text-pretty leading-relaxed text-muted-foreground">{profile.summary}</p>
    </Section>
  );
}
