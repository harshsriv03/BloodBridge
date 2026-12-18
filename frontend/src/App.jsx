import { useState } from 'react';
import './App.css';

const API = 'http://127.0.0.1:8000/api/donors';
const REQUEST_API = 'http://127.0.0.1:8000/api/requests';
const AUTH_API = 'http://127.0.0.1:8000/api/accounts';

const BLOOD_GROUPS = [
  'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'
];

function getErrorMessage(data) {
  if (!data) return 'Something went wrong.';
  if (typeof data.detail === 'string') return data.detail;

  return Object.entries(data)
    .map(([key, value]) => {
      const message = Array.isArray(value) ? value.join(', ') : value;
      return `${key}: ${message}`;
    })
    .join(' | ') || 'Something went wrong.';
}

function App() {
  const [showForm, setShowForm] = useState(false);
  const [showDonors, setShowDonors] = useState(false);
  const [showRequestForm, setShowRequestForm] = useState(false);
  const [showMyRequests, setShowMyRequests] = useState(false);
  const [showDashboard, setShowDashboard] = useState(false);
  const [dashboardDonorCount, setDashboardDonorCount] = useState(0);
  const [dashboardLoading, setDashboardLoading] = useState(false);

  const [donors, setDonors] = useState([]);
  const [myRequests, setMyRequests] = useState([]);

  const [loading, setLoading] = useState(false);
  const [requestLoading, setRequestLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  const [searchBloodGroup, setSearchBloodGroup] = useState('');
  const [searchCity, setSearchCity] = useState('');

  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [authLoading, setAuthLoading] = useState(false);
  const [authMessage, setAuthMessage] = useState('');

  const [authUser, setAuthUser] = useState(() => {
    try {
      return localStorage.getItem('bloodbridge_username') || '';
    } catch {
      return '';
    }
  });

  const [accessToken, setAccessToken] = useState(() => {
    try {
      return localStorage.getItem('bloodbridge_access') || '';
    } catch {
      return '';
    }
  });

  const [authForm, setAuthForm] = useState({
    username: '',
    email: '',
    password: '',
    confirm_password: '',
  });

  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    blood_group: '',
    city: '',
    address: '',
    is_available: true,
  });

  const [requestForm, setRequestForm] = useState({
    patient_name: '',
    contact_number: '',
    blood_group: '',
    units_required: 1,
    city: '',
    hospital_name: '',
    hospital_address: '',
    urgency: 'Normal',
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleRequestChange = (e) => {
    const { name, value } = e.target;

    setRequestForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleAuthChange = (e) => {
    const { name, value } = e.target;

    setAuthForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const openAuth = () => {
    setShowAuth(true);
    setAuthMode('login');
    setAuthMessage('');
    setMessage('');

    setAuthForm({
      username: '',
      email: '',
      password: '',
      confirm_password: '',
    });
  };

  const closeAuth = () => {
    setShowAuth(false);
    setAuthMessage('');
  };

  const switchAuthMode = (mode) => {
    setAuthMode(mode);
    setAuthMessage('');
  };

  const submitAuth = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthMessage('');

    const isSignup = authMode === 'signup';
    const endpoint = isSignup ? 'signup/' : 'login/';

    const payload = isSignup
      ? {
          username: authForm.username.trim(),
          email: authForm.email.trim(),
          password: authForm.password,
          confirm_password: authForm.confirm_password,
        }
      : {
          username: authForm.username.trim(),
          password: authForm.password,
        };

    try {
      const response = await fetch(`${AUTH_API}/${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(getErrorMessage(data));
      }

      if (isSignup) {
        setAuthMessage('Account created successfully! Please log in.');

        setAuthForm((prev) => ({
          ...prev,
          password: '',
          confirm_password: '',
        }));

        setAuthMode('login');
      } else {
        if (!data.access || !data.refresh) {
          throw new Error('Login response did not contain valid tokens.');
        }

        try {
          localStorage.setItem('bloodbridge_access', data.access);
          localStorage.setItem('bloodbridge_refresh', data.refresh);
          localStorage.setItem(
            'bloodbridge_username',
            authForm.username.trim()
          );
        } catch {
          throw new Error('Unable to save login session in this browser.');
        }

        setAccessToken(data.access);
        setAuthUser(authForm.username.trim());
        setAuthMessage('Login successful!');
        setShowAuth(false);
        setMessage(`Welcome, ${authForm.username.trim()}!`);
      }
    } catch (error) {
      setAuthMessage(error.message || 'Authentication failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('bloodbridge_access');
    localStorage.removeItem('bloodbridge_refresh');
    localStorage.removeItem('bloodbridge_username');

    setAccessToken('');
    setAuthUser('');
    setMyRequests([]);
    setShowMyRequests(false);
    setMessage('You have been logged out.');
    closeAuth();
  };

  const openDonorForm = () => {
    setShowForm(true);
    setShowDonors(false);
    setShowRequestForm(false);
    setShowMyRequests(false);
    setShowDashboard(false);
    setMessage('');
  };

  const openRequestForm = () => {
    setShowRequestForm(true);
    setShowForm(false);
    setShowDonors(false);
    setShowMyRequests(false);
    setShowDashboard(false);
    setMessage('');

    if (!accessToken) {
      setMessage('Please login first to submit a blood request.');
      openAuth();
    }
  };

  const openDonorSearch = () => {
    setShowDonors(true);
    setShowForm(false);
    setShowRequestForm(false);
    setShowMyRequests(false);
    setShowDashboard(false);
    setMessage('');

    setTimeout(() => {
      document
        .getElementById('donor-search-section')
        ?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const registerDonor = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const response = await fetch(`${API}/register/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(getErrorMessage(data));
      }

      setMessage('Donor registered successfully! Thank you for helping others.');

      setForm({
        full_name: '',
        phone: '',
        blood_group: '',
        city: '',
        address: '',
        is_available: true,
      });
    } catch (error) {
      setMessage(error.message || 'Unable to register donor.');
    } finally {
      setLoading(false);
    }
  };

  const submitBloodRequest = async (e) => {
    e.preventDefault();

    if (!accessToken) {
      setMessage('Please login first to submit a blood request.');
      openAuth();
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      const response = await fetch(`${REQUEST_API}/create/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify(requestForm),
      });

      const data = await response.json();

      if (response.status === 401) {
        throw new Error('Your session has expired. Please login again.');
      }

      if (!response.ok) {
        throw new Error(getErrorMessage(data));
      }

      setMessage(
        `Blood request submitted successfully! Request ID: ${data.id}`
      );

      setRequestForm({
        patient_name: '',
        contact_number: '',
        blood_group: '',
        units_required: 1,
        city: '',
        hospital_name: '',
        hospital_address: '',
        urgency: 'Normal',
      });

      await fetchMyRequests();
    } catch (error) {
      setMessage(error.message || 'Unable to submit blood request.');
    } finally {
      setLoading(false);
    }
  };

  const fetchMyRequests = async () => {
    if (!accessToken) {
      setMyRequests([]);
      return;
    }

    setRequestLoading(true);

    try {
      const response = await fetch(`${REQUEST_API}/my-requests/`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      const data = await response.json();

      if (response.status === 401) {
        throw new Error('Your session has expired. Please login again.');
      }

      if (!response.ok) {
        throw new Error(getErrorMessage(data));
      }

      setMyRequests(Array.isArray(data) ? data : data.results || []);
    } catch (error) {
      setMyRequests([]);
      setMessage(error.message || 'Unable to load your requests.');
    } finally {
      setRequestLoading(false);
    }
  };

  const openDashboard = async () => {
    if (!accessToken) {
      setMessage('Please login to view your dashboard.');
      openAuth();
      return;
    }

    setShowForm(false);
    setShowDonors(false);
    setShowRequestForm(false);
    setShowMyRequests(false);
    setShowDashboard(true);
    setMessage('');
    setDashboardLoading(true);

    try {
      const [requestsResponse, donorsResponse] = await Promise.all([
        fetch(`${REQUEST_API}/my-requests/`, {
          method: 'GET',
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
        fetch(`${API}/list/`),
      ]);

      const requestsData = await requestsResponse.json();
      const donorsData = await donorsResponse.json();

      if (requestsResponse.status === 401) {
        throw new Error('Your session has expired. Please login again.');
      }
      if (!requestsResponse.ok) {
        throw new Error(getErrorMessage(requestsData));
      }
      if (!donorsResponse.ok) {
        throw new Error('Unable to load registered donor statistics.');
      }

      setMyRequests(
        Array.isArray(requestsData) ? requestsData : requestsData.results || []
      );

      const donorList = Array.isArray(donorsData)
        ? donorsData
        : donorsData.results || [];

      setDashboardDonorCount(donorList.length);
    } catch (error) {
      setMessage(error.message || 'Unable to load dashboard.');
    } finally {
      setDashboardLoading(false);
    }

    setTimeout(() => {
      document
        .getElementById('dashboard-section')
        ?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const openMyRequests = async () => {
    if (!accessToken) {
      setMessage('Please login to view your blood requests.');
      openAuth();
      return;
    }

    setShowForm(false);
    setShowDonors(false);
    setShowRequestForm(false);
    setShowMyRequests(true);
    setShowDashboard(false);
    setMessage('');

    await fetchMyRequests();

    setTimeout(() => {
      document
        .getElementById('my-requests-section')
        ?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const findDonors = async () => {
    setLoading(true);
    setMessage('');
    setHasSearched(true);

    try {
      const params = new URLSearchParams();

      if (searchBloodGroup) {
        params.append('blood_group', searchBloodGroup);
      }

      if (searchCity.trim()) {
        params.append('city', searchCity.trim());
      }

      const response = await fetch(`${API}/list/?${params.toString()}`);

      if (!response.ok) {
        throw new Error('Unable to fetch donors.');
      }

      const data = await response.json();
      setDonors(Array.isArray(data) ? data : data.results || []);
    } catch (error) {
      setDonors([]);
      setMessage(error.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  const resetSearch = async () => {
    setSearchBloodGroup('');
    setSearchCity('');
    setLoading(true);
    setMessage('');
    setHasSearched(true);

    try {
      const response = await fetch(`${API}/list/`);

      if (!response.ok) {
        throw new Error('Unable to fetch donors.');
      }

      const data = await response.json();
      setDonors(Array.isArray(data) ? data : data.results || []);
    } catch (error) {
      setDonors([]);
      setMessage(error.message || 'Unable to reset search.');
    } finally {
      setLoading(false);
    }
  };

  const getStatusClass = (status) => {
    switch (status) {
      case 'Accepted':
        return 'status-accepted';
      case 'Completed':
        return 'status-completed';
      case 'Cancelled':
        return 'status-cancelled';
      default:
        return 'status-pending';
    }
  };

  return (
    <div className="app">
      {/* NAVBAR */}
      <nav className="navbar">
        <a href="#home" className="logo">
          <span className="logo-icon">+</span>
          Blood<span>Bridge</span>
        </a>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#about">About</a>
          <a href="#how-it-works">How It Works</a>

          {authUser && accessToken ? (
            <>
              <button
                className="login-btn"
                type="button"
                onClick={openDashboard}
              >
                Dashboard
              </button>

              <button
                className="login-btn"
                type="button"
                onClick={openMyRequests}
              >
                My Requests
              </button>

              <span className="nav-user">Hi, {authUser}</span>

              <button
                className="login-btn"
                type="button"
                onClick={logout}
              >
                Logout
              </button>
            </>
          ) : (
            <button
              className="login-btn"
              type="button"
              onClick={openAuth}
            >
              Login / Signup
            </button>
          )}
        </div>
      </nav>

      {/* AUTHENTICATION MODAL */}
      {showAuth && (
        <div className="auth-overlay">
          <div className="auth-card">
            <button
              type="button"
              className="auth-close"
              onClick={closeAuth}
              aria-label="Close"
            >
              ×
            </button>

            <span className="eyebrow">WELCOME TO BLOODBRIDGE</span>

            <h2>
              {authMode === 'login' ? 'Login to Your Account' : 'Create Account'}
            </h2>

            <div className="auth-tabs">
              <button
                type="button"
                className={authMode === 'login' ? 'active' : ''}
                onClick={() => switchAuthMode('login')}
              >
                Login
              </button>

              <button
                type="button"
                className={authMode === 'signup' ? 'active' : ''}
                onClick={() => switchAuthMode('signup')}
              >
                Signup
              </button>
            </div>

            <form className="donor-form auth-form" onSubmit={submitAuth}>
              <input
                type="text"
                name="username"
                placeholder="Username"
                value={authForm.username}
                onChange={handleAuthChange}
                autoComplete="username"
                required
              />

              {authMode === 'signup' && (
                <input
                  type="email"
                  name="email"
                  placeholder="Email Address"
                  value={authForm.email}
                  onChange={handleAuthChange}
                  autoComplete="email"
                  required
                />
              )}

              <input
                type="password"
                name="password"
                placeholder="Password"
                value={authForm.password}
                onChange={handleAuthChange}
                autoComplete={
                  authMode === 'login' ? 'current-password' : 'new-password'
                }
                required
              />

              {authMode === 'signup' && (
                <input
                  type="password"
                  name="confirm_password"
                  placeholder="Confirm Password"
                  value={authForm.confirm_password}
                  onChange={handleAuthChange}
                  autoComplete="new-password"
                  required
                />
              )}

              <button
                className="primary-btn"
                type="submit"
                disabled={authLoading}
              >
                {authLoading
                  ? 'Please wait...'
                  : authMode === 'login'
                    ? 'Login'
                    : 'Create Account'}
              </button>
            </form>

            {authMessage && (
              <p className="form-message">{authMessage}</p>
            )}

            <p className="auth-switch-text">
              {authMode === 'login'
                ? "Don't have an account? "
                : 'Already have an account? '}
              <button
                type="button"
                onClick={() =>
                  switchAuthMode(authMode === 'login' ? 'signup' : 'login')
                }
              >
                {authMode === 'login' ? 'Signup' : 'Login'}
              </button>
            </p>
          </div>
        </div>
      )}

      {/* HERO SECTION */}
      <header className="hero" id="home">
        <div className="hero-content">
          <span className="eyebrow">BE A LIFESAVER</span>

          <h1>
            Every Drop Counts.
            <br />
            <span>Every Donor Matters.</span>
          </h1>

          <p>
            BloodBridge connects people who need blood with registered
            donors. A small act of kindness can make a big difference.
          </p>

          <div className="hero-buttons">
            <button
              className="primary-btn"
              type="button"
              onClick={openDonorSearch}
            >
              Find Blood Donors
            </button>

            <button
              className="secondary-btn"
              type="button"
              onClick={openDonorForm}
            >
              Become a Donor
            </button>

            <button
              className="request-btn"
              type="button"
              onClick={openRequestForm}
            >
              Request Blood
            </button>
          </div>
        </div>
      </header>

      {/* STATS */}
      <section className="stats-section">
        <div className="stat-item">
          <h2>24/7</h2>
          <p>Emergency Support</p>
        </div>

        <div className="stat-item">
          <h2>8</h2>
          <p>Blood Groups</p>
        </div>

        <div className="stat-item">
          <h2>1</h2>
          <p>Life Can Be Saved</p>
        </div>
      </section>

      {/* ABOUT */}
      <section className="about-section" id="about">
        <span className="eyebrow">ABOUT BLOODBRIDGE</span>
        <h2>Connecting Donors. Saving Lives.</h2>

        <p>
          BloodBridge is an emergency blood donor finder platform that
          helps people search for registered blood donors by blood group
          and city. It aims to make donor discovery easier and faster.
        </p>
      </section>

      {/* HOW IT WORKS */}
      <section className="how-section" id="how-it-works">
        <span className="eyebrow">SIMPLE PROCESS</span>
        <h2>How BloodBridge Works</h2>

        <div className="how-grid">
          <article className="how-card">
            <span>01</span>
            <h3>Register</h3>
            <p>Donors register with their blood group and city.</p>
          </article>

          <article className="how-card">
            <span>02</span>
            <h3>Search</h3>
            <p>Search registered donors using blood group and city.</p>
          </article>

          <article className="how-card">
            <span>03</span>
            <h3>Request</h3>
            <p>Submit an emergency blood request with hospital details.</p>
          </article>
        </div>
      </section>

      {/* DONOR REGISTRATION */}
      {showForm && (
        <section className="action-section">
          <span className="eyebrow">JOIN OUR COMMUNITY</span>
          <h2>Become a Blood Donor</h2>

          <form className="donor-form" onSubmit={registerDonor}>
            <input
              type="text"
              name="full_name"
              placeholder="Full Name"
              value={form.full_name}
              onChange={handleChange}
              required
            />

            <input
              type="tel"
              name="phone"
              placeholder="Phone Number"
              value={form.phone}
              onChange={handleChange}
              required
            />

            <select
              name="blood_group"
              value={form.blood_group}
              onChange={handleChange}
              required
            >
              <option value="">Select Blood Group</option>
              {BLOOD_GROUPS.map((group) => (
                <option key={group} value={group}>{group}</option>
              ))}
            </select>

            <input
              type="text"
              name="city"
              placeholder="City"
              value={form.city}
              onChange={handleChange}
              required
            />

            <textarea
              name="address"
              placeholder="Address"
              value={form.address}
              onChange={handleChange}
              required
            />

            <label className="availability-label">
              <input
                type="checkbox"
                name="is_available"
                checked={form.is_available}
                onChange={handleChange}
              />
              Available for blood donation
            </label>

            <button
              className="primary-btn"
              type="submit"
              disabled={loading}
            >
              {loading ? 'Registering...' : 'Register as Donor'}
            </button>
          </form>

          {message && <p className="form-message">{message}</p>}
        </section>
      )}

      {/* BLOOD REQUEST FORM */}
      {showRequestForm && (
        <section className="action-section">
          <span className="eyebrow">EMERGENCY BLOOD REQUEST</span>
          <h2>Request Blood</h2>

          <form className="donor-form" onSubmit={submitBloodRequest}>
            <input
              type="text"
              name="patient_name"
              placeholder="Patient Name"
              value={requestForm.patient_name}
              onChange={handleRequestChange}
              required
            />

            <input
              type="tel"
              name="contact_number"
              placeholder="Contact Number"
              value={requestForm.contact_number}
              onChange={handleRequestChange}
              required
            />

            <select
              name="blood_group"
              value={requestForm.blood_group}
              onChange={handleRequestChange}
              required
            >
              <option value="">Select Blood Group</option>
              {BLOOD_GROUPS.map((group) => (
                <option key={group} value={group}>{group}</option>
              ))}
            </select>

            <input
              type="number"
              name="units_required"
              min="1"
              placeholder="Units Required"
              value={requestForm.units_required}
              onChange={handleRequestChange}
              required
            />

            <input
              type="text"
              name="city"
              placeholder="City"
              value={requestForm.city}
              onChange={handleRequestChange}
              required
            />

            <input
              type="text"
              name="hospital_name"
              placeholder="Hospital Name"
              value={requestForm.hospital_name}
              onChange={handleRequestChange}
              required
            />

            <textarea
              name="hospital_address"
              placeholder="Hospital Address"
              value={requestForm.hospital_address}
              onChange={handleRequestChange}
              required
            />

            <select
              name="urgency"
              value={requestForm.urgency}
              onChange={handleRequestChange}
            >
              <option value="Normal">Normal</option>
              <option value="Urgent">Urgent</option>
              <option value="Critical">Critical</option>
            </select>

            <button
              className="request-btn"
              type="submit"
              disabled={loading}
            >
              {loading ? 'Submitting...' : 'Submit Blood Request'}
            </button>
          </form>

          {message && <p className="form-message">{message}</p>}
        </section>
      )}

      {/* USER DASHBOARD */}
      {showDashboard && (
        <section className="action-section dashboard-section" id="dashboard-section">
          <span className="eyebrow">YOUR BLOODBRIDGE ACCOUNT</span>
          <h2>Welcome, {authUser}</h2>
          <p className="dashboard-intro">
            Here is a quick overview of your BloodBridge activity.
          </p>

          {dashboardLoading ? (
            <p className="search-status">Loading your dashboard...</p>
          ) : (
            <>
              <div className="dashboard-stats">
                <article className="dashboard-stat-card">
                  <span className="dashboard-stat-icon">🩸</span>
                  <h3>{myRequests.length}</h3>
                  <p>Total Requests</p>
                </article>

                <article className="dashboard-stat-card">
                  <span className="dashboard-stat-icon">⏳</span>
                  <h3>{myRequests.filter((item) => item.status === 'Pending').length}</h3>
                  <p>Pending Requests</p>
                </article>

                <article className="dashboard-stat-card">
                  <span className="dashboard-stat-icon">✅</span>
                  <h3>{myRequests.filter((item) => item.status === 'Completed').length}</h3>
                  <p>Completed Requests</p>
                </article>

                <article className="dashboard-stat-card">
                  <span className="dashboard-stat-icon">🤝</span>
                  <h3>{dashboardDonorCount}</h3>
                  <p>Registered Donors</p>
                </article>
              </div>

              <div className="dashboard-recent">
                <div className="dashboard-heading-row">
                  <h3>Recent Blood Requests</h3>
                  <button
                    className="secondary-btn"
                    type="button"
                    onClick={openMyRequests}
                  >
                    View All
                  </button>
                </div>

                {myRequests.length === 0 ? (
                  <p className="search-status">
                    You have not submitted any blood requests yet.
                  </p>
                ) : (
                  <div className="donor-grid">
                    {myRequests.slice(0, 3).map((request) => (
                      <article className="donor-card" key={request.id}>
                        <span className="donor-blood">{request.blood_group}</span>
                        <h3>Request #{request.id}</h3>
                        <p><strong>City:</strong> {request.city}</p>
                        <p><strong>Hospital:</strong> {request.hospital_name}</p>
                        <p>
                          <strong>Status:</strong>{' '}
                          <span className={getStatusClass(request.status)}>
                            {request.status}
                          </span>
                        </p>
                        <small>
                          {new Date(request.created_at).toLocaleString()}
                        </small>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {message && <p className="form-message">{message}</p>}

          <p className="safety-note">
            Donor counts are based on the donor list currently returned by the API.
            Always confirm donor eligibility, availability and compatibility with
            a hospital or licensed blood bank.
          </p>
        </section>
      )}

      {/* MY REQUESTS */}
      {showMyRequests && (
        <section className="action-section" id="my-requests-section">
          <span className="eyebrow">YOUR BLOOD REQUESTS</span>
          <h2>My Requests</h2>

          <button
            className="secondary-btn"
            type="button"
            onClick={fetchMyRequests}
            disabled={requestLoading}
          >
            {requestLoading ? 'Refreshing...' : 'Refresh Requests'}
          </button>

          {requestLoading && (
            <p className="search-status">Loading your requests...</p>
          )}

          {!requestLoading && myRequests.length === 0 && (
            <p className="search-status">
              You have not submitted any blood requests yet.
            </p>
          )}

          {!requestLoading && myRequests.length > 0 && (
            <div className="donor-grid">
              {myRequests.map((request) => (
                <article className="donor-card" key={request.id}>
                  <span className="donor-blood">
                    {request.blood_group}
                  </span>

                  <h3>Request #{request.id}</h3>
                  <p><strong>Patient:</strong> {request.patient_name}</p>
                  <p><strong>City:</strong> {request.city}</p>
                  <p><strong>Hospital:</strong> {request.hospital_name}</p>
                  <p><strong>Units:</strong> {request.units_required}</p>
                  <p><strong>Urgency:</strong> {request.urgency}</p>

                  <p>
                    <strong>Status:</strong>{' '}
                    <span className={getStatusClass(request.status)}>
                      {request.status}
                    </span>
                  </p>

                  <small>
                    Submitted: {new Date(request.created_at).toLocaleString()}
                  </small>
                </article>
              ))}
            </div>
          )}

          <p className="safety-note">
            Request status is updated by the BloodBridge administrator.
            Confirm blood availability and compatibility with a hospital
            or licensed blood bank.
          </p>
        </section>
      )}

      {/* DONOR SEARCH SECTION */}
      {showDonors && (
        <section className="action-section" id="donor-search-section">
          <span className="eyebrow">COMMUNITY DONORS</span>
          <h2>Available Registered Donors</h2>

          <p>
            Search potential blood donors using blood group and city.
          </p>

          <div className="donor-search">
            <div className="search-controls">
              <select
                value={searchBloodGroup}
                onChange={(e) => setSearchBloodGroup(e.target.value)}
              >
                <option value="">All Blood Groups</option>
                {BLOOD_GROUPS.map((group) => (
                  <option key={group} value={group}>{group}</option>
                ))}
              </select>

              <input
                type="text"
                placeholder="Enter city"
                value={searchCity}
                onChange={(e) => setSearchCity(e.target.value)}
              />

              <button
                className="primary-btn"
                type="button"
                onClick={findDonors}
                disabled={loading}
              >
                {loading ? 'Searching...' : 'Search Donors'}
              </button>

              <button
                className="secondary-btn"
                type="button"
                onClick={resetSearch}
                disabled={loading}
              >
                Reset
              </button>
            </div>

            {loading && (
              <p className="search-status">Loading donors...</p>
            )}

            {hasSearched && !loading && donors.length === 0 && (
              <p className="search-status">
                No available donors found for this search.
              </p>
            )}

            {!loading && donors.length > 0 && (
              <>
                <h3 className="results-heading">
                  Donor Search Results
                  <span>{donors.length} Found</span>
                </h3>

                <div className="donor-grid">
                  {donors.map((donor) => (
                    <article className="donor-card" key={donor.id}>
                      <span className="donor-blood">
                        {donor.blood_group}
                      </span>

                      <h3>{donor.city}</h3>
                      <p>Registered donor #{donor.id}</p>

                      <small>
                        <span className="live-dot"></span>
                        {donor.is_available ? 'Available' : 'Unavailable'}
                      </small>
                    </article>
                  ))}
                </div>
              </>
            )}
          </div>

          {message && <p className="form-message">{message}</p>}

          <p className="safety-note">
            These listings are preliminary. Confirm donor availability,
            eligibility and blood compatibility with a hospital or blood bank.
          </p>
        </section>
      )}

      {/* GENERAL MESSAGE */}
      {message &&
        !showForm &&
        !showRequestForm &&
        !showDonors &&
        !showMyRequests &&
        !showDashboard && (
          <p className="form-message">{message}</p>
        )}

      {/* FOOTER */}
      <footer className="footer">
        <a href="#home" className="logo">
          <span className="logo-icon">+</span>
          Blood<span>Bridge</span>
        </a>

        <p>Connecting donors. Saving lives.</p>

        <small>
          © {new Date().getFullYear()} BloodBridge. All rights reserved.
        </small>
      </footer>
    </div>
  );
}

export default App;