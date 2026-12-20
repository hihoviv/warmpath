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
import { SettingsPage } from './pages/Settings';
import { Empty } from './components/ui';
import { Compass } from 'lucide-react';

// The two pages with charts load on demand so the charting library isn't in the first download.
const Winter = lazy(() => import('./pages/Winter').then((m) => ({ default: m.Winter })));
const CareTeam = lazy(() => import('./pages/CareTeam').then((m) => ({ default: m.CareTeam })));

// HashRouter keeps routing working on any static host without server rewrites.
export function App() {
  return (
    <AppStoreProvider>
      <HashRouter>
        <EditorProvider>
          <Layout>
            <Suspense fallback={<p className="py-10 text-center text-ink-faint" aria-busy="true">Loading…</p>}>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/appointments" element={<Appointments />} />
              <Route path="/appointments/:id" element={<AppointmentDetail />} />
              <Route path="/winter" element={<Winter />} />
              <Route path="/care-team" element={<CareTeam />} />
              <Route path="/checklists" element={<Checklists />} />
              <Route path="/prep" element={<Prep />} />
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
