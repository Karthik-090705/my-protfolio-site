export const DOORS = [
  { id: 'web', num: '01', name: 'Web Development', short: 'WEB', icon: 'code' },
  { id: 'ai', num: '02', name: 'AI and ML', short: 'AI/ML', icon: 'neural' },
  { id: 'python', num: '03', name: 'Python', short: 'PYTHON', icon: 'py' },
  { id: 'apps', num: '04', name: 'Apps', short: 'APPS', icon: 'phone' },
];

export const PROJECTS = [
  {
    id: 'coursewhiz',
    name: 'CourseWhiz',
    initials: 'CW',
    description:
      'AI learning platform with document chat, quizzes and flashcards.',
    tags: ['React', 'Node.js', 'MongoDB', 'Firebase'],
    doors: ['web', 'ai'],
    image: '',
    github: 'https://github.com/Karthik-090705',
    demo: '',
  },
  {
    id: 'shopmate',
    name: 'ShopMate',
    initials: 'SM',
    description: 'A web shopping site built during my AI/ML internship.',
    tags: ['Full stack'],
    doors: ['web'],
    image: '',
    github: 'https://github.com/Karthik-090705',
    demo: '',
  },
  {
    id: 'fintech',
    name: 'FinTech',
    initials: 'FT',
    description:
      'AI personal finance tool that reads bills and analyses spending.',
    tags: ['AI', 'Hackathon 2K26'],
    doors: ['web', 'ai'],
    image: '',
    github: 'https://github.com/Karthik-090705',
    demo: '',
  },
  {
    id: 'tailoring',
    name: 'Tailoring Shop App',
    initials: 'TS',
    description: 'Customer profiles, measurements and order tracking.',
    tags: ['Completed'],
    doors: ['web', 'apps'],
    image: '',
    github: 'https://github.com/Karthik-090705',
    demo: '',
  },
  {
    id: 'plankton',
    name: 'Plankton Detection',
    initials: 'PD',
    description: 'An AI-powered embedded system that automatically collects water samples, captures microscopic images, and identifies and counts plankton using deep learning. The system assesses biological water quality based on plankton abundance and species composition, supporting freshwater ecosystem and aquaculture monitoring.',
    tags: ['Final year project'],
    doors: ['ai', 'python'],
    image: '',
    github: 'https://github.com/Karthik-090705',
    demo: '',
  },
  {
    id: 'voltshare',
    name: 'VoltShare',
    initials: 'VS',
    description: 'A community-based EV charging platform that enables users to find, book, and share nearby charging stations, with an admin dashboard for platform management and analytics.',
    tags: ['App'],
    doors: ['apps'],
    image: '',
    github: 'https://github.com/Karthik-090705',
    demo: '',
  },
  {
    id: 'inboxaegis',
    name: 'InboxAegis',
    initials: 'IA',
    description:
      'An intelligent email spam detection system that classifies emails as spam or legitimate, ensuring a cleaner and safer inbox.',
    tags: ['Machine Learning', 'NLP', 'Spam Detection'],
    doors: ['ai', 'python'],
    image: '',
    github: 'https://github.com/Karthik-090705',
    demo: 'https://inboxaegis-web.onrender.com/',
  },
];

export function getProjectsForDoor(doorId) {
  return PROJECTS.filter((p) => p.doors.includes(doorId));
}

export function getDoorCount(doorId) {
  return getProjectsForDoor(doorId).length;
}

export function getOtherDoorLabels(project, currentDoorId) {
  return project.doors
    .filter((id) => id !== currentDoorId)
    .map((id) => DOORS.find((d) => d.id === id)?.short || id);
}
