import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';
import { installCrashHandlers } from './services/telemetry';
import { applyApprovedEdits } from './content/registry';
import { keepFresh } from './lib/freshness';
import { captureReferral } from './lib/referral';
import { moveIn } from './lib/moveIn';
import { startNative, NATIVE_APP } from './services/native';
import { supabase } from './services/supabase';

installCrashHandlers();
keepFresh();
// Affiliate links (?ref=code): credit the partner if this visitor subscribes within 60 days.
captureReferral();
// Back from paying for astrologer sessions: show the booking page.
if (/[?&]booking=success/.test(location.search) && !location.hash.startsWith('#/astrologer')) location.hash = '#/astrologer';
// Readings use the approver's edited wording from content/approvals.json.
applyApprovedEdits();

// On the web: register the service worker, so the app installs from the browser and the app stores
// and still opens without a signal. The iPhone app bundles its files, so it doesn't need one.
if (!NATIVE_APP && 'serviceWorker' in navigator && location.hostname === 'withinoracle.app')
  window.addEventListener('load', () => void navigator.serviceWorker.register('/sw.js').catch(() => {}));
// In the iPhone app: finish sign-in when Safari hands back, and match the status bar to the sky.
void startNative(async (code) => supabase()?.auth.exchangeCodeForSession(code));
// The app's old GitHub Pages address hands its saved data to withinoracle.app, like the old workers.dev link.
if (location.hostname.endsWith('github.io') && !location.search) location.replace('./bridge.html');
// Arriving from an old address with saved data: store it before the app loads its state.
else
  void moveIn().finally(() =>
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <App />
      </StrictMode>,
    ),
  );
