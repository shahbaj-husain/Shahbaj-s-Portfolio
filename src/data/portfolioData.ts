export type ProjectCategory = 'all' | 'games' | 'tools';

export interface ProjectItem {
  index: string;
  title: string;
  category: string;
  group: Exclude<ProjectCategory, 'all'>;
  summary: string;
  highlights: string[];
  tags: string[];
  url: string;
}

export interface SkillItem {
  name: string;
  level: 'Core' | 'Practicing' | 'Learning';
}

export interface SkillGroup {
  index: string;
  heading: string;
  items: SkillItem[];
  note: string;
}

export interface ProfileStat {
  label: string;
  value: string;
}

export interface RoadmapStep {
  phase: string;
  title: string;
  detail: string;
}

export const PROFILE = {
  brand: 'Shahbaj',
  fullName: 'Shahbaj Husain',
  tagline: 'Learning By Building.',
  degree: 'B.Tech CSE Student (2nd Year, 2026)',
  focus: 'Exploring AI/ML and software development.',
  availability: 'Open to Collaborations & Learning',
  email: 'shahbaj0042@gmail.com',
  githubUrl: 'https://github.com/shahbaj-husain',
  githubHandle: '@shahbaj-husain',
  linkedinUrl: 'https://www.linkedin.com/in/shahbaj-husain-149743434/',
} as const;

export const PROFILE_STATS: ProfileStat[] = [
  { label: 'Degree', value: 'B.Tech CSE · 2nd Yr' },
  { label: 'Deployed', value: '5 Live Web Apps' },
  { label: 'Primary Focus', value: 'AI/ML & Software Dev' },
  { label: 'Status', value: 'Open to Collaborate' },
];

export const LEARNING_ROADMAP: RoadmapStep[] = [
  {
    phase: '01 · Foundations',
    title: 'C, C++ & Data Structures',
    detail:
      'Strengthening core computer science fundamentals, algorithmic thinking, and structured problem solving.',
  },
  {
    phase: '02 · Web Craft',
    title: 'HTML, CSS & JavaScript',
    detail:
      'Turning concepts into interactive browser applications, games, and visual tools with responsive UI.',
  },
  {
    phase: '03 · Direction',
    title: 'Python & AI/ML Exploration',
    detail:
      'Building fluency in Python while exploring machine learning workflows and applied software systems.',
  },
];

export const PROJECTS: ProjectItem[] = [
  {
    index: '01',
    title: 'Realtime Arena',
    category: 'Real-Time Arcade & Leaderboard',
    group: 'games',
    summary:
      'Real-time leaderboard system and browser arcade with 9 skill mini-games, live Firestore sync, and Node.js API + SSE updates.',
    highlights: ['9 competitive mini-games', 'Live multi-device leaderboards'],
    tags: ['TypeScript', 'Node.js', 'Firebase / SSE'],
    url: 'https://shahbaj-husain.github.io/real-time-leaderboard-system-/',
  },
  {
    index: '02',
    title: 'Logic Foundry',
    category: 'Digital Logic & Circuit Lab',
    group: 'tools',
    summary:
      'Interactive digital logic course and drag-and-drop SVG circuit laboratory covering Modules 00–10, truth tables, and build challenges.',
    highlights: ['10 guided workbenches', '10 build-and-verify challenges'],
    tags: ['HTML5', 'CSS3', 'Vanilla JS'],
    url: 'https://shahbaj-husain.github.io/logic-foundry/',
  },
  {
    index: '03',
    title: 'DSTL Visualizer',
    category: 'Discrete Structures & DS Lab',
    group: 'tools',
    summary:
      'Step-by-step interactive workbench for DSTL and Data Structures with live graphs, K-maps, trees, step playback, and PNG/SVG export.',
    highlights: ['16 interactive modules', 'Step playback & exam notes'],
    tags: ['React 19', 'TypeScript', 'Tailwind CSS'],
    url: 'https://shahbaj-husain.github.io/dstl-visualizer/',
  },
  {
    index: '04',
    title: 'QuizMaster',
    category: 'CS & AI Learning + Quiz App',
    group: 'tools',
    summary:
      'Interactive learning and quiz platform with 34 visual concept lessons, 10 tracks (250 questions), option shuffling, and progress tracking.',
    highlights: ['34 visual concept lessons', '250 questions across 10 tracks'],
    tags: ['HTML5', 'CSS3', 'JavaScript'],
    url: 'https://shahbaj-husain.github.io/Quiz-Master/',
  },
  {
    index: '05',
    title: 'StudyTrack',
    category: 'Smart Study Planner',
    group: 'tools',
    summary:
      'Student study planner with daily goal progress tracking, task management, deadline calendar, search/filters, and light/dark themes.',
    highlights: ['Interactive deadline calendar', 'Daily goal & task tracking'],
    tags: ['HTML5', 'CSS3', 'JavaScript'],
    url: 'https://shahbaj-husain.github.io/study-track/',
  },
];

export const SKILL_GROUPS: SkillGroup[] = [
  {
    index: '01',
    heading: 'Programming Languages',
    items: [
      { name: 'Python', level: 'Practicing' },
      { name: 'C', level: 'Core' },
      { name: 'C++', level: 'Practicing' },
    ],
    note: 'Core syntax, procedural & object-oriented problem solving, and foundational algorithmic thinking.',
  },
  {
    index: '02',
    heading: 'Web Development',
    items: [
      { name: 'HTML5', level: 'Core' },
      { name: 'CSS3', level: 'Core' },
      { name: 'JavaScript', level: 'Learning' },
    ],
    note: 'Interactive browser interfaces, responsive layouts, canvas tools, and front-end engineering.',
  },
  {
    index: '03',
    heading: 'Core & Emerging Areas',
    items: [
      { name: 'Data Structures', level: 'Practicing' },
      { name: 'Problem Solving', level: 'Practicing' },
      { name: 'AI / ML Foundations', level: 'Learning' },
      { name: 'Software Development', level: 'Practicing' },
    ],
    note: 'Practicing core computer science principles while building toward machine learning and applied software systems.',
  },
];