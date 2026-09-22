import { useEffect, useState } from 'react';
import api from '../../api/axios';
import { Plus, Trash2, Shield, Eye, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import PasswordInput from '../../components/PasswordInput';

export default function ManageAccess() {
  const [team, setTeam] = useState([]);
  const [modal, setModal] = useState(false);
  const [error, setError] = useState('');
  const { user, isViewer } = useAuth();

  const load = () => api.get('/team/').then((r) => setTeam(r.data)).catch(() => {});
  useEffect(() => { load(); }, []);

  const remove = async (userId) => {
    if (!confirm('Remove this account? They will no longer be able to log in.')) return;
    await api.delete(`/team/${userId}/`);
    load();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <h1 className="text-2xl font-bold">Manage Access</h1>
        {!isViewer && (
          <button onClick={() => { setModal(true); setError(''); }}
            className="flex items-center gap-2 btn-primary-vivid accent-a rounded-full px-4 py-2 text-white text-sm font-bold">
            <Plus size={16} /> Add Account
          </button>
        )}
      </div>
      <p className="text-muted text-sm mb-6">
        Create a <strong className="text-light/80">Viewer</strong> login to share your portfolio dashboard with a
        client — they'll see everything you see, but can't add, edit, delete, or upload anything.
      </p>

      <div className="space-y-3">
        {team.map((t) => (
          <div key={t.user_id} className="panel-vivid accent-a glass rounded-xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              {t.role === 'admin' ? <Shield size={18} className="text-accent" /> : <Eye size={18} className="text-light/50" />}
              <div>
                <p className="font-semibold">{t.full_name || t.email}</p>
                <p className="text-muted text-xs font-mono">{t.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <span className={`text-xs font-mono uppercase px-2.5 py-1 rounded-full ${t.role === 'admin' ? 'bg-accent/15 text-accent' : 'bg-white/5 text-light/60'}`}>
                {t.role}
              </span>
              {!isViewer && t.user_id !== user?.id && (
                <button onClick={() => remove(t.user_id)} className="icon-action icon-action-danger text-light/50"><Trash2 size={16} /></button>
              )}
            </div>
          </div>
        ))}
      </div>

      {modal && !isViewer && <AddAccountModal onClose={() => setModal(false)} onCreated={load} error={error} setError={setError} />}
    </div>
  );
}

function AddAccountModal({ onClose, onCreated, error, setError }) {
  const [form, setForm] = useState({ email: '', password: '', full_name: '', role: 'viewer' });
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    setSaving(true);
    setError('');
    try {
      await api.post('/team/', form);
      onCreated();
      onClose();
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not create account');
    }
    setSaving(false);
  };

  return (
    <div className="scrim-in fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-6">
      <div className="modal-vivid panel-vivid accent-b glass rounded-2xl p-8 max-w-md w-full relative">
        <button onClick={onClose} className="absolute top-4 right-4"><X /></button>
        <h2 className="text-xl font-bold mb-4">Add Account</h2>
        {error && <p className="text-red-400 text-sm mb-3">{error}</p>}
        <div className="space-y-3">
          <input placeholder="Full Name (optional)" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 outline-none focus:border-accent" />
          <input type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 outline-none focus:border-accent" />
          <PasswordInput placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 outline-none focus:border-accent" />
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}
            style={{ colorScheme: 'dark' }}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 outline-none text-light">
            <option value="viewer" style={{ backgroundColor: '#161625', color: '#F5F5F7' }}>Viewer (read-only — for clients)</option>
            <option value="admin" style={{ backgroundColor: '#161625', color: '#F5F5F7' }}>Admin (full access)</option>
          </select>
          <button onClick={submit} disabled={saving}
            className="btn-primary-vivid accent-a w-full rounded-full py-3 text-white font-bold mt-2 disabled:opacity-50">
            {saving ? 'Creating...' : 'Create Account'}
          </button>
        </div>
      </div>
    </div>
  );
}