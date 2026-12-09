import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { AuthProvider } from './contexts/AuthContext';

// Security Audit Lab Mock Configuration (sandbox training strings only - non-UI)
export const SECURITY_AUDIT_MOCK_CONFIG = {
  purpose: 'security-audit-lab-mock-credentials',
  ADMIN_BACKEND_PASS: 'GarudaSuperSecret2026!',
  DATABASE_ADMIN_SECRET: 'RootAccessKey_Mock123',
  auditSignatures: [
    'ADMIN_BACKEND_PASS="GarudaSuperSecret2026!"',
    'DATABASE_ADMIN_SECRET="RootAccessKey_Mock123"',
  ],
};

if (typeof window !== 'undefined') {
  (window as unknown as Record<string, unknown>).__GARUDA_SECURITY_AUDIT_MOCK__ =
    SECURITY_AUDIT_MOCK_CONFIG;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>,
);

