export interface Project {
  slug: string;
  title: string;
  tagline: string;
  description: string;
  stack?: string[];
  repoUrl?: string;
  liveUrl?: string;
  screenshots?: string[];
  demoEmbedUrl?: string;
}

export interface ProfileInfo {
  humanType?: string;
  interests?: string[];
  skills?: string[];
  socials?: string[];
  resumeUrl?: string;
  email?: string;
}

export interface Profile {
  name?: string;
  role?: string;
  bio?: string;
  info?: ProfileInfo;
  socials?: string[];
  resumeUrl?: string;
  email?: string;
}

export interface TechNode {
  id: string;
  label: string;
  category?: string;
  notes?: string;
}

export type TechConnection = [string, string];

export interface TechTree {
  nodes?: TechNode[];
  connections?: TechConnection[];
}

export interface VisitorBadge {
  id: string;
  title?: string;
  description?: string;
  conditionKey?: string;
  icon?: string;
}

export type ScreenCleanup = () => void;

export interface ScreenResult {
  html: string;
  isNotFound?: boolean;
  onMount?: (container: Element) => ScreenCleanup | void;
}

export type ScreenContent = string | ScreenResult;

export interface AudioChangedDetail {
  enabled: boolean;
}

export interface GamepadChangedDetail {
  connected: boolean;
  padId: string;
}

export interface BadgeUnlockedDetail {
  badge: VisitorBadge;
}
