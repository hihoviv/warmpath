import { lazy, Suspense } from 'react';
import { HashRouter, Link, Route, Routes } from 'react-router-dom';
import { AppStoreProvider } from './store/AppStore';
import { EditorProvider } from './components/Editors';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Appointments } from './pages/Appointments';
import { AppointmentDetail } from './pages/AppointmentDetail';
import { Checklists } from './pages/Checklists';
import { Prep } from './pages/Prep';
import { StormPlan } from './pages/StormPlan';
import { Week } from './pages/Week';
import { SettingsPage } from './pages/Settings';
import { Empty } from './components/ui';
import { Compass } from 'lucide-react';

// The two pages with charts load on demand so the charting library isn't in the first download.
// If a page's file can't be downloaded (e.g. offline before it was ever saved), show a message instead of a blank screen.
const failed = () => ({ default: () => <Empty icon={<Compass size={18} />} title="This page couldn't load">Check your internet connection, then <button className="underline" onClick={() => location.reload()}>reload</button>.</Empty> });
const Winter = lazy(() => import('./pages/Winter').then((m) => ({ default: m.Winter }), failed));
const CareTeam = lazy(() => import('./pages/CareTeam').then((m) => ({ default: m.CareTeam }), failed));

// HashRouter keeps routing working on any static host without server rewrites.
export function App() {
  return (
    <AppStoreProvider>
      <HashRouter>
        <EditorProvider>
          <Layout>
            <Suspense fallback={
              <div aria-busy="true" aria-label="Loading page" className="animate-pulse space-y-5">
                <div className="h-4 w-32 rounded bg-mist" />
                <div className="h-9 w-72 max-w-full rounded bg-mist" />
                <div className="grid grid-cols-1 gap-5 xl:grid-cols-3"><div className="h-48 rounded-lg bg-mist xl:col-span-2" /><div className="h-48 rounded-lg bg-mist" /></div>
              </div>
            }>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/week" element={<Week />} />
              <Route path="/appointments" element={<Appointments />} />
              <Route path="/appointments/:id" element={<AppointmentDetail />} />
              <Route path="/winter" element={<Winter />} />
              <Route path="/care-team" element={<CareTeam />} />
              <Route path="/checklists" element={<Checklists />} />
              <Route path="/prep" element={<Prep />} />
              <Route path="/storm-plan" element={<StormPlan />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<Empty icon={<Compass size={18} />} title="Page not found"><Link className="underline" to="/">Back to today</Link></Empty>} />
            </Routes>
            </Suspense>
          </Layout>
        </EditorProvider>
      </HashRouter>
    </AppStoreProvider>
  );
}
