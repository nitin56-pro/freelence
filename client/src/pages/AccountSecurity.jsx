import { useEffect, useState } from 'react';
import api from '../utils/api';
import Button from '../components/Button';

const AccountSecurity = () => {
  const [sessions, setSessions] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [provisioningUri, setProvisioningUri] = useState('');
  const [mfaToken, setMfaToken] = useState('');

  useEffect(() => {
    let active = true;
    api.get('/auth/sessions')
      .then((response) => {
        if (active) setSessions(response.data);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Unable to load sessions');
      });
    return () => {
      active = false;
    };
  }, []);

  const revoke = async (id) => {
    try {
      await api.delete(`/auth/sessions/${id}`);
      setSessions((current) => current.filter((session) => session._id !== id));
      setMessage('Session revoked');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to revoke session');
    }
  };

  const resendVerification = async () => {
    try {
      const response = await api.post('/auth/verify-email/resend');
      setMessage(response.data.message);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to send verification email');
    }
  };

  const setupMfa = async () => {
    setMessage('');
    setError('');
    try {
      const response = await api.post('/mfa/setup');
      setProvisioningUri(response.data.provisioningUri);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to start MFA setup');
    }
  };

  const enableMfa = async () => {
    setMessage('');
    setError('');
    try {
      const response = await api.post('/mfa/enable', { token: mfaToken });
      setProvisioningUri('');
      setMfaToken('');
      setMessage(response.data.message);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to enable MFA');
    }
  };

  const disableMfa = async () => {
    setMessage('');
    setError('');
    try {
      const response = await api.post('/mfa/disable', { token: mfaToken });
      setMfaToken('');
      setMessage(response.data.message);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to disable MFA');
    }
  };

  return (
    <div className="app-muted min-h-screen py-10">
      <div className="mx-auto max-w-3xl px-4">
        <h1 className="text-3xl font-extrabold">Account security</h1>
        {message && <p className="mt-3 text-sm text-[var(--color-primary)]" role="status">{message}</p>}
        {error && <p className="mt-3 text-sm text-[var(--color-danger)]" role="alert">{error}</p>}
        <section className="app-card mt-6 p-6">
          <h2 className="text-lg font-bold">Email verification</h2>
          <p className="mt-2 text-sm text-muted-market">Send a fresh verification link if email delivery is configured.</p>
          <Button size="lg" onClick={resendVerification} className="mt-4">Resend verification email</Button>
        </section>
        <section className="app-card mt-6 p-6">
          <h2 className="text-lg font-bold">Two-factor authentication</h2>
          <p className="mt-2 text-sm text-muted-market">Add a six-digit authenticator-app code to account sign-in.</p>
          {provisioningUri ? (
            <div className="mt-4">
              <p className="break-all rounded-xl border border-[var(--color-border)] p-3 text-xs text-muted-market">
                {provisioningUri}
              </p>
              <label htmlFor="mfa-token" className="mt-4 block text-xs font-bold uppercase tracking-[0.12em] text-muted-market">Authenticator code</label>
              <input id="mfa-token" value={mfaToken} onChange={(event) => setMfaToken(event.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" pattern="[0-9]{6}" maxLength={6} className="app-input mt-2" placeholder="123456" />
              <Button size="lg" onClick={enableMfa} className="mt-4" disabled={mfaToken.length !== 6}>Enable MFA</Button>
            </div>
          ) : (
            <div className="mt-4 flex flex-wrap gap-3">
              <Button size="lg" onClick={setupMfa}>Set up MFA</Button>
              <div className="flex items-center gap-2">
                <input value={mfaToken} onChange={(event) => setMfaToken(event.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" maxLength={6} className="app-input w-32" placeholder="Disable code" />
                <Button size="lg" variant="secondary" onClick={disableMfa} disabled={mfaToken.length !== 6}>Disable MFA</Button>
              </div>
            </div>
          )}
        </section>
        <section className="app-card mt-6 p-6">
          <h2 className="text-lg font-bold">Active sessions</h2>
          {sessions.length === 0 ? (
            <p className="mt-3 text-sm text-muted-market">No active sessions found.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {sessions.map((session) => (
                <article key={session._id} className="flex items-center justify-between gap-4 rounded-xl border border-[var(--color-border)] p-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold">{session.userAgent || 'Browser session'}</p>
                    <p className="mt-1 text-xs text-muted-market">{session.ipAddress || 'Unknown IP'} · Active {new Date(session.lastUsedAt).toLocaleString()}</p>
                  </div>
                  <button type="button" onClick={() => revoke(session._id)} className="text-xs font-bold text-[var(--color-danger)]">Revoke</button>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default AccountSecurity;
