
import { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

function Login() {
  const [form, setForm] = useState({
    email: '',
    password: ''
  });

  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const selectedRole = searchParams.get('role') === 'driver'
    ? 'driver'
    : 'rider';

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const user = await login(form.email, form.password);

      if (user.role === 'admin') {
        navigate('/admin');
      } else if (user.role === 'driver') {
        navigate('/driver');
      } else {
        navigate('/rider');
      }
    } catch (error) {
      setMessage(
        error.response?.data?.message || 'Login failed'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 px-4 py-10">
      <div className="w-full max-w-md">

        <div className="mb-7 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600 text-3xl shadow-lg shadow-blue-600/20">
            🚘
          </div>

          <h1 className="mt-4 text-3xl font-extrabold text-white">
            Ride<span className="text-blue-400">Now</span>
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Your journey starts here.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-slate-800 bg-slate-900 p-7 shadow-2xl sm:p-9"
        >
          <h2 className="text-2xl font-bold text-white">
            {selectedRole === 'driver' ? 'Driver Login' : 'Rider Login'}
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            {selectedRole === 'driver'
              ? 'Login to manage and accept your rides.'
              : 'Login to book your next ride with RideNow.'}
          </p>

          <div className="mt-7">
            <label className="mb-2 block text-sm font-semibold text-slate-300">
              Email Address
            </label>

            <input
              type="email"
              name="email"
              placeholder="Enter your email"
              value={form.email}
              onChange={handleChange}
              required
              autoComplete="email"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div className="mt-5">
            <label className="mb-2 block text-sm font-semibold text-slate-300">
              Password
            </label>

            <input
              type="password"
              name="password"
              placeholder="Enter your password"
              value={form.password}
              onChange={handleChange}
              required
              autoComplete="current-password"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          {message && (
            <div className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-center text-sm text-red-400">
              {message}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-7 w-full rounded-xl bg-blue-600 p-4 font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? 'Logging in...' : 'Login to RideNow →'}
          </button>

          <p className="mt-7 text-center text-sm text-slate-400">
            Don't have an account?{' '}
            <Link
              to="/register"
              className="font-bold text-blue-400 transition hover:text-blue-300"
            >
              Register Now
            </Link>
          </p>

          <p className="mt-4 text-center text-sm">
            <Link to="/" className="text-slate-400 hover:text-white">
              ← Back to Welcome Page
            </Link>
          </p>
        </form>

        <p className="mt-6 text-center text-xs text-slate-600">
          © 2026 RideNow. All rights reserved.
        </p>
      </div>
    </div>
  );
}

export default Login;
