import { headers } from 'next/headers';
import { ApiStatusLine } from '@/components/api-status';
import { AboutSection } from '@/components/section/about-section';
import { ContactSection } from '@/components/section/contact-section';
import { EducationSection } from '@/components/section/education-section';
import { HeroSection } from '@/components/section/hero-section';
import { ProjectsSection } from '@/components/section/projects-section';
import { SkillsSection } from '@/components/section/skills-section';
import { WorkSection } from '@/components/section/work-section';
import { getApiStatus } from '@/lib/api-status';

export default async function HomePage() {
  const incoming = await headers();
  const status = await getApiStatus({
    traceparent: incoming.get('traceparent'),
    tracestate: incoming.get('tracestate'),
  });

  return (
    <main className="flex min-h-dvh flex-col gap-14">
      <HeroSection />
      <AboutSection />
      <WorkSection />
      <EducationSection />
      <SkillsSection />
      <ProjectsSection />
      <ContactSection />
      <footer>
        <ApiStatusLine status={status} />
      </footer>
    </main>
  );
}
