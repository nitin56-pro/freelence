import { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContextValue';
import { FaLock, FaEnvelope } from 'react-icons/fa';
import Brand from '../components/Brand';
import Button from '../components/Button';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [mfaRequired, setMfaRequired] = useState(false);
  const [mfaToken, setMfaToken] = useState('');

  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    const result = await login(email, password, mfaToken || undefined);
    if (result.success) {
      navigate('/dashboard');
    } else if (result.mfaRequired) {
      setMfaRequired(true);
    }
    setIsLoading(false);
  };

  return (
    <div className="min-h-[calc(100vh-64px)] flex items-center justify-center app-muted py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full app-card p-8 sm:p-10">
        <div className="text-center mb-8">
          <Brand className="justify-center mb-6" />
          <h1 className="text-3xl font-extrabold">Welcome back</h1>
          <p className="text-muted-market text-sm mt-2">Access your projects, proposals, and contracts.</p>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <FaEnvelope className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
              <input
                type="email"
                required
                className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white transition"
                placeholder="you@domain.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-1.5">
              Password
            </label>
            <div className="relative">
              <FaLock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
              <input
                type="password"
                required
                className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white transition"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          {mfaRequired && (
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-1.5">
                MFA code
              </label>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                pattern="[0-9]{6}"
                maxLength={6}
                className="app-input"
                placeholder="123456"
                value={mfaToken}
                onChange={(event) => setMfaToken(event.target.value.replace(/\D/g, '').slice(0, 6))}
              />
            </div>
          )}

          <div className="pt-2">
            <Button type="submit" size="lg" disabled={isLoading} className="w-full">
              {isLoading ? 'Signing In...' : 'Sign In'}
            </Button>
          </div>
        </form>

        <div className="mt-4 text-center">
          <Link to="/forgot-password" className="text-xs font-bold text-[var(--color-primary)]">
            Forgot password?
          </Link>
        </div>

        <div className="mt-6 text-center text-xs text-gray-600 pt-4 border-t border-gray-100">
          <span>Don't have an account? </span>
          <Link to="/register" className="font-bold text-blue-600 hover:text-blue-700">
            Create an account
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
