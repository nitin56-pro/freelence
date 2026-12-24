import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import api from '../utils/api';
import Brand from '../components/Brand';
import Button from '../components/Button';

const VerifyEmail = () => {
  const [searchParams] = useSearchParams();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const tokenMissing = !searchParams.get('token');
  useEffect(() => {
    let active = true;
    const token = searchParams.get('token');
    if (!token) return () => {};
    api.get(`/auth/verify-email/${encodeURIComponent(token)}`)
      .then((response) => {
        if (active) setMessage(response.data.message);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Unable to verify email');
      });
    return () => {
      active = false;
    };
  }, [searchParams]);

  return (
    <div className="app-muted flex min-h-[calc(100vh-64px)] items-center justify-center px-4 py-12">
      <div className="app-card w-full max-w-md p-8 text-center">
        <Brand className="justify-center mb-6" />
        <h1 className="text-3xl font-extrabold">Email verification</h1>
        {message && <p className="mt-4 text-sm text-[var(--color-primary)]" role="status">{message}</p>}
        {(tokenMissing || error) && (
          <p className="mt-4 text-sm text-[var(--color-danger)]" role="alert">
            {tokenMissing ? 'Verification token is missing' : error}
          </p>
        )}
        <Link to="/profile" className="mt-6 block"><Button size="lg" className="w-full">Continue</Button></Link>
      </div>
    </div>
  );
};

export default VerifyEmail;
