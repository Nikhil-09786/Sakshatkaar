import { BrowserRouter as Router, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';
import InterviewRoom from './pages/InterviewRoom';
import InterviewSetup from './pages/InterviewSetup';
import Report from './pages/Report';
import SampleReport from './pages/SampleReport';

const LoggedInOnly = () => (localStorage.getItem('token') ? <Outlet /> : <Navigate to="/" replace />);

export default function App() {
    return (
        <Router>
            <Routes>
                <Route path="/" element={<AuthPage />} />
                <Route path="/sample" element={<SampleReport />} />
                <Route element={<LoggedInOnly />}>
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/setup" element={<InterviewSetup />} />
                    <Route path="/interview" element={<InterviewRoom />} />
                    <Route path="/report/:id" element={<Report />} />
                </Route>
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </Router>
    );
}
