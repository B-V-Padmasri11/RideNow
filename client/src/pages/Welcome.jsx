
import { useNavigate } from 'react-router-dom';

function Welcome() {
  const navigate = useNavigate();

  return (
    <div style={styles.page}>
      <nav style={styles.navbar}>
        <h1 style={styles.logo}>
          Ride<span style={{ color: '#60a5fa' }}>Now</span>
        </h1>
        <span style={styles.tagline}>Your Journey, Your Way</span>
      </nav>

      <main style={styles.main}>
        <h1 style={styles.heading}>Welcome to RideNow!</h1>

        <p style={styles.subtitle}>
          Choose your experience and get started with us.
        </p>

        <div style={styles.cards}>

          {/* Rider Card */}
          <div style={styles.card}>
            <img
              src="https://images.unsplash.com/photo-1558981806-ec527fa84c39?w=700"
              alt="Motorcycle"
              style={styles.image}
            />

            <h2 style={styles.cardTitle}>Ride with RideNow</h2>

            <p style={styles.description}>
              Book Bikes, Autos and Cars for your journey.
            </p>

            <button
              style={styles.button}
              onClick={() => navigate('/login?role=rider')}
            >
              Rider Login
            </button>

            <button
              style={styles.registerButton}
              onClick={() => navigate('/register?role=rider')}
            >
              Register as Rider
            </button>
          </div>

          {/* Driver Card */}
          <div style={styles.card}>
            <img
              src="https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?w=700"
              alt="Driver"
              style={styles.image}
            />

            <h2 style={styles.cardTitle}>Drive with RideNow</h2>

            <p style={styles.description}>
              Accept rides, manage trips and earn with RideNow.
            </p>

            <button
              style={styles.button}
              onClick={() => navigate('/login?role=driver')}
            >
              Driver Login
            </button>

            <button
              style={styles.registerButton}
              onClick={() => navigate('/register?role=driver')}
            >
              Apply as Driver
            </button>
          </div>

        </div>
      </main>

      <footer style={styles.footer}>
        © 2026 RideNow. Your journey starts here.
      </footer>
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #0f172a, #172554, #1e3a8a)',
    color: 'white',
    fontFamily: 'Arial, sans-serif',
    display: 'flex',
    flexDirection: 'column',
  },

  navbar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '20px 7%',
    flexWrap: 'wrap',
  },

  logo: {
    fontSize: '30px',
    margin: 0,
    fontWeight: 'bold',
  },

  tagline: {
    color: '#cbd5e1',
    fontSize: '14px',
  },

  main: {
    flex: 1,
    textAlign: 'center',
    padding: '45px 20px',
  },

  heading: {
    fontSize: 'clamp(30px, 5vw, 48px)',
    marginBottom: '12px',
  },

  subtitle: {
    color: '#cbd5e1',
    fontSize: '17px',
    marginBottom: '45px',
  },

  cards: {
    display: 'flex',
    justifyContent: 'center',
    gap: '30px',
    flexWrap: 'wrap',
  },

  card: {
    background: '#ffffff',
    color: '#0f172a',
    width: 'min(100%, 370px)',
    borderRadius: '20px',
    padding: '18px',
    boxSizing: 'border-box',
    boxShadow: '0 15px 35px rgba(0,0,0,0.25)',
  },

  image: {
    width: '100%',
    height: '210px',
    objectFit: 'cover',
    borderRadius: '14px',
  },

  cardTitle: {
    marginTop: '18px',
    fontSize: '23px',
    fontWeight: 'bold',
  },

  description: {
    color: '#64748b',
    fontSize: '14px',
    margin: '10px 0 15px',
  },

  button: {
    width: '100%',
    padding: '14px',
    marginTop: '8px',
    border: 'none',
    borderRadius: '10px',
    background: '#2563eb',
    color: 'white',
    fontSize: '16px',
    fontWeight: 'bold',
    cursor: 'pointer',
  },

  registerButton: {
    width: '100%',
    padding: '14px',
    marginTop: '10px',
    border: '2px solid #2563eb',
    borderRadius: '10px',
    background: 'white',
    color: '#2563eb',
    fontSize: '16px',
    fontWeight: 'bold',
    cursor: 'pointer',
  },

  footer: {
    textAlign: 'center',
    padding: '20px',
    color: '#cbd5e1',
    fontSize: '13px',
  },
};

export default Welcome;
