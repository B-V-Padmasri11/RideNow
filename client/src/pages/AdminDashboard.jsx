
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../services/api.js';

function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [section, setSection] = useState('drivers');
  const [users, setUsers] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [rides, setRides] = useState([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getList = (response) => {
    const data = response.data;

    if (Array.isArray(data)) return data;
    if (Array.isArray(data.data)) return data.data;
    if (Array.isArray(data.users)) return data.users;
    if (Array.isArray(data.drivers)) return data.drivers;
    if (Array.isArray(data.rides)) return data.rides;

    return [];
  };

  const loadData = async (type) => {
    setLoading(true);
    setMessage('');

    try {
      const endpoints = {
        users: '/admin/users',
        drivers: '/admin/drivers',
        rides: '/admin/rides'
      };

      const response = await api.get(endpoints[type]);
      const list = getList(response);

      if (type === 'users') setUsers(list);
      if (type === 'drivers') setDrivers(list);
      if (type === 'rides') setRides(list);
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
        `Unable to load ${type}`
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(section);
  }, [section]);

  const handleDecision = async (driverId, decision) => {
    try {
      const response = await api.patch(
        `/admin/drivers/${driverId}/decision`,
        { decision }
      );

      setMessage(
        response.data.message ||
        `Driver ${decision}d successfully`
      );

      loadData('drivers');
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
        'Unable to update driver application'
      );
    }
  };

  const handleBlock = async (userId, blocked) => {
    try {
      const response = await api.patch(
        `/admin/users/${userId}/block`,
        { blocked }
      );

      setMessage(
        response.data.message ||
        'User status updated'
      );

      loadData('users');
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
        'Unable to update user'
      );
    }
  };

  const pendingDrivers = drivers.filter(
    (driver) => !driver.approved && !driver.rejected
  ).length;

  const activeUsers = users.filter(
    (item) => !item.blocked
  ).length;

  const completedRides = rides.filter(
    (ride) => ride.status === 'completed'
  ).length;

  const tabs = [
    { id: 'users', label: 'Manage Users', icon: '👥' },
    { id: 'drivers', label: 'Manage Drivers', icon: '🚗' },
    { id: 'rides', label: 'Manage Rides', icon: '🛣️' }
  ];

  const statusStyle = (status) => {
    const value = String(status).toLowerCase();

    if (['approved', 'completed', 'active'].includes(value)) {
      return 'bg-green-500/15 text-green-400 border-green-500/30';
    }

    if (['rejected', 'cancelled', 'blocked'].includes(value)) {
      return 'bg-red-500/15 text-red-400 border-red-500/30';
    }

    if (['pending', 'requested', 'accepted', 'started'].includes(value)) {
      return 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30';
    }

    return 'bg-slate-500/15 text-slate-300 border-slate-500/30';
  };

  const StatusBadge = ({ status }) => (
    <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold border ${statusStyle(status)}`}>
      {status}
    </span>
  );

  return (
    <div className="min-h-screen bg-slate-950 text-white p-4 md:p-8">

      {/* Header */}
      <header className="max-w-7xl mx-auto bg-gradient-to-r from-slate-900 to-blue-950 border border-blue-500/20 rounded-2xl p-5 flex flex-wrap justify-between items-center gap-4 shadow-xl">

        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-blue-400">
            RideNow Admin
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Administration Control Panel
          </p>
        </div>

        <button
          onClick={handleLogout}
          className="bg-red-600 hover:bg-red-700 px-5 py-2.5 rounded-xl font-semibold transition"
        >
          Logout
        </button>
      </header>

      <main className="max-w-7xl mx-auto mt-8">

        {/* Welcome */}
        <section className="bg-gradient-to-r from-blue-900/60 to-slate-900 border border-blue-500/20 rounded-2xl p-6 md:p-8">
          <p className="text-blue-300 text-sm font-medium">
            ADMIN CONTROL CENTER
          </p>

          <h2 className="text-3xl md:text-4xl font-bold mt-3">
            Welcome, {user?.name || 'Admin'}!
          </h2>

          <p className="text-slate-300 mt-3">
            Manage users, driver applications and ride activities from one place.
          </p>
        </section>

        {/* Summary Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-7">

          <div className="bg-slate-900 border border-blue-500/20 rounded-2xl p-5">
            <div className="flex justify-between items-center">
              <p className="text-slate-400">Registered Users</p>
              <span className="text-2xl">👥</span>
            </div>
            <h3 className="text-3xl font-bold mt-3 text-blue-400">
              {users.length}
            </h3>
            <p className="text-sm text-slate-500 mt-2">
              {activeUsers} active users
            </p>
          </div>

          <div className="bg-slate-900 border border-yellow-500/20 rounded-2xl p-5">
            <div className="flex justify-between items-center">
              <p className="text-slate-400">Driver Applications</p>
              <span className="text-2xl">🚗</span>
            </div>
            <h3 className="text-3xl font-bold mt-3 text-yellow-400">
              {drivers.length}
            </h3>
            <p className="text-sm text-slate-500 mt-2">
              {pendingDrivers} pending approval
            </p>
          </div>

          <div className="bg-slate-900 border border-green-500/20 rounded-2xl p-5">
            <div className="flex justify-between items-center">
              <p className="text-slate-400">Total Rides</p>
              <span className="text-2xl">🛣️</span>
            </div>
            <h3 className="text-3xl font-bold mt-3 text-green-400">
              {rides.length}
            </h3>
            <p className="text-sm text-slate-500 mt-2">
              {completedRides} completed rides
            </p>
          </div>

        </section>

        {/* Navigation Tabs */}
        <section className="flex flex-wrap gap-3 mt-8">

          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSection(tab.id)}
              className={`flex-1 min-w-[140px] px-5 py-4 rounded-xl font-semibold transition border ${
                section === tab.id
                  ? 'bg-blue-600 border-blue-400 text-white shadow-lg shadow-blue-900/30'
                  : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <span className="mr-2">{tab.icon}</span>
              {tab.label}
            </button>
          ))}

        </section>

        {/* Main Content */}
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 md:p-7 mt-6 shadow-xl">

          <div className="flex flex-wrap justify-between items-center gap-4">

            <div>
              <h3 className="text-xl md:text-2xl font-bold text-blue-400">
                {section === 'users' && 'Registered Users'}
                {section === 'drivers' && 'Driver Applications'}
                {section === 'rides' && 'All Rides'}
              </h3>

              <p className="text-slate-500 text-sm mt-1">
                View and manage {section}
              </p>
            </div>

            <button
              onClick={() => loadData(section)}
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-5 py-2.5 rounded-xl font-semibold transition"
            >
              {loading ? 'Loading...' : '↻ Refresh'}
            </button>

          </div>

          {message && (
            <div className="mt-5 bg-blue-500/10 border border-blue-500/30 text-blue-300 p-4 rounded-xl">
              {message}
            </div>
          )}

          {loading && (
            <div className="text-center py-10 text-slate-400">
              Loading {section}...
            </div>
          )}

          {/* Drivers */}
          {!loading && section === 'drivers' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mt-6">

              {drivers.length === 0 && (
                <p className="text-slate-400 col-span-full text-center py-10">
                  No driver applications found.
                </p>
              )}

              {drivers.map((driver) => {
                const status = driver.approved
                  ? 'Approved'
                  : driver.rejected
                    ? 'Rejected'
                    : 'Pending';

                return (
                  <div
                    key={driver._id}
                    className="bg-slate-800/80 border border-slate-700 rounded-2xl p-5 hover:border-blue-500/50 transition"
                  >

                    <div className="flex justify-between items-start gap-3">
                      <div>
                        <h4 className="text-xl font-bold">
                          {driver.name}
                        </h4>
                        <p className="text-slate-400 text-sm mt-1">
                          Driver Application
                        </p>
                      </div>

                      <StatusBadge status={status} />
                    </div>

                    <div className="space-y-2 mt-5 text-sm">
                      <p className="text-slate-300">
                        <span className="text-slate-500">Email:</span> {driver.email}
                      </p>
                      <p className="text-slate-300">
                        <span className="text-slate-500">Phone:</span> {driver.phone || 'Not provided'}
                      </p>
                      <p className="text-slate-300">
                        <span className="text-slate-500">Vehicle:</span> {driver.vehicleType || 'Not provided'}
                      </p>
                      <p className="text-slate-300">
                        <span className="text-slate-500">Vehicle Number:</span> {driver.vehicleNo || 'Not provided'}
                      </p>
                      <p className="text-slate-300">
                        <span className="text-slate-500">Licence:</span> {driver.licenceNo || 'Not provided'}
                      </p>
                    </div>

                    {!driver.approved && !driver.rejected && (
                      <div className="flex gap-3 mt-5">

                        <button
                          onClick={() => handleDecision(driver._id, 'approve')}
                          className="flex-1 bg-green-600 hover:bg-green-700 py-2.5 rounded-xl font-semibold transition"
                        >
                          ✓ Approve
                        </button>

                        <button
                          onClick={() => handleDecision(driver._id, 'reject')}
                          className="flex-1 bg-red-600 hover:bg-red-700 py-2.5 rounded-xl font-semibold transition"
                        >
                          ✕ Reject
                        </button>

                      </div>
                    )}

                  </div>
                );
              })}

            </div>
          )}

          {/* Users */}
          {!loading && section === 'users' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mt-6">

              {users.length === 0 && (
                <p className="text-slate-400 col-span-full text-center py-10">
                  No users found.
                </p>
              )}

              {users.map((item) => (
                <div
                  key={item._id}
                  className="bg-slate-800/80 border border-slate-700 rounded-2xl p-5 hover:border-blue-500/50 transition"
                >

                  <div className="flex justify-between items-start gap-3">
                    <div>
                      <h4 className="text-xl font-bold">
                        {item.name}
                      </h4>
                      <p className="text-slate-400 text-sm mt-1">
                        {item.email}
                      </p>
                    </div>

                    <StatusBadge status={item.blocked ? 'Blocked' : 'Active'} />
                  </div>

                  <div className="mt-5">
                    <p className="text-slate-400 text-sm">
                      Account Role
                    </p>
                    <p className="font-semibold mt-1 capitalize">
                      {item.role}
                    </p>
                  </div>

                  <button
                    onClick={() => handleBlock(item._id, !item.blocked)}
                    className={`mt-5 w-full py-2.5 rounded-xl font-semibold transition ${
                      item.blocked
                        ? 'bg-green-600 hover:bg-green-700'
                        : 'bg-red-600 hover:bg-red-700'
                    }`}
                  >
                    {item.blocked ? 'Unblock User' : 'Block User'}
                  </button>

                </div>
              ))}

            </div>
          )}

          {/* Rides */}
          {!loading && section === 'rides' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mt-6">

              {rides.length === 0 && (
                <p className="text-slate-400 col-span-full text-center py-10">
                  No rides found.
                </p>
              )}

              {rides.map((ride) => (
                <div
                  key={ride._id}
                  className="bg-slate-800/80 border border-slate-700 rounded-2xl p-5 hover:border-blue-500/50 transition"
                >

                  <div className="flex justify-between items-start gap-3">
                    <h4 className="font-bold text-lg">
                      Ride Details
                    </h4>

                    <StatusBadge status={ride.status || 'Unknown'} />
                  </div>

                  <p className="text-slate-500 text-xs mt-3 break-all">
                    Ride ID: {ride._id}
                  </p>

                  <div className="mt-5 space-y-4">

                    <div className="flex gap-3">
                      <span>🟢</span>
                      <div>
                        <p className="text-slate-500 text-xs">Pickup Location</p>
                        <p className="text-slate-200">{ride.pickup}</p>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <span>🔴</span>
                      <div>
                        <p className="text-slate-500 text-xs">Drop Location</p>
                        <p className="text-slate-200">{ride.drop}</p>
                      </div>
                    </div>

                  </div>

                  <div className="grid grid-cols-2 gap-4 mt-5 pt-4 border-t border-slate-700">

                    <div>
                      <p className="text-slate-500 text-xs">Vehicle</p>
                      <p className="font-semibold mt-1">
                        {ride.vehicleType || 'N/A'}
                      </p>
                    </div>

                    <div>
                      <p className="text-slate-500 text-xs">Fare</p>
                      <p className="font-bold text-green-400 mt-1">
                        ₹{ride.fare ?? 'N/A'}
                      </p>
                    </div>

                  </div>

                </div>
              ))}

            </div>
          )}

        </section>

        {/* Admin Account */}
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 mt-6 mb-8">

          <div className="flex items-center gap-3">
            <div className="bg-blue-600/20 p-3 rounded-xl text-2xl">
              🛡️
            </div>

            <div>
              <h3 className="font-bold text-lg">
                Admin Account
              </h3>
              <p className="text-slate-400 text-sm">
                {user?.email}
              </p>
            </div>
          </div>

        </section>

      </main>
    </div>
  );
}

export default AdminDashboard;
