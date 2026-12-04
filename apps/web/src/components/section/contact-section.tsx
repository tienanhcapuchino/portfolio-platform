import { profile } from '@/data/profile';
import { Section } from './section';

export function ContactSection() {
  return (
    <Section id="contact" title="Get in Touch">
      <p className="text-muted-foreground">
        Write to{' '}
        <a
          href={`mailto:${profile.email}`}
          className="rounded-sm text-accent underline underline-offset-4"
          data-testid="contact-email"
        >
          {profile.email}
        </a>
        .
      </p>
    </Section>
  );
}
