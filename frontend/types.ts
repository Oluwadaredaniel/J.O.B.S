export interface Job {
  id: string;
  title: string;
  company: string;
  source: 'LinkedIn' | 'Indeed' | 'Wellfound' | 'Google Jobs';
  status: 'scouted' | 'analyzing' | 'applied' | 'interview' | 'rejected';
  matchScore: number;
  appliedAt?: string;
  salary?: string;
  location?: string;
}

export interface AgentStatus {
  id: string;
  name: string;
  type: 'scout' | 'analyst' | 'writer' | 'apply' | 'monitor' | 'notify';
  status: 'idle' | 'working' | 'error' | 'waiting';
  lastActive: string;
  tasksCompleted: number;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  agent: string;
  message: string;
  level: 'info' | 'success' | 'warning' | 'error';
}

export interface UserProfile {
  fullName: string;
  title: string;
  skills: string[];
  experienceYears: number;
  cvContent: string;
}

export interface AuthUser {
  name: string;
  email: string;
  avatar?: string;
}

export enum Tab {
  DASHBOARD = 'DASHBOARD',
  AGENTS = 'AGENTS',
  JOBS = 'JOBS',
  CV_STUDIO = 'CV_STUDIO',
  SETTINGS = 'SETTINGS'
}