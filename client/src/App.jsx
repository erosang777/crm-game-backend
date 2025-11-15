import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import AgentDashboard from './pages/agent/Dashboard';
import Generate from './pages/agent/Generate';
import Reports from './pages/agent/Reports';
import FollowUp from './pages/agent/FollowUp';
import AdminDashboard from './pages/admin/Dashboard';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        
        {/* Agent Routes */}
        <Route path="/agent/dashboard" element={<AgentDashboard />} />
        <Route path="/agent/generate" element={<Generate />} />
        <Route path="/agent/reports" element={<Reports />} />
        <Route path="/agent/followup" element={<FollowUp />} />
        
        {/* Admin Routes */}
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        
        {/* Supervisor Routes */}
        <Route path="/supervisor/dashboard" element={<AdminDashboard />} />
        
        {/* Catch all */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
