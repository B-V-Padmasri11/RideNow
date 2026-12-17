
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../services/api.js';
import {
  getFCMToken,
  listenForMessages
} from '../firebase/firebase.js';

function DriverDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [rides, setRides] = useState([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sharing, setSharing] = useState(false);
  const [updatingRide, setUpdatingRide] = useState(false);
  const [enablingNotifications, setEnablingNotifications] = useState(false);

  const [form, setForm] = useState({
    name: '',
    phone: '',
    vehicleNo: '',
    vehicleModel: ''
  });

  const cardClass =
    'bg-slate-900/70 border border-slate-700 rounded-2xl p-6 shadow-lg transition duration-300 hover:border-blue-500';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const enableNotifications = async () => {
    if (enablingNotifications) return;

    setEnablingNotifications(true);
    setMessage('Requesting notification permission...');

    try {
      if (!('Notification' in window)) {
        setMessage('This browser does not support notifications.');
        return;
      }

      if (!('serviceWorker' in navigator)) {
        setMessage('Service workers are not supported by this browser.');
        return;
      }

      const token = await getFCMToken();

      if (!token) {
        setMessage(
          'Notification permission denied or token generation failed. Check browser settings and try again.'
        );
        return;
      }

      const response = await api.post('/drivers/fcm-token', {
        token
      });

      setMessage(
        response.data.message ||
        'Notifications enabled successfully!'
      );
    } catch (error) {
      console.error('Notification setup error:', error);

      setMessage(
        error.response?.data?.message ||
        'Unable to enable notifications. Please try again.'
      );
    } finally {
      setEnablingNotifications(false);
    }
  };

  const loadProfile = useCallback(async () => {
    try {
      const response = await api.get('/drivers/profile');
      const driver = response.data.data;

      setProfile(driver);

      setForm({
        name: driver.name || '',
        phone: driver.phone || '',
        vehicleNo: driver.vehicleNo || '',
        vehicleModel: driver.vehicleModel || ''
      });
    } catch (error) {
      setMessage(
        error.response?.data?.message || 'Unable to load profile'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const loadRides = useCallback(async () => {
    try {
      const response = await api.get('/rides');
      const data = response.data.data;

      setRides(Array.isArray(data) ? data : []);
    } catch (error) {
      setMessage(
        error.response?.data?.message || 'Unable to load rides'
      );
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    if (
      !('Notification' in window) ||
      Notification.permission !== 'granted'
    ) {
      return;
    }

    let unsubscribe;

    try {
      unsubscribe = listenForMessages(async (payload) => {
        console.log('Foreground notification received:', payload);

        const title =
          payload.data?.title ||
          payload.notification?.title ||
          'RideNow';

        const options = {
          body:
            payload.data?.body ||
            payload.notification?.body ||
            'You have a new RideNow update.',
          icon: '/favicon.ico',
          data: payload.data || {}
        };

        try {
          const registration = await navigator.serviceWorker.ready;
          await registration.showNotification(title, options);
        } catch (error) {
          console.error('Unable to display notification:', error);
        }

        setMessage(`${title}: ${options.body}`);
        loadRides();
      });
    } catch (error) {
      console.error('Foreground listener error:', error);
    }

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [loadRides]);

  useEffect(() => {
    if (!profile?.approved) return;

    loadRides();

    const interval = setInterval(() => {
      loadRides();
    }, 5000);

    return () => clearInterval(interval);
  }, [profile?.approved, profile?.isOnline, loadRides]);

  const updateProfile = async (e) => {
    e.preventDefault();

    try {
      const response = await api.put('/drivers/profile', form);

      setProfile(response.data.data);

      setMessage(
        response.data.message || 'Profile updated successfully'
      );
    } catch (error) {
      setMessage(
        error.response?.data?.message || 'Profile update failed'
      );
    }
  };

  const toggleAvailability = async () => {
    try {
      const response = await api.patch('/drivers/availability', {
        isOnline: !profile.isOnline
      });

      setProfile((previous) => ({
        ...previous,
        isOnline: response.data.data.isOnline
      }));

      setMessage(
        response.data.message || 'Availability updated'
      );

      await loadRides();
    } catch (error) {
      setMessage(
        error.response?.data?.message || 'Availability update failed'
      );
    }
  };

  const acceptRide = async (rideId) => {
    setUpdatingRide(true);
    setMessage('');

    try {
      const response = await api.patch(`/rides/${rideId}`, {
        status: 'accepted'
      });

      setMessage(
        response.data.message || 'Ride accepted successfully'
      );

      await loadRides();
    } catch (error) {
      setMessage(
        error.response?.data?.message || 'Unable to accept ride'
      );
    } finally {
      setUpdatingRide(false);
    }
  };

  const updateRideStatus = async (rideId, status) => {
    setUpdatingRide(true);
    setMessage('');

    try {
      const response = await api.patch(`/rides/${rideId}`, {
        status
      });

      setMessage(
        response.data.message ||
          (status === 'started'
            ? 'Ride started successfully!'
            : 'Ride completed successfully!')
      );

      await loadRides();
    } catch (error) {
      setMessage(
        error.response?.data?.message || 'Unable to update ride status'
      );
    } finally {
      setUpdatingRide(false);
    }
  };

  const updateLocation = () => {
    if (!navigator.geolocation) {
      setMessage('Geolocation is not supported by this browser');
      return;
    }

    setSharing(true);
    setMessage('Getting your location...');

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const response = await api.patch('/drivers/location', {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });

          setMessage(
            response.data.message || 'Location updated successfully'
          );

          await loadRides();
        } catch (error) {
          setMessage(
            error.response?.data?.message || 'Location update failed'
          );
        } finally {
          setSharing(false);
        }
      },
      (error) => {
        setSharing(false);

        setMessage(
          error.code === 1
            ? 'Location permission denied. Allow location access in browser settings.'
            : 'Unable to get location. Please try again.'
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 15000
      }
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        <p className="text-blue-400 text-xl font-semibold">
          Loading Driver Dashboard...
        </p>
      </div>
    );
  }

  const availableRides = rides.filter(
    (ride) => ride.status === 'requested'
  );

  const activeRides = rides.filter(
    (ride) =>
      ride.status === 'accepted' ||
      ride.status === 'started'
  );

  const completedRides = rides.filter(
    (ride) => ride.status === 'completed'
  );

  return (
    <div className="min-h-screen bg-slate-950 text-white">

      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-slate-800 bg-slate-950/95 backdrop-blur">
        <div className="max-w-7xl mx-auto px-5 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-extrabold text-blue-400">
              RideNow
            </h1>
            <p className="text-xs text-slate-400">
              Driver Partner Dashboard
            </p>
          </div>

          <button
            onClick={handleLogout}
            className="bg-red-600 hover:bg-red-700 px-5 py-2.5 rounded-xl font-semibold transition"
          >
            Logout
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-5 py-8">

        {/* Welcome */}
        <section className="rounded-3xl p-7 md:p-10 bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 border border-blue-900/50 shadow-xl">
          <p className="text-blue-300 font-semibold text-sm uppercase tracking-widest">
            Driver Dashboard
          </p>

          <h2 className="text-3xl md:text-4xl font-extrabold mt-3">
            Welcome, {profile?.name || user?.name}!
          </h2>

          <p className="text-slate-300 mt-3">
            Manage your rides, availability and driver profile in one place.
          </p>

          {profile?.approved && (
            <div className="mt-5">
              <span className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold ${
                profile.isOnline
                  ? 'bg-green-900/60 text-green-300 border border-green-700'
                  : 'bg-yellow-900/50 text-yellow-300 border border-yellow-700'
              }`}>
                ● {profile.isOnline ? 'You are Online' : 'You are Offline'}
              </span>
            </div>
          )}
        </section>

        {/* Message */}
        {message && (
          <div className="mt-6 p-4 rounded-xl border border-blue-800 bg-blue-950/40 text-blue-200">
            {message}
          </div>
        )}

        {/* Approval */}
        {!profile?.approved && (
          <section className="mt-8 bg-yellow-950/30 border border-yellow-700 rounded-2xl p-7">
            <div className="text-4xl">⏳</div>

            <h3 className="text-2xl font-bold text-yellow-400 mt-3">
              Waiting for Admin Approval
            </h3>

            <p className="text-slate-300 mt-2">
              Your driver application is not approved yet. You can access driver features after admin approval.
            </p>
          </section>
        )}

        {profile?.approved && (
          <>
            {/* Summary Cards */}
            <section className="grid grid-cols-1 sm:grid-cols-3 gap-5 mt-8">

              <div className={cardClass}>
                <div className="text-4xl">📥</div>
                <p className="text-slate-400 mt-4">
                  Available Requests
                </p>
                <h3 className="text-3xl font-extrabold text-blue-400 mt-1">
                  {availableRides.length}
                </h3>
              </div>

              <div className={cardClass}>
                <div className="text-4xl">🚘</div>
                <p className="text-slate-400 mt-4">
                  Active Rides
                </p>
                <h3 className="text-3xl font-extrabold text-yellow-400 mt-1">
                  {activeRides.length}
                </h3>
              </div>

              <div className={cardClass}>
                <div className="text-4xl">✓</div>
                <p className="text-slate-400 mt-4">
                  Completed Rides
                </p>
                <h3 className="text-3xl font-extrabold text-green-400 mt-1">
                  {completedRides.length}
                </h3>
              </div>

            </section>

            {/* Main Controls */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">

              {/* Profile */}
              <div className={cardClass}>
                <div className="flex items-center gap-3 mb-5">
                  <span className="text-3xl">👤</span>
                  <h3 className="text-xl font-bold text-blue-400">
                    Driver Profile
                  </h3>
                </div>

                <form onSubmit={updateProfile} className="space-y-4">
                  <div>
                    <label className="block text-sm text-slate-400 mb-2">
                      Full Name
                    </label>
                    <input
                      className="w-full p-3 rounded-xl bg-slate-800 border border-slate-700 focus:border-blue-500 outline-none"
                      placeholder="Name"
                      value={form.name}
                      onChange={(e) =>
                        setForm({ ...form, name: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-slate-400 mb-2">
                      Phone Number
                    </label>
                    <input
                      className="w-full p-3 rounded-xl bg-slate-800 border border-slate-700 focus:border-blue-500 outline-none"
                      placeholder="Phone"
                      value={form.phone}
                      onChange={(e) =>
                        setForm({ ...form, phone: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-slate-400 mb-2">
                      Vehicle Number
                    </label>
                    <input
                      className="w-full p-3 rounded-xl bg-slate-800 border border-slate-700 focus:border-blue-500 outline-none"
                      placeholder="Vehicle Number"
                      value={form.vehicleNo}
                      onChange={(e) =>
                        setForm({ ...form, vehicleNo: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-slate-400 mb-2">
                      Vehicle Model
                    </label>
                    <input
                      className="w-full p-3 rounded-xl bg-slate-800 border border-slate-700 focus:border-blue-500 outline-none"
                      placeholder="Vehicle Model"
                      value={form.vehicleModel}
                      onChange={(e) =>
                        setForm({ ...form, vehicleModel: e.target.value })
                      }
                    />
                  </div>

                  <button className="w-full bg-blue-600 hover:bg-blue-700 p-3 rounded-xl font-bold transition">
                    Update Profile
                  </button>
                </form>
              </div>

              {/* Availability */}
              <div className={cardClass}>
                <div className="flex items-center gap-3">
                  <span className="text-3xl">🟢</span>
                  <h3 className="text-xl font-bold text-blue-400">
                    Availability
                  </h3>
                </div>

                <p className="text-slate-400 mt-5">
                  Your current status
                </p>

                <p className={`text-2xl font-extrabold mt-2 ${
                  profile.isOnline ? 'text-green-400' : 'text-yellow-400'
                }`}>
                  {profile.isOnline ? 'ONLINE' : 'OFFLINE'}
                </p>

                <button
                  onClick={toggleAvailability}
                  className={`w-full mt-5 p-3 rounded-xl font-bold transition ${
                    profile.isOnline
                      ? 'bg-red-600 hover:bg-red-700'
                      : 'bg-green-600 hover:bg-green-700'
                  }`}
                >
                  {profile.isOnline ? 'Go Offline' : 'Go Online'}
                </button>

                <div className="border-t border-slate-700 mt-7 pt-6">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">🔔</span>
                    <h3 className="text-lg font-bold text-blue-400">
                      Push Notifications
                    </h3>
                  </div>

                  <p className="text-slate-400 text-sm mt-3">
                    Receive new ride requests and cancellation alerts.
                  </p>

                  <button
                    onClick={enableNotifications}
                    disabled={enablingNotifications}
                    className="w-full mt-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 p-3 rounded-xl font-bold transition"
                  >
                    {enablingNotifications
                      ? 'Enabling...'
                      : 'Enable Notifications'}
                  </button>
                </div>
              </div>

            </section>

            {/* Ride Requests */}
            <section className={`${cardClass} mt-8`}>
              <div className="flex flex-wrap justify-between items-center gap-3">
                <div>
                  <h3 className="text-2xl font-bold text-blue-400">
                    📥 Ride Requests
                  </h3>
                  <p className="text-slate-400 text-sm mt-1">
                    New ride requests from nearby riders.
                  </p>
                </div>

                <button
                  onClick={loadRides}
                  className="bg-blue-600 hover:bg-blue-700 px-5 py-2.5 rounded-xl font-semibold"
                >
                  Refresh
                </button>
              </div>

              <p className="text-slate-500 text-xs mt-3">
                Requests refresh automatically every 5 seconds.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-6">
                {availableRides.length === 0 && (
                  <p className="text-slate-400 md:col-span-2 bg-slate-800 p-6 rounded-xl text-center">
                    No available ride requests right now.
                  </p>
                )}

                {availableRides.map((ride) => (
                  <div
                    key={ride._id}
                    className="bg-slate-800 border border-slate-700 p-5 rounded-2xl"
                  >
                    <div className="flex justify-between items-center gap-2">
                      <span className="text-blue-300 font-bold">
                        New Request
                      </span>
                      <span className="text-xs bg-yellow-900/50 text-yellow-300 px-3 py-1 rounded-full">
                        Requested
                      </span>
                    </div>

                    <div className="mt-5 space-y-3">
                      <p>
                        <span className="text-slate-400">Pickup: </span>
                        {ride.pickup}
                      </p>

                      <p>
                        <span className="text-slate-400">Destination: </span>
                        {ride.drop}
                      </p>

                      <p>
                        <span className="text-slate-400">Vehicle: </span>
                        {ride.vehicleType}
                      </p>

                      <p>
                        <span className="text-slate-400">Distance: </span>
                        {ride.km} KM
                      </p>

                      <p className="text-green-400 text-xl font-extrabold">
                        ₹{ride.fare}
                      </p>
                    </div>

                    <button
                      onClick={() => acceptRide(ride._id)}
                      disabled={updatingRide}
                      className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50 px-4 py-3 rounded-xl mt-5 font-bold transition"
                    >
                      {updatingRide ? 'Please wait...' : 'Accept Ride'}
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* Active Rides */}
            <section className={`${cardClass} mt-8`}>
              <div className="flex items-center gap-3">
                <span className="text-3xl">🚘</span>
                <h3 className="text-2xl font-bold text-blue-400">
                  My Active Rides
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-6">
                {activeRides.length === 0 && (
                  <p className="text-slate-400 md:col-span-2 bg-slate-800 p-6 rounded-xl text-center">
                    No active rides.
                  </p>
                )}

                {activeRides.map((ride) => (
                  <div
                    key={ride._id}
                    className="bg-slate-800 border border-slate-700 p-5 rounded-2xl"
                  >
                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                      ride.status === 'started'
                        ? 'bg-green-900/50 text-green-300'
                        : 'bg-blue-900/50 text-blue-300'
                    }`}>
                      {ride.status.toUpperCase()}
                    </span>

                    <div className="mt-4 space-y-2">
                      <p>
                        <span className="text-slate-400">Pickup: </span>
                        {ride.pickup}
                      </p>

                      <p>
                        <span className="text-slate-400">Destination: </span>
                        {ride.drop}
                      </p>

                      <p>
                        <span className="text-slate-400">Vehicle: </span>
                        {ride.vehicleType}
                      </p>

                      <p className="text-green-400 font-bold text-lg">
                        Fare: ₹{ride.fare}
                      </p>
                    </div>

                    {ride.rider && (
                      <div className="bg-slate-700 p-4 rounded-xl mt-5">
                        <h4 className="font-bold text-green-400">
                          Rider Details
                        </h4>

                        <p className="mt-3">
                          Name: {ride.rider.name || 'Not available'}
                        </p>

                        <p className="mt-2">
                          Phone: {ride.rider.phone || 'Not available'}
                        </p>

                        {ride.rider.phone && (
                          <a
                            href={`tel:${ride.rider.phone}`}
                            className="inline-flex items-center gap-2 mt-4 bg-green-600 hover:bg-green-700 px-5 py-2.5 rounded-xl font-bold"
                          >
                            📞 Call Rider
                          </a>
                        )}
                      </div>
                    )}

                    {ride.status === 'accepted' && (
                      <button
                        onClick={() =>
                          updateRideStatus(ride._id, 'started')
                        }
                        disabled={updatingRide}
                        className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-4 py-3 rounded-xl mt-5 font-bold"
                      >
                        {updatingRide ? 'Updating...' : 'Start Ride'}
                      </button>
                    )}

                    {ride.status === 'started' && (
                      <button
                        onClick={() =>
                          updateRideStatus(ride._id, 'completed')
                        }
                        disabled={updatingRide}
                        className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50 px-4 py-3 rounded-xl mt-5 font-bold"
                      >
                        {updatingRide ? 'Updating...' : 'Complete Ride'}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* Completed Rides */}
            <section className={`${cardClass} mt-8`}>
              <div className="flex items-center gap-3">
                <span className="text-3xl">✅</span>
                <h3 className="text-2xl font-bold text-green-400">
                  Completed Rides – Payment QR
                </h3>
              </div>

              <p className="text-slate-400 text-sm mt-2">
                Riders can scan the QR code to view the ride reference.
              </p>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mt-6">
                {completedRides.length === 0 && (
                  <p className="text-slate-400 lg:col-span-2 bg-slate-800 p-6 rounded-xl text-center">
                    No completed rides yet.
                  </p>
                )}

                {completedRides.map((ride) => (
                  <div
                    key={ride._id}
                    className="bg-slate-800 border border-slate-700 p-5 rounded-2xl flex flex-col sm:flex-row items-center gap-5"
                  >
                    <div className="bg-white p-3 rounded-xl shrink-0">
                      <QRCodeSVG
                        value={`RIDENOW:${ride._id}`}
                        size={150}
                        level="H"
                      />
                    </div>

                    <div className="text-center sm:text-left min-w-0">
                      <p className="font-bold text-lg">
                        {ride.pickup} → {ride.drop}
                      </p>

                      <p className="text-slate-300 mt-2">
                        Vehicle: {ride.vehicleType}
                      </p>

                      <p className="text-green-400 font-extrabold text-xl mt-2">
                        Fare: ₹{ride.fare}
                      </p>

                      <p className="text-slate-400 text-xs mt-3 break-all">
                        Ride ID: {ride._id}
                      </p>

                      <p className="text-blue-300 text-sm mt-3">
                        Scan this QR using the RideNow app.
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <button
                onClick={loadRides}
                className="bg-blue-600 hover:bg-blue-700 px-5 py-3 rounded-xl mt-6 font-semibold"
              >
                Refresh Completed Rides
              </button>
            </section>

            {/* Location */}
            <section className={`${cardClass} mt-8`}>
              <div className="flex items-center gap-3">
                <span className="text-3xl">📍</span>
                <h3 className="text-2xl font-bold text-blue-400">
                  Location Tracking
                </h3>
              </div>

              <p className="text-slate-400 mt-3">
                Share your current GPS location so riders can track your journey.
              </p>

              <button
                onClick={updateLocation}
                disabled={sharing}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 p-3 rounded-xl mt-5 font-bold"
              >
                {sharing ? 'Getting Location...' : 'Share My Location'}
              </button>
            </section>
          </>
        )}

        <footer className="text-center text-slate-500 text-sm py-8">
          © {new Date().getFullYear()} RideNow. All rights reserved.
        </footer>

      </main>
    </div>
  );
}

export default DriverDashboard;
