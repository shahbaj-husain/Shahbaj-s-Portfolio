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
    title: 'Gravity Well Dodger',
    category: 'Arcade Game',
    group: 'games',
    summary:
      '2D space arcade game featuring gravitational pull physics, checkpoints, and multi-stage levels.',
    highlights: ['Orbital physics simulation', 'Checkpoint progression'],
    tags: ['HTML5 Canvas', 'JavaScript', '2D Physics'],
    url: 'https://harsh-kesharwani71-cmd.github.io/gravity-well-dodger/',
  },
  {
    index: '02',
    title: 'Cipher Lock Breaker',
    category: 'Logic Puzzle',
    group: 'games',
    summary:
      'Vault-cracking deduction game with clue rules, attempt history, and multiple difficulty modes.',
    highlights: ['Rule-based deduction', 'Multi-tier difficulty'],
    tags: ['JavaScript', 'Logic Engine', 'Interactive UI'],
    url: 'https://harsh-kesharwani71-cmd.github.io/cipher-lock-breaker/',
  },
  {
    index: '03',
    title: 'Packet Routing Visualizer',
    category: 'Network Simulator',
    group: 'tools',
    summary:
      'Interactive network routing simulator showing shortest-path packet flow, link costs, and node failure rerouting.',
    highlights: ['Dynamic rerouting', 'Weighted graph paths'],
    tags: ['Graph Algorithms', 'SVG / Canvas', 'JavaScript'],
    url: 'https://harsh-kesharwani71-cmd.github.io/packet-routing-visualizer/',
  },
  {
    index: '04',
    title: 'Pixel Art & Sprite Dither Lab',
    category: 'Creative Tool',
    group: 'tools',
    summary:
      'Browser pixel art and dithering editor with sprite grids, symmetry tools, palettes, and PNG export.',
    highlights: ['Symmetry & dithering', 'Instant PNG export'],
    tags: ['Canvas 2D', 'Color Palettes', 'PNG Export'],
    url: 'https://harsh-kesharwani71-cmd.github.io/pixel-art-sprite-dither-lab/',
  },
  {
    index: '05',
    title: 'Kinetic Typography Poster Maker',
    category: 'Design Canvas',
    group: 'tools',
    summary:
      'Interactive kinetic typography canvas tool with motion modes, color themes, and PNG export.',
    highlights: ['Real-time motion presets', 'Theme & poster export'],
    tags: ['Typography', 'Motion Canvas', 'CSS / JS'],
    url: 'https://harsh-kesharwani71-cmd.github.io/kinetic-typography-poster-maker/',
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
