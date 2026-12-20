// Typed data models. Every record has a string id so a backend could adopt them as-is.

export type ID = string;

export interface Availability {
  day: number; // 0 = Sunday … 6 = Saturday
  start: string; // "09:00"
  end: string; // "17:00"
}

export interface Person {
  id: ID;
  name: string;
  role: 'patient' | 'caregiver';
  relation: string; // "Daughter", "Neighbor"…
  phone: string;
  color: string; // avatar accent
  canDrive: boolean;
  availability: Availability[];
}

export interface Appointment {
  id: ID;
  title: string;
  clinic: string;
  location: string;
  start: string; // ISO datetime
  durationMin: number;
  notes: string;
  questions: string[];
  status: 'scheduled' | 'completed' | 'cancelled' | 'postponed';
  clinicPhone?: string; // optional so older saved data stays valid
  noQuestions?: boolean; // "no questions this time" satisfies the readiness check
  seriesId?: string; // shared by appointments created together as a repeating series
}

export type TransportMode = 'caregiver' | 'rideshare' | 'transit' | 'volunteer' | 'shuttle' | 'other';

export interface Transport {
  id: ID;
  appointmentId: ID | null;
  kind: 'primary' | 'backup';
  mode: TransportMode;
  driverId: ID | null; // caregiver, if mode === 'caregiver'
  driverName: string; // free text for non-caregiver modes
  pickupTime: string; // ISO datetime
  pickupAddress: string;
  notes: string;
  status: 'requested' | 'confirmed' | 'declined' | 'cancelled'; // declined = driver can't do it
  direction?: 'there' | 'home'; // optional so older saved data stays valid (treated as 'there')
  flexible?: boolean; // ride home: "call when ready" instead of a fixed time
}

export type TaskCategory = 'transport' | 'grocery' | 'meal' | 'errand' | 'household' | 'paperwork' | 'other';

export interface Task {
  id: ID;
  title: string;
  details: string;
  category: TaskCategory;
  assigneeId: ID | null;
  due: string; // YYYY-MM-DD
  appointmentId: ID | null;
  status: 'open' | 'done';
  createdBy: ID;
  completedAt: string | null;
  accepted?: boolean; // false = assigned by someone else and not yet accepted; missing = accepted (older data)
  repeatDays?: number; // 7, 14 or 28; optional so older saved data stays valid
}

export interface ChecklistItem {
  id: ID;
  text: string;
  done: boolean;
}

export interface Checklist {
  id: ID;
  name: string;
  appointmentId: ID | null;
  items: ChecklistItem[];
}

export interface ChecklistTemplate {
  id: ID;
  name: string;
  items: string[];
}

export interface Reminder {
  id: ID;
  text: string;
  appointmentId: ID | null;
  daysBefore: number;
  done: boolean;
}

export interface Activity {
  id: ID;
  at: string;
  actorId: ID;
  text: string;
}

export interface Settings {
  textScale: 1 | 1.125 | 1.25 | 1.375;
  highContrast: boolean;
  reducedMotion: boolean;
  theme?: 'light' | 'dark' | 'system'; // optional so older saved data stays valid (treated as light)
  notifications: { appointmentReminders: boolean; transportReminders: boolean; taskReminders: boolean; weatherNotes: boolean };
  tempUnit: 'F' | 'C';
  dateFormat: 'MDY' | 'DMY' | 'long';
  timeFormat: '12h' | '24h';
  location: { name: string; lat: number; lon: number };
  weatherSource: 'live' | 'demo';
  widgets: Record<WidgetKey, boolean>;
  perspectiveId: ID; // whose point of view the simulated app shows
  showGuide: boolean;
  lastBackupAt?: string; // when a backup file was last downloaded
  simpleView?: boolean; // big-text Today screen with only the essentials
  welcomed?: boolean; // first-visit welcome screen seen; optional for older saved data
}

export type WidgetKey =
  | 'nextAppointment'
  | 'weather'
  | 'checklist'
  | 'tasks'
  | 'transport'
  | 'caregivers'
  | 'upcoming'
  | 'activity';

export interface AppData {
  version: number;
  people: Person[];
  appointments: Appointment[];
  transports: Transport[];
  tasks: Task[];
  checklists: Checklist[];
  templates: ChecklistTemplate[];
  reminders: Reminder[];
  activity: Activity[];
  guideVisited: string[]; // demo-guide steps reached by visiting a page
  settings: Settings;
}
