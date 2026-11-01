import React, { useState } from 'react';
import { login, register, setToken } from '../services/api';

interface AuthScreenProps {
  onAuthenticated: (email: string) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onAuthenticated }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      const trimmed = email.trim().toLowerCase();
      const result = mode === 'login'
        ? await login(trimmed, password)
        : await register(trimmed, password);
      setToken(result.token);
      onAuthenticated(result.user.email);
    } catch (err: any) {
      setError(err?.message || 'Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-paper)] flex items-center justify-center p-4">
      <div className="bg-[var(--surface-paper)] p-8 border border-[var(--border-paper)] rounded max-w-md w-full shadow-lg">
        <h1 className="font-mono text-2xl font-bold italic mb-1">Archive</h1>
        <p className="text-[var(--text-secondary)] text-sm mb-6">
          {mode === 'login'
            ? 'Sign in to access your personal archive.'
            : 'Create a new account to start your archive.'}
        </p>

        {error && (
          <div className="mb-4 p-3 bg-[var(--danger-rust)]/10 border border-[var(--danger-rust)] rounded text-xs font-mono text-[var(--danger-rust)]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-mono text-[var(--text-secondary)] uppercase tracking-wider mb-1">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full anchor-input p-3"
            />
          </div>
          <div>
            <label className="block text-xs font-mono text-[var(--text-secondary)] uppercase tracking-wider mb-1">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full anchor-input p-3"
            />
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 bg-[var(--accent-olive)] text-[#111316] font-mono rounded disabled:opacity-50"
          >
            {isSubmitting ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm font-mono text-[var(--text-secondary)]">
          {mode === 'login' ? (
            <>
              Don't have an account?{' '}
              <button
                type="button"
                onClick={() => { setMode('register'); setError(''); }}
                className="text-[var(--accent-olive)] underline underline-offset-2 cursor-pointer"
              >
                Register
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => { setMode('login'); setError(''); }}
                className="text-[var(--accent-olive)] underline underline-offset-2 cursor-pointer"
              >
                Sign In
              </button>
            </>
          )}
        </p>
      </div>
    </div>
  );
};
