
import { useEffect, useRef, useState } from 'react';
import api from '../services/api.js';
import { Link } from 'react-router-dom';
import { Html5Qrcode } from 'html5-qrcode';

function RideHistory() {
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [reasons, setReasons] = useState({});
  const [methods, setMethods] = useState({});
  const [ratings, setRatings] = useState({});
  const [reviews, setReviews] = useState({});
  const [busyId, setBusyId] = useState('');

  const [scanning, setScanning] = useState(false);
  const [scannedRide, setScannedRide] = useState(null);
  const [scanMethod, setScanMethod] = useState('upi');

  const scannerRef = useRef(null);
  const scanHandledRef = useRef(false);

  const fetchRides = async () => {
    try {
      const response = await api.get('/rides');
      const data = response.data.data;
      setRides(Array.isArray(data) ? data : []);
      return Array.isArray(data) ? data : [];
    } catch (error) {
      setMessage(
        error.response?.data?.message || 'Unable to load ride history'
      );
      return [];
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRides();

    return () => {
      const scanner = scannerRef.current;

      if (scanner?.isScanning) {
        scanner.stop().catch(() => {});
      }
    };
  }, []);

  const startScanner = async () => {
    setMessage('');
    setScannedRide(null);
    scanHandledRef.current = false;

    try {
      const scanner = new Html5Qrcode('ridenow-qr-reader');
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 }
        },
        async (decodedText) => {
          if (scanHandledRef.current) return;

          scanHandledRef.current = true;

          try {
            await scanner.stop();
          } catch {}

          setScanning(false);

          if (!decodedText.startsWith('RIDENOW:')) {
            setMessage('Invalid RideNow QR Code');
            return;
          }

          const rideId = decodedText.replace('RIDENOW:', '').trim();

          const latestRides = await fetchRides();

          const matchedRide = latestRides.find(
            (ride) => ride._id === rideId
          );

          if (!matchedRide) {
            setMessage('Ride not found in your account.');
            return;
          }

          if (matchedRide.status !== 'completed') {
            setMessage('This ride is not completed yet.');
            return;
          }

          setScannedRide(matchedRide);

          if (matchedRide.paymentStatus === 'paid') {
            setMessage('This ride has already been paid.');
          } else {
            setMessage('QR scanned successfully! Select a payment method.');
          }
        }
      );

      setScanning(true);
    } catch (error) {
      setScanning(false);
      setMessage(
        error.message ||
        'Unable to start camera. Please allow camera permission.'
      );
    }
  };

  const stopScanner = async () => {
    try {
      if (scannerRef.current?.isScanning) {
        await scannerRef.current.stop();
      }
    } catch {}

    setScanning(false);
    setMessage('QR Scanner stopped.');
  };

  const cancelRide = async (rideId) => {
    const reason = reasons[rideId] || 'Changed my plans';

    setBusyId(rideId);
    setMessage('');

    try {
      await api.patch(`/rides/${rideId}`, {
        status: 'cancelled',
        reason
      });

      setMessage('Ride cancelled successfully!');
      await fetchRides();
    } catch (error) {
      setMessage(
        error.response?.data?.message || 'Cancellation failed'
      );
    } finally {
      setBusyId('');
    }
  };

  const payRide = async (rideId, paymentMethod) => {
    setBusyId(rideId);
    setMessage('');

    try {
      await api.post(`/rides/${rideId}/pay`, {
        method: paymentMethod
      });

      setMessage(
        `Demo ${paymentMethod.toUpperCase()} payment confirmed successfully!`
      );

      setScannedRide(null);
      await fetchRides();
    } catch (error) {
      setMessage(
        error.response?.data?.message || 'Payment failed'
      );
    } finally {
      setBusyId('');
    }
  };

  const rateRide = async (rideId) => {
    setBusyId(rideId);
    setMessage('');

    try {
      await api.post(`/rides/${rideId}/rate`, {
        rating: Number(ratings[rideId] || 5),
        review: reviews[rideId] || ''
      });

      setMessage('Rating submitted successfully!');
      await fetchRides();
    } catch (error) {
      setMessage(
        error.response?.data?.message || 'Rating submission failed'
      );
    } finally {
      setBusyId('');
    }
  };

  const paymentOptions = [
    { value: 'cash', label: 'Cash', icon: '💵' },
    { value: 'upi', label: 'UPI (Demo)', icon: '📱' },
    { value: 'card', label: 'Card (Demo)', icon: '💳' }
  ];

  const completedCount = rides.filter(
    (ride) => ride.status === 'completed'
  ).length;

  const cancelledCount = rides.filter(
    (ride) => ride.status === 'cancelled'
  ).length;

  const activeCount = rides.filter(
    (ride) => ['requested', 'accepted', 'started'].includes(ride.status)
  ).length;

  const statusStyle = (status) => {
    const value = String(status || '').toLowerCase();

    if (value === 'completed') {
      return 'border-green-500/30 bg-green-500/10 text-green-400';
    }

    if (value === 'cancelled') {
      return 'border-red-500/30 bg-red-500/10 text-red-400';
    }

    if (['requested', 'accepted', 'started'].includes(value)) {
      return 'border-yellow-500/30 bg-yellow-500/10 text-yellow-400';
    }

    return 'border-slate-600 bg-slate-700/30 text-slate-300';
  };

  const cardClass =
    'rounded-2xl border border-slate-800 bg-slate-900 p-5 md:p-6 shadow-lg';

  const inputClass =
    'w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20';

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-8 text-white md:px-8">

      <main className="mx-auto max-w-5xl">

        {/* Header */}
        <section className="mb-7 rounded-3xl border border-blue-500/20 bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 p-6 md:p-9 shadow-xl">

          <p className="text-sm font-semibold tracking-widest text-blue-300">
            RIDENOW • YOUR JOURNEY
          </p>

          <h1 className="mt-3 text-3xl font-extrabold md:text-4xl">
            My Ride History
          </h1>

          <p className="mt-3 text-slate-300">
            View your rides, manage payments and share your feedback.
          </p>

          <Link
            to="/rider"
            className="mt-6 inline-block rounded-xl bg-blue-600 px-5 py-3 font-semibold transition hover:bg-blue-700"
          >
            ← Back to Dashboard
          </Link>

        </section>

        {/* Summary Cards */}
        <section className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-3">

          <div className="rounded-2xl border border-blue-500/20 bg-slate-900 p-5">
            <p className="text-sm text-slate-400">Total Rides</p>
            <h2 className="mt-2 text-3xl font-extrabold text-blue-400">
              {rides.length}
            </h2>
            <p className="mt-1 text-xs text-slate-500">All bookings</p>
          </div>

          <div className="rounded-2xl border border-green-500/20 bg-slate-900 p-5">
            <p className="text-sm text-slate-400">Completed Rides</p>
            <h2 className="mt-2 text-3xl font-extrabold text-green-400">
              {completedCount}
            </h2>
            <p className="mt-1 text-xs text-slate-500">Successfully completed</p>
          </div>

          <div className="rounded-2xl border border-yellow-500/20 bg-slate-900 p-5">
            <p className="text-sm text-slate-400">Active Rides</p>
            <h2 className="mt-2 text-3xl font-extrabold text-yellow-400">
              {activeCount}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {cancelledCount} cancelled rides
            </p>
          </div>

        </section>

        {/* Messages */}
        {message && (
          <div className="mb-5 rounded-xl border border-blue-500/30 bg-blue-500/10 p-4 text-blue-300">
            {message}
          </div>
        )}

        {/* QR Scanner */}
        <section className={`${cardClass} mb-7`}>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-blue-400">
                📷 QR Scanner Payment
              </h2>

              <p className="mt-2 text-sm text-slate-400">
                Scan the QR code displayed on the driver's RideNow dashboard.
              </p>
            </div>

            <span className="rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs text-blue-300">
              RideNow QR
            </span>
          </div>

          <div className="mt-5 overflow-hidden rounded-xl border border-slate-700 bg-slate-950 p-3">
            <div
              id="ridenow-qr-reader"
              className="mx-auto max-w-sm"
            />
          </div>

          {!scanning ? (
            <button
              onClick={startScanner}
              className="mt-5 w-full rounded-xl bg-blue-600 p-4 font-bold transition hover:bg-blue-700"
            >
              📷 Scan Driver QR Code
            </button>
          ) : (
            <button
              onClick={stopScanner}
              className="mt-5 w-full rounded-xl bg-red-600 p-4 font-bold transition hover:bg-red-700"
            >
              Stop Scanner
            </button>
          )}

          {/* Scanned Ride */}
          {scannedRide && (
            <div className="mt-6 rounded-2xl border border-green-500/30 bg-green-500/5 p-5">

              <h3 className="text-xl font-bold text-green-400">
                ✓ Scanned Ride Details
              </h3>

              <div className="mt-4 space-y-3 text-sm">
                <p>
                  <span className="text-slate-400">Pickup:</span>{' '}
                  {scannedRide.pickup}
                </p>

                <p>
                  <span className="text-slate-400">Drop:</span>{' '}
                  {scannedRide.drop}
                </p>

                <p>
                  <span className="text-slate-400">Vehicle:</span>{' '}
                  {scannedRide.vehicleType}
                </p>

                <p>
                  <span className="text-slate-400">Distance:</span>{' '}
                  {scannedRide.km} KM
                </p>
              </div>

              <div className="mt-5 rounded-xl bg-slate-950 p-4">
                <p className="text-sm text-slate-400">Total Fare</p>
                <p className="mt-1 text-3xl font-extrabold text-green-400">
                  ₹{scannedRide.fare}
                </p>
              </div>

              {scannedRide.paymentStatus === 'paid' ? (
                <p className="mt-4 font-semibold text-green-400">
                  ✓ Already Paid
                </p>
              ) : (
                <>
                  <h4 className="mb-3 mt-6 font-bold">
                    Choose Payment Method
                  </h4>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {paymentOptions.map((option) => (
                      <button
                        key={option.value}
                        onClick={() => setScanMethod(option.value)}
                        className={`rounded-xl border p-3 font-semibold transition ${
                          scanMethod === option.value
                            ? 'border-blue-400 bg-blue-600 text-white'
                            : 'border-slate-700 bg-slate-800 text-slate-300 hover:border-blue-400'
                        }`}
                      >
                        {option.icon} {option.label}
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() =>
                      payRide(scannedRide._id, scanMethod)
                    }
                    disabled={busyId === scannedRide._id}
                    className="mt-4 w-full rounded-xl bg-green-600 p-4 font-bold transition hover:bg-green-700 disabled:opacity-50"
                  >
                    {busyId === scannedRide._id
                      ? 'Processing...'
                      : `Confirm ${scanMethod.toUpperCase()} Payment`}
                  </button>
                </>
              )}

            </div>
          )}

        </section>

        {/* Ride List */}
        <section>

          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold">
                Your Bookings
              </h2>

              <p className="mt-1 text-sm text-slate-400">
                Your previous and current ride details.
              </p>
            </div>

            <button
              onClick={fetchRides}
              disabled={loading}
              className="rounded-xl border border-blue-500/30 bg-blue-500/10 px-4 py-2 font-semibold text-blue-400 transition hover:bg-blue-500/20 disabled:opacity-50"
            >
              ↻ Refresh
            </button>
          </div>

          {loading && (
            <div className={`${cardClass} text-center text-slate-400`}>
              Loading rides...
            </div>
          )}

          {!loading && rides.length === 0 && (
            <div className={`${cardClass} py-12 text-center`}>
              <p className="text-4xl">🚘</p>
              <h3 className="mt-4 text-xl font-bold">
                No Rides Found
              </h3>
              <p className="mt-2 text-sm text-slate-400">
                Your booked rides will appear here.
              </p>
              <Link
                to="/book-ride"
                className="mt-5 inline-block rounded-xl bg-blue-600 px-5 py-3 font-semibold hover:bg-blue-700"
              >
                Book a Ride
              </Link>
            </div>
          )}

          <div className="space-y-5">

            {rides.map((ride) => (
              <article
                key={ride._id}
                className={`${cardClass} transition hover:border-blue-500/30`}
              >

                {/* Ride Header */}
                <div className="flex flex-wrap items-start justify-between gap-3">

                  <div>
                    <p className="text-xs font-semibold tracking-widest text-blue-400">
                      RIDENOW BOOKING
                    </p>

                    <h3 className="mt-2 text-lg font-bold md:text-xl">
                      {ride.pickup} → {ride.drop}
                    </h3>
                  </div>

                  <span className={`rounded-full border px-3 py-1 text-xs font-bold capitalize ${statusStyle(ride.status)}`}>
                    {ride.status}
                  </span>

                </div>

                {/* Ride Details */}
                <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">

                  <div className="rounded-xl bg-slate-950 p-3">
                    <p className="text-xs text-slate-500">Vehicle</p>
                    <p className="mt-1 font-semibold capitalize">
                      {ride.vehicleType}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-950 p-3">
                    <p className="text-xs text-slate-500">Distance</p>
                    <p className="mt-1 font-semibold">
                      {ride.km} KM
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-950 p-3">
                    <p className="text-xs text-slate-500">Fare</p>
                    <p className="mt-1 font-bold text-green-400">
                      ₹{ride.fare}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-950 p-3">
                    <p className="text-xs text-slate-500">Payment</p>
                    <p className={`mt-1 font-semibold ${
                      ride.paymentStatus === 'paid'
                        ? 'text-green-400'
                        : 'text-yellow-400'
                    }`}>
                      {ride.paymentStatus === 'paid' ? 'Paid' : 'Unpaid'}
                    </p>
                  </div>

                </div>

                <p className="mt-4 text-xs text-slate-500">
                  Booked: {new Date(ride.createdAt).toLocaleString()}
                </p>

                {/* Cancellation */}
                {['requested', 'accepted'].includes(ride.status) && (
                  <div className="mt-6 border-t border-slate-800 pt-5">

                    <h4 className="font-bold text-red-400">
                      Cancel Ride
                    </h4>

                    <label className="mb-2 mt-3 block text-sm text-slate-400">
                      Cancellation Reason
                    </label>

                    <input
                      type="text"
                      value={reasons[ride._id] || ''}
                      onChange={(e) =>
                        setReasons({
                          ...reasons,
                          [ride._id]: e.target.value
                        })
                      }
                      placeholder="Enter cancellation reason"
                      className={inputClass}
                    />

                    <button
                      onClick={() => cancelRide(ride._id)}
                      disabled={busyId === ride._id}
                      className="mt-3 rounded-xl bg-red-600 px-5 py-3 font-semibold transition hover:bg-red-700 disabled:opacity-50"
                    >
                      {busyId === ride._id
                        ? 'Processing...'
                        : 'Cancel Ride'}
                    </button>

                  </div>
                )}

                {/* Payment */}
                {ride.status === 'completed' &&
                  ride.paymentStatus !== 'paid' && (
                    <div className="mt-6 border-t border-slate-800 pt-5">

                      <h4 className="font-bold text-green-400">
                        💳 Payment Options
                      </h4>

                      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                        {paymentOptions.map((option) => (
                          <button
                            key={option.value}
                            onClick={() =>
                              setMethods({
                                ...methods,
                                [ride._id]: option.value
                              })
                            }
                            className={`rounded-xl border p-3 font-semibold transition ${
                              (methods[ride._id] || 'cash') === option.value
                                ? 'border-blue-400 bg-blue-600 text-white'
                                : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-blue-400'
                            }`}
                          >
                            {option.icon} {option.label}
                          </button>
                        ))}
                      </div>

                      <button
                        onClick={() =>
                          payRide(
                            ride._id,
                            methods[ride._id] || 'cash'
                          )
                        }
                        disabled={busyId === ride._id}
                        className="mt-4 w-full rounded-xl bg-green-600 p-3 font-bold transition hover:bg-green-700 disabled:opacity-50"
                      >
                        {busyId === ride._id
                          ? 'Processing...'
                          : `Confirm ${(methods[ride._id] || 'cash').toUpperCase()} Payment`}
                      </button>

                    </div>
                  )}

                {ride.paymentStatus === 'paid' && (
                  <div className="mt-4 rounded-xl border border-green-500/20 bg-green-500/10 p-3 text-sm text-green-400">
                    ✓ Payment completed ({ride.paymentMethod})
                  </div>
                )}

                {/* Rating */}
                {ride.status === 'completed' && !ride.rating && (
                  <div className="mt-6 border-t border-slate-800 pt-5">

                    <h4 className="font-bold text-yellow-400">
                      ⭐ Rate Your Ride
                    </h4>

                    <label className="mb-2 mt-3 block text-sm text-slate-400">
                      Your Rating
                    </label>

                    <select
                      value={ratings[ride._id] || '5'}
                      onChange={(e) =>
                        setRatings({
                          ...ratings,
                          [ride._id]: e.target.value
                        })
                      }
                      className={inputClass}
                    >
                      <option value="5">5 - Excellent</option>
                      <option value="4">4 - Very Good</option>
                      <option value="3">3 - Good</option>
                      <option value="2">2 - Average</option>
                      <option value="1">1 - Poor</option>
                    </select>

                    <label className="mb-2 mt-4 block text-sm text-slate-400">
                      Review (Optional)
                    </label>

                    <textarea
                      value={reviews[ride._id] || ''}
                      onChange={(e) =>
                        setReviews({
                          ...reviews,
                          [ride._id]: e.target.value
                        })
                      }
                      placeholder="Write your review..."
                      rows={3}
                      className={inputClass}
                    />

                    <button
                      onClick={() => rateRide(ride._id)}
                      disabled={busyId === ride._id}
                      className="mt-4 rounded-xl bg-blue-600 px-5 py-3 font-semibold transition hover:bg-blue-700 disabled:opacity-50"
                    >
                      {busyId === ride._id
                        ? 'Submitting...'
                        : 'Submit Rating'}
                    </button>

                  </div>
                )}

                {ride.rating && (
                  <div className="mt-5 rounded-xl border border-yellow-500/20 bg-yellow-500/10 p-4">
                    <p className="font-semibold text-yellow-400">
                      ⭐ Your Rating: {ride.rating}/5
                    </p>
                  </div>
                )}

              </article>
            ))}

          </div>
        </section>

      </main>
    </div>
  );
}

export default RideHistory;
