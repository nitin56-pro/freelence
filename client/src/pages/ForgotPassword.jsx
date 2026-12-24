import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import Brand from '../components/Brand';
import Button from '../components/Button';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage('');
    setError('');
    try {
      const response = await api.post('/auth/forgot-password', { email });
      setMessage(response.data.message);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to request password recovery');
    } finally {
      setLoading(false);
    }
  };

  return (
  <div className="app-muted flex min-h-[calc(100vh-64px)] items-center justify-center px-4 py-12">
    <div className="app-card w-full max-w-md p-8 text-center">
      <Brand className="justify-center mb-6" />
      <h1 className="text-3xl font-extrabold">Password recovery</h1>
      <p className="mt-3 text-sm leading-6 text-muted-market">Enter your account email. The response does not reveal whether an account exists.</p>
      <form onSubmit={submit} className="mt-6 text-left">
        <label htmlFor="recovery-email" className="text-xs font-bold uppercase tracking-[0.12em] text-muted-market">Email address</label>
        <input id="recovery-email" type="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} className="app-input mt-2" />
        {message && <p className="mt-3 text-sm text-[var(--color-primary)]" role="status">{message}</p>}
        {error && <p className="mt-3 text-sm text-[var(--color-danger)]" role="alert">{error}</p>}
        <Button type="submit" size="lg" disabled={loading} className="mt-4 w-full">
          {loading ? 'Sending…' : 'Request recovery'}
        </Button>
      </form>
      <Link to="/login" className="mt-4 block">
        <Button size="lg" className="w-full">Back to sign in</Button>
      </Link>
    </div>
  </div>
  );
};

export default ForgotPassword;
