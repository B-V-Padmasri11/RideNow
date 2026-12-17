
import { useEffect, useMemo, useState } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
  useMapEvents
} from 'react-leaflet';

import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import api from '../services/api';

const DEFAULT_CENTER = [14.195, 79.16];

const pickupIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const dropIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

function MapUpdater({ center }) {
  const map = useMap();

  useEffect(() => {
    if (center?.[0] != null && center?.[1] != null) {
      map.setView(center, 14);
    }
  }, [center, map]);

  return null;
}

function MapClickHandler({ onSelect }) {
  useMapEvents({
    click(event) {
      onSelect(event.latlng.lat, event.latlng.lng);
    }
  });

  return null;
}

function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (value) => (value * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) ** 2;

  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getPlaceName(address, fallback = 'Selected Location') {
  return (
    address?.city ||
    address?.town ||
    address?.village ||
    address?.suburb ||
    address?.municipality ||
    address?.hamlet ||
    address?.county ||
    address?.name ||
    fallback
  );
}

async function reverseGeocode(lat, lon) {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}`
    );

    if (!response.ok) {
      throw new Error('Location lookup failed');
    }

    const data = await response.json();

    return getPlaceName(
      data.address,
      data.name || 'Selected Location'
    );
  } catch {
    return 'Selected Location';
  }
}

function normalizePhotonResult(feature, index) {
  const props = feature.properties || {};
  const coords = feature.geometry?.coordinates || [];

  if (coords.length < 2) return null;

  const lat = Number(coords[1]);
  const lng = Number(coords[0]);

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null;
  }

  const name =
    props.name ||
    props.street ||
    props.district ||
    props.city ||
    props.town ||
    props.village;

  if (!name) return null;

  const area = [
    props.city,
    props.district,
    props.state
  ].filter(Boolean);

  return {
    id: `photon-${index}-${lat}-${lng}`,
    name,
    area: [...new Set(area)].join(', '),
    lat,
    lng,
    country: props.country || ''
  };
}

function getNameScore(place, query) {
  const search = query.toLowerCase().trim();
  const name = place.name.toLowerCase();
  const area = (place.area || '').toLowerCase();

  if (name === search) return 0;
  if (name.startsWith(search)) return 1;
  if (name.includes(search)) return 2;
  if (area.includes(search)) return 3;

  return 10;
}

export default function BookRide() {
  const [form, setForm] = useState({
    pickup: '',
    drop: '',
    pickupLat: null,
    pickupLng: null,
    dropLat: null,
    dropLng: null,
    vehicleType: 'bike',
    km: ''
  });

  const [mapCenter, setMapCenter] = useState(DEFAULT_CENTER);

  const [destinationQuery, setDestinationQuery] = useState('');
  const [destinationResults, setDestinationResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchMessage, setSearchMessage] = useState('');

  const [loadingLocation, setLoadingLocation] = useState(false);
  const [estimating, setEstimating] = useState(false);
  const [booking, setBooking] = useState(false);

  const [estimate, setEstimate] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [mapSelection, setMapSelection] = useState('pickup');

  const pickupPosition = useMemo(() => {
    if (form.pickupLat == null || form.pickupLng == null) {
      return null;
    }

    return [form.pickupLat, form.pickupLng];
  }, [form.pickupLat, form.pickupLng]);

  const dropPosition = useMemo(() => {
    if (form.dropLat == null || form.dropLng == null) {
      return null;
    }

    return [form.dropLat, form.dropLng];
  }, [form.dropLat, form.dropLng]);

  function updateForm(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value
    }));

    setEstimate(null);
    setMessage('');
    setError('');
  }

  function useCurrentLocation() {
    setError('');
    setMessage('');

    if (!navigator.geolocation) {
      setError('Your browser does not support location.');
      return;
    }

    setLoadingLocation(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;

        const placeName = await reverseGeocode(lat, lng);

        setForm((previous) => ({
          ...previous,
          pickup: placeName,
          pickupLat: lat,
          pickupLng: lng
        }));

        setMapCenter([lat, lng]);
        setLoadingLocation(false);
        setEstimate(null);
        setMessage('Current pickup location selected.');
      },
      (geoError) => {
        setLoadingLocation(false);

        if (geoError.code === 1) {
          setError('Location permission denied. Please allow location access.');
        } else if (geoError.code === 2) {
          setError('Unable to detect your location. Please try again.');
        } else {
          setError('Location request timed out. Please try again.');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0
      }
    );
  }

  async function searchDestination() {
    const query = destinationQuery.trim();

    if (query.length < 2) {
      setSearchMessage('Please enter at least 2 letters.');
      return;
    }

    setSearching(true);
    setSearchMessage('');
    setDestinationResults([]);
    setError('');

    try {
      const params = new URLSearchParams({
        q: query,
        format: 'jsonv2',
        addressdetails: '1',
        countrycodes: 'in',
        limit: '15'
      });

      const nominatimResponse = await fetch(
        `https://nominatim.openstreetmap.org/search?${params.toString()}`
      );

      let results = [];

      if (nominatimResponse.ok) {
        const data = await nominatimResponse.json();

        results = data.map((item, index) => {
          const lat = Number(item.lat);
          const lng = Number(item.lon);

          return {
            id: `nominatim-${index}-${lat}-${lng}`,
            name: getPlaceName(
              item.address,
              item.name || item.display_name
            ),
            area: item.display_name || '',
            lat,
            lng,
            country: item.address?.country || 'India'
          };
        });
      }

      if (results.length < 8) {
        const photonParams = new URLSearchParams({
          q: query,
          limit: '20',
          lang: 'en'
        });

        if (form.pickupLat != null && form.pickupLng != null) {
          photonParams.set('lat', String(form.pickupLat));
          photonParams.set('lon', String(form.pickupLng));
        }

        const photonResponse = await fetch(
          `https://photon.komoot.io/api/?${photonParams.toString()}`
        );

        if (photonResponse.ok) {
          const photonData = await photonResponse.json();

          const photonResults = (photonData.features || [])
            .map(normalizePhotonResult)
            .filter(Boolean)
            .filter((place) =>
              !place.country ||
              place.country.toLowerCase() === 'india'
            );

          results = [...results, ...photonResults];
        }
      }

      const uniqueResults = [];
      const seen = new Set();

      for (const place of results) {
        if (
          !Number.isFinite(place.lat) ||
          !Number.isFinite(place.lng)
        ) {
          continue;
        }

        const key =
          `${place.lat.toFixed(4)}-${place.lng.toFixed(4)}`;

        if (!seen.has(key)) {
          seen.add(key);
          uniqueResults.push(place);
        }
      }

      uniqueResults.sort((a, b) => {
        const scoreA = getNameScore(a, query);
        const scoreB = getNameScore(b, query);

        if (scoreA !== scoreB) {
          return scoreA - scoreB;
        }

        if (form.pickupLat != null && form.pickupLng != null) {
          const distanceA = calculateDistance(
            form.pickupLat,
            form.pickupLng,
            a.lat,
            a.lng
          );

          const distanceB = calculateDistance(
            form.pickupLat,
            form.pickupLng,
            b.lat,
            b.lng
          );

          return distanceA - distanceB;
        }

        return 0;
      });

      setDestinationResults(uniqueResults.slice(0, 12));

      if (uniqueResults.length === 0) {
        setSearchMessage(
          'No matching places found. Try another spelling or nearby landmark.'
        );
      } else {
        setSearchMessage(
          `${uniqueResults.length} matching places found. Relevant places are shown first.`
        );
      }
    } catch (searchError) {
      console.error(searchError);

      setSearchMessage(
        'Unable to search locations right now. Please try again.'
      );
    } finally {
      setSearching(false);
    }
  }

  function selectDestination(place) {
    setForm((previous) => ({
      ...previous,
      drop: place.name,
      dropLat: place.lat,
      dropLng: place.lng
    }));

    setMapCenter([place.lat, place.lng]);
    setDestinationResults([]);
    setDestinationQuery(place.name);
    setSearchMessage(`Destination selected: ${place.name}`);
    setEstimate(null);
    setError('');
  }

  async function handleMapSelect(lat, lng) {
    const placeName = await reverseGeocode(lat, lng);

    if (mapSelection === 'pickup') {
      setForm((previous) => ({
        ...previous,
        pickup: placeName,
        pickupLat: lat,
        pickupLng: lng
      }));
    } else {
      setForm((previous) => ({
        ...previous,
        drop: placeName,
        dropLat: lat,
        dropLng: lng
      }));
    }

    setEstimate(null);

    setMessage(
      `${mapSelection === 'pickup' ? 'Pickup' : 'Destination'} selected on map.`
    );

    setError('');
  }

  async function handleEstimate() {
    setError('');
    setMessage('');
    setEstimate(null);

    if (!form.pickup || !form.drop) {
      setError('Please select both pickup and destination.');
      return;
    }

    if (
      form.pickupLat == null ||
      form.pickupLng == null ||
      form.dropLat == null ||
      form.dropLng == null
    ) {
      setError('Please select both locations using GPS, search, or the map.');
      return;
    }

    if (
      form.pickupLat === form.dropLat &&
      form.pickupLng === form.dropLng
    ) {
      setError('Pickup and destination cannot be the same.');
      return;
    }

    setEstimating(true);

    try {
      const response = await api.post('/rides/estimate', {
        pickup: form.pickup,
        drop: form.drop,
        pickupLat: form.pickupLat,
        pickupLng: form.pickupLng,
        dropLat: form.dropLat,
        dropLng: form.dropLng,
        vehicleType: form.vehicleType
      });

      const result = response.data?.data;

      if (
        response.data?.success !== true ||
        !result ||
        !Number.isFinite(Number(result.km)) ||
        !result.fares
      ) {
        throw new Error(
          response.data?.message || 'Invalid fare estimate response.'
        );
      }

      setEstimate(result);
      setMessage('Fare estimate calculated successfully.');
    } catch (estimateError) {
      console.error('Fare estimate error:', estimateError);

      setError(
        estimateError.response?.data?.message ||
        estimateError.message ||
        'Unable to calculate fare. Please try again.'
      );
    } finally {
      setEstimating(false);
    }
  }

  function getSelectedFare() {
    if (!estimate) return null;

    const fares = estimate.fares;

    if (typeof fares === 'number') {
      return fares;
    }

    if (fares && typeof fares === 'object') {
      const selected = fares[form.vehicleType];

      if (typeof selected === 'number') {
        return selected;
      }

      if (typeof selected === 'object' && selected !== null) {
        return selected.fare ?? selected.amount ?? selected.price ?? null;
      }
    }

    return estimate.fare ?? estimate.amount ?? null;
  }

  async function handleBookRide() {
    setError('');
    setMessage('');

    if (!estimate) {
      setError('Please calculate fare estimate before booking.');
      return;
    }

    const selectedFare = getSelectedFare();

    if (selectedFare == null || !Number.isFinite(Number(selectedFare))) {
      setError('Valid fare is not available. Please estimate again.');
      return;
    }

    setBooking(true);

    try {
      const response = await api.post('/rides', {
        pickup: form.pickup,
        drop: form.drop,
        pickupLat: form.pickupLat,
        pickupLng: form.pickupLng,
        dropLat: form.dropLat,
        dropLng: form.dropLng,
        km: estimate.km,
        vehicleType: form.vehicleType
      });

      if (response.data.success === false) {
        throw new Error(
          response.data.message || 'Ride booking failed.'
        );
      }

      setMessage('Ride booked successfully! Waiting for a driver.');
      setEstimate(null);
    } catch (bookingError) {
      console.error('Ride booking error:', bookingError);

      setError(
        bookingError.response?.data?.message ||
        bookingError.message ||
        'Unable to book ride. Please try again.'
      );
    } finally {
      setBooking(false);
    }
  }

  const selectedFare = getSelectedFare();

  const vehicles = [
    { id: 'bike', name: 'Bike', icon: '🏍️', description: 'Quick solo rides' },
    { id: 'auto', name: 'Auto', icon: '🛺', description: 'Comfortable local travel' },
    { id: 'cab', name: 'Cab', icon: '🚕', description: 'Comfortable city rides' }
  ];

  const inputClass =
    'w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white placeholder-slate-500 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20';

  const cardClass =
    'rounded-2xl border border-slate-800 bg-slate-900 p-5 md:p-7 shadow-xl';

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-8 text-white md:px-8">

      <main className="mx-auto max-w-5xl">

        {/* Header */}
        <section className="mb-7 rounded-3xl border border-blue-500/20 bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 p-6 md:p-9 shadow-xl">
          <p className="text-sm font-semibold tracking-widest text-blue-300">
            RIDENOW • SMART TRAVEL
          </p>

          <h1 className="mt-3 text-3xl font-extrabold md:text-4xl">
            Book Your Ride
          </h1>

          <p className="mt-3 max-w-xl text-slate-300">
            Choose your pickup and destination, select a vehicle and enjoy your journey.
          </p>

          <div className="mt-6 flex flex-wrap gap-3 text-sm text-slate-300">
            <span className="rounded-full border border-blue-400/30 bg-blue-500/10 px-4 py-2">
              📍 Easy location selection
            </span>
            <span className="rounded-full border border-blue-400/30 bg-blue-500/10 px-4 py-2">
              💰 Fare estimate
            </span>
            <span className="rounded-full border border-blue-400/30 bg-blue-500/10 px-4 py-2">
              🚘 Multiple vehicles
            </span>
          </div>
        </section>

        {/* Messages */}
        {error && (
          <div className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-300">
            <strong>Error:</strong> {error}
          </div>
        )}

        {message && (
          <div className="mb-5 rounded-xl border border-green-500/30 bg-green-500/10 p-4 text-green-300">
            {message}
          </div>
        )}

        {/* Location Form */}
        <section className={`${cardClass} mb-6`}>
          <div className="mb-6">
            <h2 className="text-xl font-bold text-blue-400">
              📍 Your Journey
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Enter your pickup and destination details.
            </p>
          </div>

          <label className="mb-2 block text-sm font-semibold text-slate-300">
            Pickup Location
          </label>

          <input
            className={inputClass}
            type="text"
            placeholder="Enter pickup location"
            value={form.pickup}
            onChange={(e) => updateForm('pickup', e.target.value)}
          />

          <button
            type="button"
            onClick={useCurrentLocation}
            disabled={loadingLocation}
            className="mt-3 rounded-xl border border-green-500/30 bg-green-500/10 px-5 py-3 font-semibold text-green-400 transition hover:bg-green-500/20 disabled:opacity-50"
          >
            {loadingLocation
              ? 'Detecting location...'
              : '📍 Use My Current Location'}
          </button>

          <div className="my-6 border-t border-slate-800" />

          <label className="mb-2 block text-sm font-semibold text-slate-300">
            Search Destination
          </label>

          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              className={inputClass}
              type="text"
              placeholder="Search city, town or landmark"
              value={destinationQuery}
              onChange={(e) => {
                setDestinationQuery(e.target.value);
                setSearchMessage('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  searchDestination();
                }
              }}
            />

            <button
              type="button"
              onClick={searchDestination}
              disabled={searching}
              className="rounded-xl bg-blue-600 px-6 py-3 font-semibold transition hover:bg-blue-700 disabled:opacity-50"
            >
              {searching ? 'Searching...' : 'Search'}
            </button>
          </div>

          {searchMessage && (
            <p className="mt-3 text-sm text-blue-300">
              {searchMessage}
            </p>
          )}

          {destinationResults.length > 0 && (
            <div className="mt-3 max-h-72 overflow-y-auto rounded-xl border border-slate-700 bg-slate-950">
              {destinationResults.map((place) => {
                const distance =
                  form.pickupLat != null && form.pickupLng != null
                    ? calculateDistance(
                        form.pickupLat,
                        form.pickupLng,
                        place.lat,
                        place.lng
                      )
                    : null;

                return (
                  <button
                    type="button"
                    key={place.id}
                    onClick={() => selectDestination(place)}
                    className="flex w-full flex-col items-start border-b border-slate-800 p-4 text-left transition last:border-b-0 hover:bg-blue-950/50"
                  >
                    <strong className="text-white">{place.name}</strong>

                    <span className="mt-1 text-xs text-slate-400">
                      {place.area}
                    </span>

                    {distance != null && (
                      <span className="mt-1 text-xs text-green-400">
                        About {distance.toFixed(1)} km from pickup (straight-line)
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          <label className="mb-2 mt-6 block text-sm font-semibold text-slate-300">
            Selected Destination
          </label>

          <input
            className={`${inputClass} bg-slate-900`}
            type="text"
            placeholder="Select a destination using search or map"
            value={form.drop}
            readOnly
          />
        </section>

        {/* Vehicle Selection */}
        <section className={`${cardClass} mb-6`}>
          <h2 className="text-xl font-bold text-blue-400">
            🚘 Choose Your Vehicle
          </h2>

          <p className="mb-5 mt-1 text-sm text-slate-400">
            Select the vehicle that suits your journey.
          </p>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {vehicles.map((vehicle) => (
              <button
                type="button"
                key={vehicle.id}
                onClick={() => updateForm('vehicleType', vehicle.id)}
                className={`rounded-2xl border p-5 text-left transition ${
                  form.vehicleType === vehicle.id
                    ? 'border-blue-500 bg-blue-500/15 ring-2 ring-blue-500/20'
                    : 'border-slate-700 bg-slate-950 hover:border-slate-500'
                }`}
              >
                <span className="text-4xl">{vehicle.icon}</span>

                <h3 className="mt-3 text-lg font-bold">
                  {vehicle.name}
                </h3>

                <p className="mt-1 text-xs text-slate-400">
                  {vehicle.description}
                </p>

                <p className={`mt-3 text-sm font-semibold ${
                  form.vehicleType === vehicle.id
                    ? 'text-blue-400'
                    : 'text-slate-500'
                }`}>
                  {form.vehicleType === vehicle.id
                    ? '✓ Selected'
                    : 'Select Vehicle'}
                </p>
              </button>
            ))}
          </div>
        </section>

        {/* Map */}
        <section className={`${cardClass} mb-6`}>
          <h2 className="text-xl font-bold text-blue-400">
            🗺️ Select Location on Map
          </h2>

          <p className="mb-5 mt-1 text-sm text-slate-400">
            Choose pickup or destination, then click on the map.
          </p>

          <div className="mb-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setMapSelection('pickup')}
              className={`rounded-xl px-5 py-3 font-semibold transition ${
                mapSelection === 'pickup'
                  ? 'bg-green-600 text-white'
                  : 'border border-green-500/40 bg-green-500/10 text-green-400'
              }`}
            >
              🟢 Select Pickup
            </button>

            <button
              type="button"
              onClick={() => setMapSelection('drop')}
              className={`rounded-xl px-5 py-3 font-semibold transition ${
                mapSelection === 'drop'
                  ? 'bg-red-600 text-white'
                  : 'border border-red-500/40 bg-red-500/10 text-red-400'
              }`}
            >
              🔴 Select Destination
            </button>
          </div>

          <div className="mb-4 overflow-hidden rounded-2xl border border-slate-700">
            <MapContainer
              center={mapCenter}
              zoom={13}
              style={{ height: '360px', width: '100%' }}
              scrollWheelZoom
            >
              <TileLayer
                attribution='&copy; OpenStreetMap contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              <MapUpdater center={mapCenter} />

              <MapClickHandler onSelect={handleMapSelect} />

              {pickupPosition && (
                <Marker position={pickupPosition} icon={pickupIcon}>
                  <Popup>Pickup: {form.pickup}</Popup>
                </Marker>
              )}

              {dropPosition && (
                <Marker position={dropPosition} icon={dropIcon}>
                  <Popup>Destination: {form.drop}</Popup>
                </Marker>
              )}
            </MapContainer>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-green-500/20 bg-green-500/10 p-4">
              <p className="text-xs font-semibold text-green-400">
                🟢 PICKUP
              </p>
              <p className="mt-2 text-sm text-slate-200">
                {form.pickup || 'Not selected'}
              </p>
            </div>

            <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4">
              <p className="text-xs font-semibold text-red-400">
                🔴 DESTINATION
              </p>
              <p className="mt-2 text-sm text-slate-200">
                {form.drop || 'Not selected'}
              </p>
            </div>
          </div>
        </section>

        {/* Estimate Button */}
        <button
          type="button"
          onClick={handleEstimate}
          disabled={estimating}
          className="mb-6 w-full rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-4 text-lg font-bold shadow-lg shadow-blue-950/40 transition hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50"
        >
          {estimating ? 'Calculating Fare...' : '💰 Estimate Fare'}
        </button>

        {/* Estimate Result */}
        {estimate && (
          <section className="mb-8 rounded-3xl border border-blue-500/30 bg-gradient-to-br from-blue-950 to-slate-900 p-6 shadow-xl md:p-8">

            <div className="mb-6">
              <p className="text-sm font-semibold tracking-widest text-blue-300">
                YOUR RIDE SUMMARY
              </p>

              <h2 className="mt-2 text-2xl font-extrabold">
                Fare Estimate
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

              <div className="rounded-xl border border-slate-700 bg-slate-950/60 p-4">
                <p className="text-sm text-slate-400">Road Distance</p>
                <p className="mt-2 text-2xl font-bold text-white">
                  {estimate.km} KM
                </p>
              </div>

              <div className="rounded-xl border border-slate-700 bg-slate-950/60 p-4">
                <p className="text-sm text-slate-400">Journey ETA</p>
                <p className="mt-2 text-2xl font-bold text-white">
                  {estimate.durationMinutes ??
                    (estimate.durationSeconds != null
                      ? Math.ceil(estimate.durationSeconds / 60)
                      : 'N/A')} minutes
                </p>
              </div>

              <div className="rounded-xl border border-slate-700 bg-slate-950/60 p-4">
                <p className="text-sm text-slate-400">Selected Vehicle</p>
                <p className="mt-2 text-xl font-bold capitalize text-white">
                  {form.vehicleType}
                </p>
              </div>

              <div className="rounded-xl border border-green-500/30 bg-green-500/10 p-4">
                <p className="text-sm text-green-300">Estimated Fare</p>
                <p className="mt-2 text-3xl font-extrabold text-green-400">
                  {selectedFare != null
                    ? `₹${selectedFare}`
                    : 'Check fare details'}
                </p>
              </div>

            </div>

            <p className="mt-5 text-xs leading-relaxed text-slate-400">
              Distance and duration are route estimates. Actual travel time may vary.
            </p>

            <button
              type="button"
              onClick={handleBookRide}
              disabled={booking || selectedFare == null}
              className="mt-6 w-full rounded-xl bg-green-600 px-6 py-4 text-lg font-bold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {booking ? 'Booking Your Ride...' : '✓ Confirm & Book Ride'}
            </button>

          </section>
        )}

      </main>
    </div>
  );
}
