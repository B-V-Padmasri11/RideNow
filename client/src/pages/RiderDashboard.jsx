
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../services/api.js';

import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  useMap
} from 'react-leaflet';

import 'leaflet/dist/leaflet.css';

function MapUpdater({ center }) {
  const map = useMap();

  useEffect(() => {
    map.setView(center, 14);
  }, [center, map]);

  return null;
}

function RiderDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [activeRide, setActiveRide] = useState(null);
  const [locationError, setLocationError] = useState('');
  const [driverEta, setDriverEta] = useState(null);
  const [etaLoading, setEtaLoading] = useState(false);
  const [etaError, setEtaError] = useState('');

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  useEffect(() => {
    let mounted = true;

    const loadActiveRide = async () => {
      try {
        const response = await api.get('/rides');

        if (!mounted) return;

        const rides = response.data.data || [];

        const active = rides.find(
          (ride) =>
            ride.status === 'accepted' ||
            ride.status === 'started'
        );

        setActiveRide(active || null);
        setLocationError('');
      } catch (error) {
        if (mounted) {
          setLocationError(
            error.response?.data?.message ||
            'Unable to load live tracking.'
          );
        }
      }
    };

    loadActiveRide();

    const interval = setInterval(loadActiveRide, 5000);

    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  const driverLat = activeRide?.driver?.lat;
  const driverLng = activeRide?.driver?.lng;

  const hasDriverLocation =
    driverLat !== null &&
    driverLat !== undefined &&
    driverLng !== null &&
    driverLng !== undefined &&
    Number.isFinite(Number(driverLat)) &&
    Number.isFinite(Number(driverLng));

  const pickupLat = activeRide?.pickupLat;
  const pickupLng = activeRide?.pickupLng;

  const hasPickupLocation =
    pickupLat !== null &&
    pickupLat !== undefined &&
    pickupLng !== null &&
    pickupLng !== undefined &&
    Number.isFinite(Number(pickupLat)) &&
    Number.isFinite(Number(pickupLng));

  useEffect(() => {
    let mounted = true;

    const calculateDriverEta = async () => {
      if (
        activeRide?.status !== 'accepted' ||
        !hasDriverLocation ||
        !hasPickupLocation
      ) {
        setDriverEta(null);
        setEtaLoading(false);
        setEtaError('');
        return;
      }

      try {
        setEtaLoading(true);
        setEtaError('');

        const url =
          `https://router.project-osrm.org/route/v1/driving/` +
          `${Number(driverLng)},${Number(driverLat)};` +
          `${Number(pickupLng)},${Number(pickupLat)}` +
          `?overview=false`;

        const response = await fetch(url);

        if (!response.ok) {
          throw new Error('ETA service unavailable');
        }

        const data = await response.json();

        if (!data.routes || data.routes.length === 0) {
          throw new Error('Route not found');
        }

        const minutes = Math.ceil(data.routes[0].duration / 60);

        if (mounted) {
          setDriverEta(minutes);
          setEtaError('');
        }
      } catch (error) {
        if (mounted) {
          setDriverEta(null);
          setEtaError(
            'Unable to calculate driver arrival time right now.'
          );
        }
      } finally {
        if (mounted) {
          setEtaLoading(false);
        }
      }
    };

    calculateDriverEta();

    const interval = setInterval(calculateDriverEta, 30000);

    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, [
    driverLat,
    driverLng,
    pickupLat,
    pickupLng,
    activeRide?.status,
    hasDriverLocation,
    hasPickupLocation
  ]);

  const mapCenter = hasDriverLocation
    ? [Number(driverLat), Number(driverLng)]
    : hasPickupLocation
      ? [Number(pickupLat), Number(pickupLng)]
      : [13.6288, 79.4192];

  const driver = activeRide?.driver;

  const cardClass =
    'bg-slate-900/70 border border-slate-700 rounded-2xl p-6 shadow-lg transition duration-300 hover:border-blue-500 hover:-translate-y-1';

  return (
    <div className="min-h-screen bg-slate-950 text-white">

      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-slate-800 bg-slate-950/95 backdrop-blur">
        <div className="max-w-7xl mx-auto px-5 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-extrabold tracking-wide text-blue-400">
              RideNow
            </h1>
            <p className="text-xs text-slate-400">
              Your journey, our priority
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
            Rider Dashboard
          </p>

          <h2 className="text-3xl md:text-4xl font-extrabold mt-3">
            Welcome, {user?.name}!
          </h2>

          <p className="text-slate-300 mt-3 max-w-xl">
            Book your next ride, track your driver and manage your journeys from one place.
          </p>
        </section>

        {/* Dashboard Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-8">

          <Link to="/book-ride" className={cardClass}>
            <div className="text-4xl">🚕</div>
            <h3 className="text-xl font-bold text-blue-400 mt-4">
              Book a Ride
            </h3>
            <p className="text-slate-400 text-sm mt-2">
              Choose pickup, destination and vehicle.
            </p>
            <p className="text-blue-300 text-sm font-semibold mt-5">
              Book Now →
            </p>
          </Link>

          <Link to="/ride-history" className={cardClass}>
            <div className="text-4xl">📋</div>
            <h3 className="text-xl font-bold text-blue-400 mt-4">
              Ride History
            </h3>
            <p className="text-slate-400 text-sm mt-2">
              View your previous rides and payments.
            </p>
            <p className="text-blue-300 text-sm font-semibold mt-5">
              View History →
            </p>
          </Link>

          <Link to="/driver-application" className={cardClass}>
            <div className="text-4xl">🚗</div>
            <h3 className="text-xl font-bold text-blue-400 mt-4">
              Become a Driver
            </h3>
            <p className="text-slate-400 text-sm mt-2">
              Apply to register as a driver.
            </p>
            <p className="text-blue-300 text-sm font-semibold mt-5">
              Apply Now →
            </p>
          </Link>

          {/* Clickable Profile Card */}
          <Link to="/profile" className={cardClass}>
            <div className="text-4xl">👤</div>
            <h3 className="text-xl font-bold text-blue-400 mt-4">
              My Profile
            </h3>
            <p className="text-slate-400 text-sm mt-2 break-all">
              {user?.email}
            </p>
            <p className="text-blue-300 text-sm font-semibold mt-5">
              View & Edit Profile →
            </p>
          </Link>

        </section>

        {/* Live Tracking */}
        <section className="mt-10 bg-slate-900/70 border border-slate-700 rounded-3xl p-5 md:p-7 shadow-xl">

          <div className="flex flex-wrap justify-between items-center gap-3">
            <div>
              <p className="text-blue-300 text-sm font-semibold uppercase tracking-wider">
                Real-time Updates
              </p>
              <h2 className="text-2xl md:text-3xl font-bold mt-1">
                Driver Live Tracking
              </h2>
            </div>

            <span className="bg-green-900/50 text-green-300 border border-green-700 px-4 py-2 rounded-full text-sm font-semibold">
              ● Live
            </span>
          </div>

          {locationError && (
            <p className="text-red-400 bg-red-950/30 p-3 rounded-xl mt-5">
              {locationError}
            </p>
          )}

          {!activeRide && (
            <div className="text-center py-12">
              <div className="text-5xl">📍</div>
              <h3 className="text-xl font-bold mt-4">
                No Active Ride
              </h3>
              <p className="text-slate-400 mt-2">
                Book a ride to see your driver's live location here.
              </p>
              <Link
                to="/book-ride"
                className="inline-block mt-5 bg-blue-600 hover:bg-blue-700 px-6 py-3 rounded-xl font-semibold"
              >
                Book a Ride
              </Link>
            </div>
          )}

          {activeRide && (
            <>
              {/* Ride Information */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-7">

                <div className="bg-slate-800 p-4 rounded-xl">
                  <p className="text-slate-400 text-sm">Pickup</p>
                  <p className="font-semibold mt-2">
                    {activeRide.pickup}
                  </p>
                </div>

                <div className="bg-slate-800 p-4 rounded-xl">
                  <p className="text-slate-400 text-sm">Destination</p>
                  <p className="font-semibold mt-2">
                    {activeRide.drop}
                  </p>
                </div>

                <div className="bg-slate-800 p-4 rounded-xl">
                  <p className="text-slate-400 text-sm">Ride Status</p>
                  <p className={`font-bold mt-2 capitalize ${
                    activeRide.status === 'started'
                      ? 'text-green-400'
                      : 'text-blue-400'
                  }`}>
                    {activeRide.status}
                  </p>
                </div>

              </div>

              {/* Driver Details */}
              {driver && (
                <div className="mt-6 rounded-2xl border border-green-700/60 bg-gradient-to-br from-green-950/50 to-slate-900 p-6">

                  <div className="flex items-center gap-3">
                    <div className="text-3xl">👨‍✈️</div>
                    <div>
                      <h3 className="text-xl font-bold text-green-400">
                        Driver Details
                      </h3>
                      <p className="text-slate-400 text-sm">
                        Your ride is assigned to this driver.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5">

                    <div>
                      <p className="text-slate-400 text-sm">Driver Name</p>
                      <p className="font-semibold mt-1">
                        {driver.name || 'Not available'}
                      </p>
                    </div>

                    <div>
                      <p className="text-slate-400 text-sm">Contact Number</p>
                      <p className="font-semibold mt-1">
                        {driver.phone || 'Not available'}
                      </p>
                    </div>

                    <div>
                      <p className="text-slate-400 text-sm">Vehicle Model</p>
                      <p className="font-semibold mt-1">
                        {driver.vehicleModel || 'Not available'}
                      </p>
                    </div>

                    <div>
                      <p className="text-slate-400 text-sm">Vehicle Number</p>
                      <p className="font-semibold mt-1">
                        {driver.vehicleNo || 'Not available'}
                      </p>
                    </div>

                    {driver.ratingAvg !== undefined && (
                      <div>
                        <p className="text-slate-400 text-sm">Driver Rating</p>
                        <p className="font-semibold mt-1">
                          ⭐ {driver.ratingAvg}
                        </p>
                      </div>
                    )}

                  </div>

                  {driver.phone && (
                    <a
                      href={`tel:${driver.phone}`}
                      className="inline-flex items-center justify-center gap-2 mt-6 bg-green-600 hover:bg-green-700 px-6 py-3 rounded-xl font-bold transition"
                    >
                      📞 Call Driver
                    </a>
                  )}

                </div>
              )}

              {!driver && (
                <div className="mt-5 bg-yellow-950/30 border border-yellow-800 p-4 rounded-xl">
                  <p className="text-yellow-300 font-medium">
                    ⏳ Waiting for a driver to accept your ride.
                  </p>
                  <p className="text-slate-400 text-sm mt-1">
                    Driver name and contact details will appear automatically after acceptance.
                  </p>
                </div>
              )}

              {/* ETA */}
              {activeRide.status === 'accepted' && (
                <div className="mt-6 bg-blue-950/40 border border-blue-800/60 p-5 rounded-2xl">

                  <h3 className="text-xl font-bold text-blue-300">
                    ⏱ Driver Arrival ETA
                  </h3>

                  {!hasDriverLocation && (
                    <p className="text-yellow-300 mt-3">
                      Waiting for driver GPS location.
                    </p>
                  )}

                  {!hasPickupLocation && (
                    <p className="text-yellow-300 mt-3">
                      Pickup coordinates are unavailable.
                    </p>
                  )}

                  {etaLoading && (
                    <p className="text-slate-300 mt-3">
                      Calculating arrival time...
                    </p>
                  )}

                  {driverEta !== null && (
                    <p className="text-green-400 text-3xl font-extrabold mt-3">
                      {driverEta < 1
                        ? 'Less than 1 minute'
                        : `${driverEta} minutes`}
                    </p>
                  )}

                  {etaError && (
                    <p className="text-yellow-300 mt-3">
                      {etaError}
                    </p>
                  )}

                  <p className="text-slate-400 text-xs mt-3">
                    Approximate road travel time. Updated every 30 seconds. Actual time may vary.
                  </p>

                </div>
              )}

              {activeRide.status === 'started' && (
                <div className="mt-6 bg-green-950/40 border border-green-800 p-4 rounded-xl">
                  <p className="text-green-300 font-bold">
                    ✓ Your ride has started!
                  </p>
                </div>
              )}

              {/* Map */}
              <div className="mt-7">
                <div className="flex flex-wrap justify-between items-center gap-2 mb-4">
                  <h3 className="text-xl font-bold">
                    📍 Live Map
                  </h3>
                  <p className="text-slate-400 text-sm">
                    Refreshes every 5 seconds
                  </p>
                </div>

                {hasDriverLocation ? (
                  <div className="rounded-2xl overflow-hidden border border-slate-700">
                    <MapContainer
                      center={mapCenter}
                      zoom={14}
                      scrollWheelZoom={true}
                      style={{ height: '380px', width: '100%' }}
                    >
                      <MapUpdater center={mapCenter} />

                      <TileLayer
                        attribution='&copy; OpenStreetMap contributors'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      />

                      <CircleMarker
                        center={[Number(driverLat), Number(driverLng)]}
                        radius={10}
                        pathOptions={{
                          color: '#ffffff',
                          fillColor: '#16a34a',
                          fillOpacity: 1
                        }}
                      >
                        <Popup>Driver Current Location</Popup>
                      </CircleMarker>

                      {hasPickupLocation && (
                        <CircleMarker
                          center={[Number(pickupLat), Number(pickupLng)]}
                          radius={8}
                          pathOptions={{
                            color: '#ffffff',
                            fillColor: '#2563eb',
                            fillOpacity: 1
                          }}
                        >
                          <Popup>Pickup Location</Popup>
                        </CircleMarker>
                      )}
                    </MapContainer>
                  </div>
                ) : (
                  <div className="bg-slate-800 rounded-xl p-6 text-center">
                    <p className="text-yellow-300">
                      Waiting for driver location.
                    </p>
                    <p className="text-slate-400 text-sm mt-2">
                      The map will appear when the driver's GPS location is available.
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap gap-5 mt-4 text-sm text-slate-300">
                  <span>🟢 Driver Location</span>
                  <span>🔵 Pickup Location</span>
                </div>

              </div>
            </>
          )}

        </section>

        <footer className="text-center text-slate-500 text-sm py-8">
          © {new Date().getFullYear()} RideNow. All rights reserved.
        </footer>

      </main>
    </div>
  );
}

export default RiderDashboard;
