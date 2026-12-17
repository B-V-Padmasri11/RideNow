
import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api.js';

function DriverApplication() {
  const [form, setForm] = useState({
    phone: '',
    licenceNo: '',
    vehicleType: 'bike',
    vehicleNo: '',
    vehicleModel: ''
  });

  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const response = await api.post('/admin/apply-driver', form);

      setMessage(
        response.data.message ||
        'Your driver application was submitted successfully!'
      );

      setSubmitted(true);
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
        'Driver application failed. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen p-6 flex items-center justify-center bg-slate-950 text-white">
      <div className="max-w-xl w-full p-8 rounded-2xl border border-slate-800 bg-slate-900">

        {submitted ? (
          <div className="text-center">
            <div className="text-5xl mb-4">✅</div>

            <h1 className="text-3xl font-bold text-green-400">
              Application Submitted!
            </h1>

            <p className="text-slate-300 mt-4">
              {message}
            </p>

            <p className="text-slate-400 mt-3">
              Your application is waiting for Admin approval.
              You can log in after your application is approved.
            </p>

            <Link
              to="/"
              className="inline-block mt-7 bg-blue-600 hover:bg-blue-700 px-6 py-3 rounded-xl font-bold"
            >
              Back to Welcome Page
            </Link>
          </div>
        ) : (
          <>
            <h1 className="text-3xl font-bold text-blue-400 text-center">
              Driver Registration
            </h1>

            <p className="text-slate-400 text-center mt-2">
              Apply to become a RideNow driver
            </p>

            <form onSubmit={handleSubmit}>
              <label className="block mt-6 mb-2">
                Phone Number
              </label>

              <input
                type="tel"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                pattern="[0-9]{10}"
                maxLength={10}
                required
                className="w-full p-3 rounded-lg bg-slate-800"
                placeholder="Enter 10-digit phone number"
              />

              <label className="block mt-4 mb-2">
                Driving Licence Number
              </label>

              <input
                type="text"
                name="licenceNo"
                value={form.licenceNo}
                onChange={handleChange}
                required
                className="w-full p-3 rounded-lg bg-slate-800"
                placeholder="Enter licence number"
              />

              <label className="block mt-4 mb-2">
                Vehicle Type
              </label>

              <select
                name="vehicleType"
                value={form.vehicleType}
                onChange={handleChange}
                className="w-full p-3 rounded-lg bg-slate-800"
              >
                <option value="bike">Bike</option>
                <option value="auto">Auto</option>
                <option value="cab">Cab</option>
              </select>

              <label className="block mt-4 mb-2">
                Vehicle Number
              </label>

              <input
                type="text"
                name="vehicleNo"
                value={form.vehicleNo}
                onChange={handleChange}
                required
                className="w-full p-3 rounded-lg bg-slate-800"
                placeholder="Enter vehicle number"
              />

              <label className="block mt-4 mb-2">
                Vehicle Model
              </label>

              <input
                type="text"
                name="vehicleModel"
                value={form.vehicleModel}
                onChange={handleChange}
                className="w-full p-3 rounded-lg bg-slate-800"
                placeholder="Enter vehicle model"
              />

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-6 bg-blue-600 hover:bg-blue-700 p-3 rounded-lg font-bold disabled:opacity-50"
              >
                {loading ? 'Submitting...' : 'Submit Application'}
              </button>
            </form>

            {message && (
              <p className="text-center text-red-400 mt-4">
                {message}
              </p>
            )}

            <Link
              to="/"
              className="block text-center text-blue-400 mt-5"
            >
              ← Back to Welcome Page
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

export default DriverApplication;
