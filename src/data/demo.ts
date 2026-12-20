import type { AppData, Settings } from '../types';
import { addDays, ymd } from '../utils/date';

// Entirely synthetic scenario. All people, clinics and addresses are fictional.
// Dates are generated relative to "today" so the demo always looks current.

export const PATIENT_ID = 'p-elena';
export const DEMO_APPT_ID = 'a-infusion';

export const defaultSettings: Settings = {
  textScale: 1,
  highContrast: false,
  reducedMotion: false,
  theme: 'light',
  notifications: { appointmentReminders: true, transportReminders: true, taskReminders: true, weatherNotes: true },
  tempUnit: 'F',
  dateFormat: 'MDY',
  timeFormat: '12h',
  location: { name: 'Minneapolis, Minnesota', lat: 44.98, lon: -93.27 },
  weatherSource: 'demo', // demo scenario ships with the simulated snowstorm; one click switches to live
  widgets: { nextAppointment: true, weather: true, checklist: true, tasks: true, transport: true, caregivers: true, upcoming: true, activity: true },
  perspectiveId: PATIENT_ID,
  showGuide: true,
};

function at(dayOffset: number, h: number, m = 0): string {
  const d = addDays(new Date(), dayOffset);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
}

const weekdays = (start: string, end: string) => [1, 2, 3, 4, 5].map((day) => ({ day, start, end }));

