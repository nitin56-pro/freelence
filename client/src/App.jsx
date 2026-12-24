import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

// Context
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';

// Components
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';

// Pages
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Jobs from './pages/Jobs';
import JobDetail from './pages/JobDetail';
import PostJob from './pages/PostJob';
import Profile from './pages/Profile';
import AdminPanel from './pages/AdminPanel';
import FreelancerProfile from './pages/FreelancerProfile';
import Freelancers from './pages/Freelancers';
import ServiceDetail from './pages/ServiceDetail';
import Messages from './pages/Messages';
import Notifications from './pages/Notifications';
import Payments from './pages/Payments';
import ForgotPassword from './pages/ForgotPassword';
import PrivacyPolicy from './pages/PrivacyPolicy';
import Terms from './pages/Terms';
import ResetPassword from './pages/ResetPassword';
import VerifyEmail from './pages/VerifyEmail';
import AccountSecurity from './pages/AccountSecurity';
import Services from './pages/Services';
import PostService from './pages/PostService';

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
        <div className="flex flex-col min-h-screen">
          <Navbar />
          
          {/* Main content wrapper with flex-grow to push footer down */}
          <main className="flex-grow">
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/verify-email" element={<VerifyEmail />} />
              <Route path="/privacy" element={<PrivacyPolicy />} />
              <Route path="/terms" element={<Terms />} />
              <Route path="/jobs" element={<Jobs />} />
              <Route path="/jobs/:id" element={<JobDetail />} />
              <Route path="/services/:id" element={<ServiceDetail />} />
              <Route path="/services" element={<Services />} />
              <Route path="/freelancers/:id" element={<FreelancerProfile />} />
              <Route path="/freelancers" element={<Freelancers />} />
              
              {/* Protected Routes (require login) */}
              <Route element={<ProtectedRoute />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/post-job" element={<PostJob />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/admin" element={<AdminPanel />} />
                <Route path="/messages" element={<Messages />} />
                <Route path="/notifications" element={<Notifications />} />
                <Route path="/payments" element={<Payments />} />
                <Route path="/security" element={<AccountSecurity />} />
                <Route path="/post-service" element={<PostService />} />
              </Route>
            </Routes>
          </main>
          
          <Footer />
        </div>
        {/* Toast notifications container */}
        <Toaster position="top-right" />
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
