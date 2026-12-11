import { LayoutDashboard, ListChecks, SquarePlus } from 'lucide-react';

export const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', end: true, icon: LayoutDashboard },
  { to: '/incidents', label: 'Incidents', end: true, icon: ListChecks },
  { to: '/incidents/new', label: 'Report incident', icon: SquarePlus },
];

export const SIDEBAR_STORAGE_KEY = 'opsdesk.sidebarCollapsed';
