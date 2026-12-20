import { CalendarHeart, CloudSnow, ShieldCheck, Users } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { buildBlankData } from '../data/demo';
import { Modal } from './ui';

const POINTS = [
  { icon: CalendarHeart, title: 'Appointments, rides and prep in one place', text: 'Calendar, transportation, checklists and a printable question sheet for each visit.' },
  { icon: CloudSnow, title: 'Plans around winter weather', text: 'When snow or ice is forecast for an appointment day, WarmPath asks for a backup ride. It never judges health or urgency.' },
  { icon: Users, title: 'Family and friends share the load', text: 'Caregivers claim rides, groceries and meals. Plans can be sent to the group as text.' },
  { icon: ShieldCheck, title: 'Private, and works offline', text: 'Everything stays on this device. No account, no AI, and not medical advice.' },
];

/** First-visit introduction: what WarmPath is, then start the demo or a blank workspace. */
export function Welcome() {
  const { data, setSettings, replaceData } = useStore();
  const s = data.settings;
  const demo = () => setSettings({ welcomed: true, showGuide: true });
  const blank = () => replaceData({ ...buildBlankData(s), settings: { ...buildBlankData(s).settings, welcomed: true } }, 'Blank workspace ready. Start by adding your name in Settings and your first appointment.');
  return (
    <Modal open={!s.welcomed} onClose={demo} title="Welcome to WarmPath" wide>
      <p className="display text-2xl leading-snug">Making the journey through winter care easier.</p>
      <p className="mt-2 text-ink-soft">A planner for patients going through treatment and the people who help them get there, built for snowy months.</p>
      <ul className="mt-5 grid gap-4 sm:grid-cols-2">
        {POINTS.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex gap-3">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-teal-wash text-teal-deep"><Icon size={17} aria-hidden /></span>
            <span><span className="block text-sm font-semibold">{title}</span><span className="block text-sm text-ink-soft">{text}</span></span>
          </li>
        ))}
      </ul>
      <form onSubmit={(e) => { e.preventDefault(); demo(); }} className="mt-6 flex flex-col gap-2 border-t border-line pt-5 sm:flex-row sm:items-center">
        <button className="btn-primary">Explore the demo</button>
        <button type="button" className="btn-secondary" onClick={blank}>Start with a blank workspace</button>
        <p className="text-xs text-ink-faint sm:ml-auto sm:max-w-[13rem] sm:text-right">The demo is a fictional family facing a snowstorm. You can switch any time in Settings.</p>
      </form>
    </Modal>
  );
}
