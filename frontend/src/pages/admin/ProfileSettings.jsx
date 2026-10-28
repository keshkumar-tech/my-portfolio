import { useEffect, useState } from 'react';
import api, { API_BASE } from '../../api/axios';
import { Save, User, Camera, Link2, BarChart3, ShieldCheck, Check } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import PasswordInput from '../../components/PasswordInput';

function SaveButton({ onClick, saved, saving }) {
  return (
    <button onClick={onClick} disabled={saving}
      className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition-colors ${
        saved ? 'bg-green-500/20 text-green-400' : 'bg-gradient-to-r from-primary to-secondary text-white'
      }`}>
      {saved ? <Check size={15} /> : <Save size={15} />}
      {saving ? 'Saving...' : saved ? 'Saved' : 'Save'}
    </button>
  );
}

function Card({ icon: Icon, title, children, onSave, saved, saving, readOnly }) {
  return (
    <div className="panel-vivid accent-a glass rounded-2xl p-6">
      <div className="flex items-center justify-between mb-5">
        <h2 className="font-bold flex items-center gap-2"><Icon size={18} className="text-accent" /> {title}</h2>
        {!readOnly && <SaveButton onClick={onSave} saved={saved} saving={saving} />}
      </div>
      {children}
    </div>
  );
}

const inputClass = "w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 outline-none focus:border-accent text-sm";
const labelClass = "text-xs text-muted mb-1.5 block";

export default function ProfileSettings() {
  const { isViewer, user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState('');
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [savedCard, setSavedCard] = useState(null);
  const [savingCard, setSavingCard] = useState(null);
  const [passwords, setPasswords] = useState({ current_password: '', new_password: '', confirm: '' });
  const [pwMsg, setPwMsg] = useState('');

  useEffect(() => {
    api.get('/profile/').then((r) => {
      const rows = Array.isArray(r.data) ? r.data : [r.data];
      // The endpoint now returns only the caller's own profile, but pick it out
      // by user id anyway: reading rows[0] blindly is what made this page bind
      // to another account's (avatar-less) profile and look like the upload had
      // silently failed. Falling back to the first row keeps the owner's
      // profile working for an authenticated-but-profile-less account.
      const mine = rows.find((p) => p && p.user === user?.id) || rows[0] || null;
      setProfile(mine);
    }).catch((err) => {
      setProfileError(err.response?.data?.detail || 'Could not load profile');
    }).finally(() => setProfileLoading(false));
  }, [user?.id]);

  if (profileLoading) return <p className="text-muted font-mono">Loading...</p>;
  if (profileError) return <p className="text-red-400 font-mono">{profileError}</p>;
  if (!profile) return <p className="text-muted font-mono">No profile found.</p>;

  const flashSaved = (card) => {
    setSavedCard(card);
    setTimeout(() => setSavedCard(null), 2000);
  };

  const set = (key, value) => setProfile({ ...profile, [key]: value });

  const savePatch = async (card, fields) => {
    setSavingCard(card);
    try {
      await api.patch(`/profile/${profile.id}/`, fields);
      flashSaved(card);
    } finally {
      setSavingCard(null);
    }
  };

  const saveAvatar = async () => {
    if (!avatarFile) return;
    setSavingCard('avatar');
    const fd = new FormData();
    fd.append('avatar', avatarFile);
    const { data } = await api.patch(`/profile/${profile.id}/`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
    setProfile(data);
    setAvatarFile(null);
    setAvatarPreview(null);
    setSavingCard(null);
    flashSaved('avatar');
  };

  const onAvatarChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const savePassword = async () => {
    setPwMsg('');
    if (passwords.new_password !== passwords.confirm) {
      setPwMsg('New password and confirmation do not match.');
      return;
    }
    setSavingCard('security');
    try {
      await api.post('/auth/change-password/', {
        current_password: passwords.current_password,
        new_password: passwords.new_password,
      });
      setPwMsg('Password updated successfully.');
      setPasswords({ current_password: '', new_password: '', confirm: '' });
      flashSaved('security');
    } catch (err) {
      setPwMsg(err.response?.data?.detail || 'Failed to update password.');
    } finally {
      setSavingCard(null);
    }
  };

  const avatarUrl = avatarPreview || (profile.avatar
    ? (profile.avatar.startsWith('http') ? profile.avatar : `${API_BASE.replace('/api', '')}${profile.avatar}`)
    : null);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Profile Settings</h1>

      <div className="grid lg:grid-cols-3 gap-6 items-start">
        {/* Right column on desktop: Profile Picture */}
        <div className="lg:order-2 lg:col-span-1">
          <Card icon={Camera} title="Profile Picture" onSave={saveAvatar} saved={savedCard === 'avatar'} saving={savingCard === 'avatar'} readOnly={isViewer}>
            <div className="flex flex-col items-center gap-4">
              <div className="w-36 h-36 rounded-full overflow-hidden bg-white/5 border-2 border-white/10 flex items-center justify-center">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <User size={48} className="text-muted" />
                )}
              </div>
              {!isViewer && (
                <label className="cursor-pointer text-xs font-mono text-accent hover:underline">
                  Choose new photo
                  <input type="file" accept="image/*" hidden onChange={onAvatarChange} />
                </label>
              )}
              {avatarFile && <p className="text-[11px] text-muted font-mono text-center">Click Save above to upload</p>}
            </div>
          </Card>
        </div>

        {/* Left column: stacked info cards */}
        <div className="lg:order-1 lg:col-span-2 space-y-6">
          <Card icon={User} title="Personal Information" readOnly={isViewer}
            onSave={() => savePatch('personal', {
              full_name: profile.full_name, tagline: profile.tagline,
              phone: profile.phone, location: profile.location,
            })}
            saved={savedCard === 'personal'} saving={savingCard === 'personal'}>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Full Name</label>
                <input className={inputClass} value={profile.full_name || ''} onChange={(e) => set('full_name', e.target.value)} />
              </div>
              <div>
                <label className={labelClass}>Tagline</label>
                <input className={inputClass} value={profile.tagline || ''} onChange={(e) => set('tagline', e.target.value)} />
              </div>
              <div>
                <label className={labelClass}>Phone</label>
                <input className={inputClass} value={profile.phone || ''} onChange={(e) => set('phone', e.target.value)} />
              </div>
              <div>
                <label className={labelClass}>Location</label>
                <input className={inputClass} value={profile.location || ''} onChange={(e) => set('location', e.target.value)} />
              </div>
            </div>
          </Card>

          <Card icon={Link2} title="Social Profiles" readOnly={isViewer}
            onSave={() => savePatch('social', { github: profile.github, linkedin: profile.linkedin })}
            saved={savedCard === 'social'} saving={savingCard === 'social'}>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>GitHub URL</label>
                <input className={inputClass} value={profile.github || ''} onChange={(e) => set('github', e.target.value)} />
              </div>
              <div>
                <label className={labelClass}>LinkedIn URL</label>
                <input className={inputClass} value={profile.linkedin || ''} onChange={(e) => set('linkedin', e.target.value)} />
              </div>
            </div>
          </Card>

          <Card icon={BarChart3} title="Homepage Stats" readOnly={isViewer}
            onSave={() => savePatch('stats', { years_experience: profile.years_experience, clients_satisfied: profile.clients_satisfied })}
            saved={savedCard === 'stats'} saving={savingCard === 'stats'}>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Years of Experience</label>
                <input type="number" className={inputClass} value={profile.years_experience || 0} onChange={(e) => set('years_experience', e.target.value)} />
              </div>
              <div>
                <label className={labelClass}>Clients Satisfied</label>
                <input type="number" className={inputClass} value={profile.clients_satisfied || 0} onChange={(e) => set('clients_satisfied', e.target.value)} />
              </div>
            </div>
          </Card>

          <Card icon={ShieldCheck} title="Security — Change Password" onSave={savePassword} readOnly={isViewer}
            saved={savedCard === 'security'} saving={savingCard === 'security'}>
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className={labelClass}>Current Password</label>
                <PasswordInput className={inputClass} value={passwords.current_password}
                  onChange={(e) => setPasswords({ ...passwords, current_password: e.target.value })} />
              </div>
              <div>
                <label className={labelClass}>New Password</label>
                <PasswordInput className={inputClass} value={passwords.new_password}
                  onChange={(e) => setPasswords({ ...passwords, new_password: e.target.value })} />
              </div>
              <div>
                <label className={labelClass}>Confirm New Password</label>
                <PasswordInput className={inputClass} value={passwords.confirm}
                  onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })} />
              </div>
            </div>
            {pwMsg && <p className={`text-xs font-mono mt-3 ${pwMsg.includes('success') ? 'text-green-400' : 'text-red-400'}`}>{pwMsg}</p>}
          </Card>
        </div>
      </div>
    </div>
  );
}