
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../services/api.js';

function Profile() {
  const { user, logout, updateUser } = useAuth();

  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    name: '',
    phone: ''
  });

  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    console.log('EDITING STATE:', editing);
  }, [editing]);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const response = await api.get('/auth/me');

      const data = response.data.data;

      setProfile(data);
      setForm({
        name: data.name || '',
        phone: data.phone || ''
      });
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to load profile.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = () => {
    console.log('EDIT CLICKED');

    setForm({
      name: profile?.name || '',
      phone: profile?.phone || ''
    });

    setMessage('');
    setError('');
    setEditing(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  const handleCancel = () => {
    setForm({
      name: profile?.name || '',
      phone: profile?.phone || ''
    });

    setEditing(false);
    setMessage('');
    setError('');
  };

  const handleSave = async (e) => {
    e.preventDefault();

    if (!form.name.trim()) {
      setError('Please enter your full name.');
      return;
    }

    if (!/^[0-9]{10}$/.test(form.phone)) {
      setError('Enter a valid 10-digit phone number.');
      return;
    }

    try {
      setSaving(true);
      setError('');
      setMessage('');

      const response = await api.put('/auth/me', {
        name: form.name.trim(),
        phone: form.phone
      });

      const updatedProfile = response.data.data;

      setProfile(updatedProfile);
      setForm({
        name: updatedProfile.name || '',
        phone: updatedProfile.phone || ''
      });

      updateUser?.(updatedProfile);

      setEditing(false);
      setMessage('Profile updated successfully!');
    } catch (err) {
      setError(
        err.response?.data?.message || 'Profile update failed.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
        Loading Profile...
      </div>
    );
  }

  const inputStyle = {
    width: '100%',
    padding: '12px',
    marginTop: '8px',
    borderRadius: '10px',
    border: '1px solid #475569',
    background: editing ? '#ffffff' : '#1e293b',
    color: editing ? '#0f172a' : '#ffffff',
    outline: 'none'
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6">
      <div className="max-w-3xl mx-auto">

        <div className="mb-8">
          <h1 className="text-3xl font-bold">My Profile</h1>
          <p className="text-slate-400 mt-2">
            Manage your RideNow account details
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">

          <div className="flex justify-between items-center mb-6">
            <span className="bg-blue-600/20 text-blue-300 px-4 py-2 rounded-full text-sm font-semibold uppercase">
              {profile?.role || user?.role || 'RIDER'}
            </span>

            <span className="text-sm text-slate-300">
              Current Mode: {editing ? 'EDIT MODE' : 'VIEW MODE'}
            </span>
          </div>

          {message && (
            <p className="bg-green-900/40 text-green-300 p-3 rounded-lg mb-4">
              {message}
            </p>
          )}

          {error && (
            <p className="bg-red-900/40 text-red-300 p-3 rounded-lg mb-4">
              {error}
            </p>
          )}

          <form onSubmit={handleSave}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

              <div>
                <label className="text-slate-300">Full Name</label>
                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  readOnly={!editing}
                  style={inputStyle}
                />
              </div>

              <div>
                <label className="text-slate-300">Email Address</label>
                <input
                  type="email"
                  value={profile?.email || ''}
                  readOnly
                  style={inputStyle}
                />
                <p className="text-xs text-slate-400 mt-2">
                  Email address cannot be changed here.
                </p>
              </div>

              <div>
                <label className="text-slate-300">Phone Number</label>
                <input
                  type="tel"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  readOnly={!editing}
                  maxLength="10"
                  style={inputStyle}
                />
              </div>

              <div>
                <label className="text-slate-300">Account Role</label>
                <input
                  type="text"
                  value={profile?.role || ''}
                  readOnly
                  style={inputStyle}
                />
              </div>

              <div>
                <label className="text-slate-300">Member Since</label>
                <input
                  type="text"
                  value={
                    profile?.createdAt
                      ? new Date(profile.createdAt).toLocaleDateString()
                      : 'Not available'
                  }
                  readOnly
                  style={inputStyle}
                />
              </div>

            </div>

            <div className="flex flex-wrap gap-3 mt-8">

              {!editing ? (
                <button
                  type="button"
                  onClick={handleEdit}
                  className="bg-blue-600 hover:bg-blue-700 px-6 py-3 rounded-xl font-semibold"
                >
                  Edit Profile
                </button>
              ) : (
                <>
                  <button
                    type="submit"
                    disabled={saving}
                    className="bg-green-600 hover:bg-green-700 disabled:opacity-50 px-6 py-3 rounded-xl font-semibold"
                  >
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>

                  <button
                    type="button"
                    onClick={handleCancel}
                    className="bg-slate-700 hover:bg-slate-600 px-6 py-3 rounded-xl font-semibold"
                  >
                    Cancel
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={logout}
                className="bg-red-600 hover:bg-red-700 px-6 py-3 rounded-xl font-semibold"
              >
                Logout
              </button>

            </div>
          </form>
        </div>

        <Link
          to="/rider"
          className="inline-block mt-6 text-blue-400 hover:text-blue-300"
        >
          ← Back to Dashboard
        </Link>

      </div>
    </div>
  );
}

export default Profile;
