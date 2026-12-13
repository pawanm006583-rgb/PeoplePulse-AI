import {
  BarChart3,
  Briefcase,
  Cpu,
  FileSearch,
  GitCompare,
  LayoutDashboard,
  Scale,
  UserCheck,
} from 'lucide-react';

export const NAV_ITEMS = [
  {
    path: '/',
    label: 'Dashboard',
    title: 'Executive Overview',
    icon: LayoutDashboard,
  },
  {
    path: '/job-generator',
    label: 'Job Generator',
    title: 'Job Description Generator',
    icon: Briefcase,
  },
  {
    path: '/resume-screening',
    label: 'Resume Screening',
    title: 'Resume Screening',
    icon: FileSearch,
  },
  {
    path: '/skill-extraction',
    label: 'Skill Extraction',
    title: 'AI Skill Extraction',
    icon: Cpu,
  },
  {
    path: '/employee-matching',
    label: 'Employee Matching',
    title: 'Blind Employee-to-Job Matching',
    icon: GitCompare,
  },
  {
    path: '/bias-testing',
    label: 'Bias Testing',
    title: 'Counterfactual Bias Testing',
    icon: Scale,
  },
  {
    path: '/recruiter-review',
    label: 'Recruiter Review',
    title: 'Human-in-the-Loop Recruiter Review',
    icon: UserCheck,
  },
  {
    path: '/evaluation-reports',
    label: 'Evaluation & Reports',
    title: 'AI Evaluation & Reliability Reports',
    icon: BarChart3,
  },
];
