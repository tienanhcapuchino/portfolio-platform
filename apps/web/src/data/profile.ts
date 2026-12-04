/** Neutral placeholder content. Real content comes from the API in later Units. */
export const profile = {
  name: 'Your Name',
  initials: 'YN',
  headline: 'Senior backend developer who builds dependable services.',
  summary:
    'This is placeholder text. It will describe the experience, the way of working and the kind of problems that are interesting to solve.',
  email: 'hello@example.com',
  work: [
    {
      company: 'Example Company',
      title: 'Senior Backend Developer',
      period: '2022 - Present',
      description: 'Placeholder description of responsibilities and results.',
    },
    {
      company: 'Sample Studio',
      title: 'Backend Developer',
      period: '2019 - 2022',
      description: 'Placeholder description of responsibilities and results.',
    },
  ],
  education: [{ school: 'Example University', degree: 'Computer Science', period: '2015 - 2019' }],
  skills: ['C#', '.NET', 'PostgreSQL', 'Docker', 'TypeScript', 'REST APIs'],
  projects: [
    {
      title: 'Placeholder project one',
      period: '2025',
      description: 'A short description of what the project does and why it matters.',
      tags: ['.NET', 'PostgreSQL'],
    },
    {
      title: 'Placeholder project two',
      period: '2024',
      description: 'A short description of what the project does and why it matters.',
      tags: ['TypeScript', 'Docker'],
    },
  ],
} as const;
