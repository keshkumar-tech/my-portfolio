import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Reveal from '../components/Reveal';
import PasswordInput from '../components/PasswordInput';
import api from '../api/axios';

export default function ForgotPassword() {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');
  const navigate = useNavigate();

  const requestCode = async (e) => {
    e.preventDefault();
    setMsg('');
    try {
      await api.post('/auth/forgot-password/', { email });
      setStep(2);
      setMsg('Verification code sent to your email (check server console in dev mode).');
    } catch (err) {
      setMsg(err.response?.data?.detail || 'Something went wrong');
    }
  };

  const resetPassword = async (e) => {
    e.preventDefault();
    setMsg('');
    try {
      await api.post('/auth/reset-password/', { email, code, new_password: password });
      setMsg('Password reset successful! Redirecting to login...');
      setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      setMsg(err.response?.data?.detail || 'Invalid code');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <Reveal className="w-full max-w-md">
        <div className="glass rounded-2xl p-8">
          <h1 className="text-2xl font-bold mb-1 text-center">Reset Password</h1>
          <p className="text-muted text-sm text-center mb-6">
            {step === 1 ? "We'll email you a verification code" : 'Enter the code and your new password'}
          </p>

          {msg && <p className="text-accent text-sm mb-4 text-center">{msg}</p>}

          {step === 1 ? (
            <form onSubmit={requestCode}>
              <input required type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 mb-4 outline-none focus:border-accent" />
              <button type="submit" className="w-full rounded-full py-3 bg-gradient-to-r from-primary to-secondary text-white font-bold shadow-lg hover:scale-105 active:scale-95 transition-transform">
                Send Verification Code
              </button>
            </form>
          ) : (
            <form onSubmit={resetPassword}>
              <input required placeholder="Verification Code" value={code} onChange={(e) => setCode(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 mb-4 outline-none focus:border-accent" />
              <PasswordInput required placeholder="New Password" value={password} onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 mb-4 outline-none focus:border-accent" />
              <button type="submit" className="w-full rounded-full py-3 bg-gradient-to-r from-primary to-secondary text-white font-bold shadow-lg hover:scale-105 active:scale-95 transition-transform">
                Reset Password
              </button>
            </form>
          )}
        </div>
      </Reveal>
    </div>
  );
}
