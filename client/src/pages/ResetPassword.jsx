import { useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import api from '../utils/api';
import Brand from '../components/Brand';
import Button from '../components/Button';

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setMessage('');
    setError('');
    try {
      const response = await api.post('/auth/reset-password', {
        token: searchParams.get('token') || '',
        password
      });
      setMessage(response.data.message);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to reset password');
    }
  };

  return (
    <div className="app-muted flex min-h-[calc(100vh-64px)] items-center justify-center px-4 py-12">
      <div className="app-card w-full max-w-md p-8">
        <Brand className="justify-center mb-6" />
        <h1 className="text-center text-3xl font-extrabold">Choose a new password</h1>
        <form onSubmit={submit} className="mt-6">
          <label htmlFor="new-password" className="text-xs font-bold uppercase tracking-[0.12em] text-muted-market">New password</label>
          <input id="new-password" type="password" required minLength={12} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} className="app-input mt-2" />
          {message && <p className="mt-3 text-sm text-[var(--color-primary)]" role="status">{message}</p>}
          {error && <p className="mt-3 text-sm text-[var(--color-danger)]" role="alert">{error}</p>}
          <Button type="submit" size="lg" className="mt-4 w-full">Update password</Button>
        </form>
        {message && <Link to="/login" className="mt-4 block text-center text-sm font-bold text-[var(--color-primary)]">Sign in</Link>}
      </div>
    </div>
  );
};

export default ResetPassword;