export function buildDemoData(): AppData {
  const day = (n: number) => ymd(addDays(new Date(), n));
  // Jordan is always free on the infusion morning (the demo's dates move with today).
  const infusionDay = addDays(new Date(), 3).getDay();
  const jordanSlots = [
    { day: infusionDay, start: '07:00', end: '12:00' },
    { day: (infusionDay + 2) % 7, start: '07:00', end: '12:00' },
    { day: 6, start: '09:00', end: '17:00' },
    { day: 0, start: '10:00', end: '18:00' },
  ].filter((s, i, all) => all.findIndex((x) => x.day === s.day) === i).sort((a, b) => a.day - b.day);
  return {
    version: 1,
    people: [
      { id: PATIENT_ID, name: 'Elena Marsh', role: 'patient', relation: 'Patient', phone: '(555) 010-2231', color: '#3E7C7B', canDrive: false, availability: [] },
      { id: 'c-jordan', name: 'Jordan Marsh', role: 'caregiver', relation: 'Daughter', phone: '(555) 010-4417', color: '#5B7DB1', canDrive: true, availability: jordanSlots },
      { id: 'c-sam', name: 'Sam Okafor', role: 'caregiver', relation: 'Neighbor', phone: '(555) 010-8802', color: '#B07A4F', canDrive: true, availability: weekdays('13:00', '19:00') },
      { id: 'c-priya', name: 'Priya Nair', role: 'caregiver', relation: 'Friend', phone: '(555) 010-3359', color: '#8A6BA8', canDrive: false, availability: [{ day: 1, start: '17:00', end: '20:00' }, { day: 3, start: '17:00', end: '20:00' }, { day: 6, start: '10:00', end: '14:00' }] },
    ],
    appointments: [
      {
        id: DEMO_APPT_ID,
        title: 'Infusion appointment',
        clinic: 'Lakeview Cancer Center (fictional)',
        location: '1200 Northshore Ave, Suite 300, Minneapolis, MN',
        clinicPhone: '(555) 010-7700',
        start: at(3, 9, 30),
        durationMin: 180,
        notes: 'Check in at the 3rd floor desk 20 minutes early. Bring the updated insurance card. Parking ramp B is closest to the elevators. Bring a warm blanket and a snack because the infusion room is cold.',
        questions: [
          'How long will today\'s appointment take?',
          'Is there a different entrance to use when the main ramp is icy?',
          'Who should I call if a snowstorm means I need to reschedule?',
          'What should I bring to make the infusion more comfortable?',
          'Will my next treatment cycle stay on the same day of the week?',
          'Does my insurance need a new authorization form this month?',
        ],
        status: 'scheduled',
      },
      { id: 'a-lab', title: 'Lab work', clinic: 'Lakeview Cancer Center (fictional)', location: '1200 Northshore Ave, Lab level 1, Minneapolis, MN', start: at(6, 8, 0), durationMin: 30, notes: 'Lab desk opens at 7:45.', questions: [], status: 'scheduled' },
      { id: 'a-followup', title: 'Follow-up visit', clinic: 'Riverbend Oncology Clinic (fictional)', location: '45 Cedar Lake Rd, Minneapolis, MN', start: at(10, 14, 0), durationMin: 45, notes: '', questions: ['Can we schedule upcoming visits in the early afternoon, when roads are usually clearer?'], status: 'scheduled' },
      { id: 'a-past', title: 'Consultation', clinic: 'Riverbend Oncology Clinic (fictional)', location: '45 Cedar Lake Rd, Minneapolis, MN', start: at(-6, 11, 0), durationMin: 60, notes: 'Discussed the winter schedule.', questions: [], status: 'completed' },
    ],
    transports: [
      { id: 't-1', appointmentId: DEMO_APPT_ID, kind: 'primary', mode: 'caregiver', driverId: 'c-jordan', driverName: '', pickupTime: at(3, 8, 30), pickupAddress: 'Home', notes: 'Jordan will warm up the car 10 minutes before.', status: 'confirmed' },
      { id: 't-home', appointmentId: DEMO_APPT_ID, kind: 'primary', mode: 'caregiver', driverId: 'c-jordan', driverName: '', pickupTime: at(3, 12, 30), pickupAddress: '1200 Northshore Ave, Suite 300, Minneapolis, MN', notes: 'Infusions sometimes run long.', status: 'requested', direction: 'home', flexible: true },
      { id: 't-2', appointmentId: 'a-lab', kind: 'primary', mode: 'caregiver', driverId: 'c-sam', driverName: '', pickupTime: at(6, 7, 25), pickupAddress: 'Home', notes: '', status: 'requested' },
    ],
    tasks: [
      { id: 'k-1', title: 'Pick up groceries for the week', details: 'Soup, crackers, oranges, oat milk.', category: 'grocery', assigneeId: 'c-priya', due: day(2), appointmentId: null, status: 'open', createdBy: PATIENT_ID, completedAt: null },
      { id: 'k-2', title: 'Shovel and salt the front walkway', details: 'Before 8 a.m. on appointment days.', category: 'household', assigneeId: 'c-sam', due: day(3), appointmentId: DEMO_APPT_ID, status: 'open', createdBy: PATIENT_ID, completedAt: null },
      { id: 'k-3', title: 'Drop off a frozen meal', details: '', category: 'meal', assigneeId: null, due: day(4), appointmentId: null, status: 'open', createdBy: PATIENT_ID, completedAt: null },
      { id: 'k-4', title: 'Fax signed form to the clinic', details: 'Form is on the kitchen counter.', category: 'paperwork', assigneeId: 'c-jordan', due: day(-1), appointmentId: null, status: 'done', createdBy: PATIENT_ID, completedAt: at(-1, 15) },
      { id: 'k-6', title: 'Bring a warm blanket and thermos to the infusion', details: 'The infusion room runs cold.', category: 'errand', assigneeId: 'c-sam', due: day(3), appointmentId: DEMO_APPT_ID, status: 'open', createdBy: PATIENT_ID, completedAt: null, accepted: false },
      { id: 'k-5', title: 'Refill windshield washer fluid', details: '', category: 'errand', assigneeId: 'c-jordan', due: day(-3), appointmentId: null, status: 'done', createdBy: 'c-jordan', completedAt: at(-3, 10) },
    ],
    checklists: [
      {
        id: 'cl-infusion',
        name: 'Winter appointment prep',
        appointmentId: DEMO_APPT_ID,
        items: [
          { id: 'i1', text: 'Confirm appointment time and location', done: true },
          { id: 'i2', text: 'Check the weather forecast', done: false },
          { id: 'i3', text: 'Confirm transportation', done: true },
          { id: 'i4', text: 'Arrange a backup ride', done: false },
          { id: 'i5', text: 'Prepare questions for the healthcare team', done: false },
          { id: 'i6', text: 'Gather documents requested by the clinic', done: false },
          { id: 'i7', text: 'Pack warm layers, gloves and a blanket', done: false },
        ],
      },
    ],
    templates: [
      { id: 'tp-winter', name: 'Winter appointment prep', items: ['Confirm appointment time and location', 'Check the weather forecast', 'Confirm transportation', 'Arrange a backup ride', 'Prepare questions for the healthcare team', 'Gather documents requested by the clinic', 'Pack warm layers, gloves and a blanket'] },
      { id: 'tp-storm', name: 'Before a snowstorm', items: ['Charge phone and pack a charger', 'Confirm the clinic\'s weather-closure phone line', 'Ask a caregiver to clear the walkway', 'Keep an ice scraper and blanket in the car', 'Save the backup driver\'s phone number'] },
      { id: 'tp-short', name: 'Quick lab visit', items: ['Confirm lab hours', 'Confirm ride', 'Bring photo ID and insurance card'] },
    ],
    reminders: [
      { id: 'r-1', text: 'Re-confirm Jordan\'s pickup time', appointmentId: DEMO_APPT_ID, daysBefore: 1, done: false },
      { id: 'r-2', text: 'Check whether the clinic posted weather closures', appointmentId: DEMO_APPT_ID, daysBefore: 0, done: false },
    ],
    activity: [
      { id: 'ac-1', at: at(-1, 15), actorId: 'c-jordan', text: 'completed "Fax signed form to the clinic"' },
      { id: 'ac-2', at: at(-1, 18), actorId: PATIENT_ID, text: 'added the infusion appointment questions' },
      { id: 'ac-3', at: at(0, 8), actorId: 'c-jordan', text: 'confirmed the ride to the infusion appointment' },
    ],
    guideVisited: [],
    settings: structuredClone(defaultSettings), // fresh copy so callers can't mutate the defaults
  };
}

/** An empty workspace with just a patient profile and the checklist templates, for real (non-demo) use. */
export function buildBlankData(settings: Settings): AppData {
  const demo = buildDemoData();
  return {
    ...demo,
    people: [{ ...demo.people[0], name: 'Patient', phone: '' }],
    appointments: [], transports: [], tasks: [], checklists: [], reminders: [], activity: [], guideVisited: [],
    settings: { ...settings, perspectiveId: PATIENT_ID, showGuide: false, weatherSource: 'live' }, // real use: real weather
  };
}
