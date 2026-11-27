import { Navigate, Route, Routes } from 'react-router-dom';

import { AppShell } from '@x10/shared/runtime';

import { AboutPage } from './pages/AboutPage';
import { AssayPage } from './pages/AssayPage';
import { DisclosuresPage } from './pages/DisclosuresPage';
import { DrillLogPage } from './pages/DrillLogPage';
import { HomePage } from './pages/HomePage';
import { PathwayPage } from './pages/PathwayPage';
import { ReportPage } from './pages/ReportPage';

export function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <AppShell immersive>
            <HomePage />
          </AppShell>
        }
      />
      <Route
        path="/drill"
        element={
          <AppShell>
            <DrillLogPage />
          </AppShell>
        }
      />
      <Route
        path="/assay"
        element={
          <AppShell>
            <AssayPage />
          </AppShell>
        }
      />
      <Route
        path="/pathway"
        element={
          <AppShell>
            <PathwayPage />
          </AppShell>
        }
      />
      <Route
        path="/disclosures"
        element={
          <AppShell>
            <DisclosuresPage />
          </AppShell>
        }
      />
      <Route
        path="/report"
        element={
          <AppShell>
            <ReportPage />
          </AppShell>
        }
      />
      <Route
        path="/about"
        element={
          <AppShell>
            <AboutPage />
          </AppShell>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
