import { FormEvent, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '@/context/AuthContext';

export default function LoginPage() {
  const { user, login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
    } catch (err: unknown) {
      const axiosErr = err as { 
        response?: { 
          status: number; 
          data?: { message?: string } 
        };
        message?: string;
        code?: string;
      };
      
      // Handle different error scenarios
      if (axiosErr.response) {
        // Server returned an error response
        const msg = axiosErr.response.data?.message;
        switch (axiosErr.response.status) {
          case 401:
            setError(msg ?? 'Invalid email or password.');
            break;
          case 403:
            setError(msg ?? 'Access denied. Only admin accounts can log in.');
            break;
          case 422:
            setError(msg ?? 'Please enter both email and password.');
            break;
          default:
            setError(msg ?? 'Login failed. Please try again.');
        }
      } else if (axiosErr.code === 'ERR_NETWORK' || !axiosErr.response) {
        // Network error - server unreachable
        setError(
          'Cannot connect to server. Please ensure:\n' +
          '• The backend is running (npm run dev)\n' +
          '• The API URL is correct (VITE_API_BASE_URL)\n' +
          '• CORS is configured for this origin'
        );
      } else {
        setError(axiosErr.message ?? 'Login failed. Check your credentials.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-navy-950 p-4">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="card !p-8">
          <div className="mb-8 flex flex-col items-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-royal-500 to-navy-600 text-3xl shadow-glow">
              ⚽
            </div>
            <h1 className="text-2xl font-bold text-white">Kickstake Admin</h1>
            <p className="mt-1 text-sm text-slate-400">Sign in to manage the platform</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label" htmlFor="email">
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input"
                placeholder="admin@kickstake.gg"
              />
            </div>
            <div>
              <label className="label" htmlFor="password">
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input"
                placeholder="••••••••"
              />
            </div>

            {error && (
              <div className="rounded-xl border border-danger-500/30 bg-danger-500/10 px-4 py-3 text-sm text-danger-400 whitespace-pre-line">
                {error}
              </div>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full !py-3">
              {loading ? 'Signing in…' : 'Sign In'}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-500">
            Only users with the ADMIN role can access this dashboard.
          </p>
          {import.meta.env.DEV && (
            <p className="mt-2 text-center text-xs text-slate-600">
              API: {import.meta.env.VITE_API_BASE_URL || 'https://adminkickstake.onrender.com/api'}
            </p>
          )}
        </div>
      </motion.div>
    </div>
  );
}


