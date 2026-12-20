import { CalendarDays, ClipboardCheck, CloudSnow, FileText, Home, ListChecks, Settings as Cog, Snowflake, Users } from 'lucide-react';

export const NAV = [
  { to: '/', label: 'Today', icon: Home },
  { to: '/week', label: 'This week', icon: ListChecks },
  { to: '/appointments', label: 'Appointments', icon: CalendarDays },
  { to: '/winter', label: 'Winter planning', icon: Snowflake },
  { to: '/storm-plan', label: 'Storm plan', icon: CloudSnow },
  { to: '/care-team', label: 'Care team', icon: Users },
  { to: '/checklists', label: 'Checklists', icon: ClipboardCheck },
  { to: '/prep', label: 'Prep sheet', icon: FileText },
  { to: '/settings', label: 'Settings', icon: Cog },
];
