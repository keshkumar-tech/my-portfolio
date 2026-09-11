import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Reveal from '../components/Reveal';
import PasswordInput from '../components/PasswordInput';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await login(email, password);
      navigate('/admin');
    } catch (err) {
      setError(err.response?.data?.detail || 'Login failed');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <Reveal className="w-full max-w-md">
        <form onSubmit={submit} className="glass rounded-2xl p-8">
          <h1 className="text-2xl font-bold mb-1 text-center">Welcome Back</h1>
          <p className="text-muted text-sm text-center mb-6">Login to access the admin dashboard</p>

          {error && <p className="text-red-400 text-sm mb-4 text-center">{error}</p>}

          <input required type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 mb-4 outline-none focus:border-accent" />
          <PasswordInput required placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 mb-2 outline-none focus:border-accent" />

          <div className="text-right mb-6">
            <Link to="/forgot-password" className="text-accent text-sm hover:underline">Forgot Password?</Link>
          </div>

          <button type="submit" className="w-full rounded-full py-3 bg-gradient-to-r from-primary to-secondary text-white font-bold shadow-lg hover:scale-105 active:scale-95 transition-transform">
            Login
          </button>

          <p className="text-muted text-xs font-mono text-center mt-6">
            Default admin: admin@example.com / Admin@123
          </p>
        </form>
      </Reveal>
    </div>
  );
}
