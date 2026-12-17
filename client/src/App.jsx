
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from 'react-router-dom';

import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Welcome from './pages/Welcome.jsx';

import BookRide from './pages/BookRide.jsx';
import RideHistory from './pages/RideHistory.jsx';
import RiderDashboard from './pages/RiderDashboard.jsx';
import DriverDashboard from './pages/DriverDashboard.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import DriverApplication from './pages/DriverApplication.jsx';
import Profile from './pages/Profile.jsx';

import { useAuth } from './context/AuthContext.jsx';

function App() {
  const { user } = useAuth();

  return (
    <BrowserRouter>
      <Routes>

        <Route
          path="/"
          element={
            user ? (
              user.role === 'admin' ? (
                <Navigate to="/admin" replace />
              ) : user.role === 'driver' ? (
                <Navigate to="/driver" replace />
              ) : (
                <Navigate to="/rider" replace />
              )
            ) : (
              <Welcome />
            )
          }
        />

        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route
          path="/profile"
          element={
            user
              ? <Profile />
              : <Navigate to="/login" replace />
          }
        />

        <Route
          path="/rider"
          element={
            user?.role === 'rider'
              ? <RiderDashboard />
              : <Navigate to="/login" replace />
          }
        />

        <Route
          path="/book-ride"
          element={
            user?.role === 'rider'
              ? <BookRide />
              : <Navigate to="/login" replace />
          }
        />

        <Route
          path="/ride-history"
          element={
            user?.role === 'rider'
              ? <RideHistory />
              : <Navigate to="/login" replace />
          }
        />

        <Route
          path="/driver-application"
          element={
            user?.role === 'rider'
              ? <DriverApplication />
              : <Navigate to="/login" replace />
          }
        />

        <Route
          path="/driver"
          element={
            user?.role === 'driver'
              ? <DriverDashboard />
              : <Navigate to="/login" replace />
          }
        />

        <Route
          path="/admin"
          element={
            user?.role === 'admin'
              ? <AdminDashboard />
              : <Navigate to="/login" replace />
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
