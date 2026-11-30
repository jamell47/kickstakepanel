import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import AdminLayout from './layouts/AdminLayout';
import LoginPage from './pages/Login';
import OverviewPage from './pages/Overview';
import UsersPage from './pages/Users';
import ChallengesPage from './pages/Challenges';
import MatchesPage from './pages/Matches';
import MatchReviewsPage from './pages/MatchReviews';
import MatchReviewPage from './pages/MatchReview';
import TournamentsPage from './pages/Tournaments';
import SocialPage from './pages/Social';
import WalletPage from './pages/Wallet';
import DepositsPage from './pages/Deposits';
import WithdrawalsPage from './pages/Withdrawals';
import AiRefereePage from './pages/AiReferee';
import DisputesPage from './pages/Disputes';
import NotificationsPage from './pages/NotificationsCenter';
import SettingsPage from './pages/Settings';
import AuditLogsPage from './pages/AuditLogs';
import PermissionsPage from './pages/Permissions';
import RiskPage from './pages/Risk';
import FullScreenLoader from './components/ui/FullScreenLoader';

function Protected({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <FullScreenLoader />;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <Protected>
            <AdminLayout />
          </Protected>
        }
      >
        <Route index element={<OverviewPage />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="challenges" element={<ChallengesPage />} />
        <Route path="matches" element={<MatchesPage />} />
        <Route path="match-reviews" element={<MatchReviewsPage />} />
        <Route path="match-reviews/:matchId" element={<MatchReviewPage />} />
        <Route path="tournaments" element={<TournamentsPage />} />
        <Route path="social" element={<SocialPage />} />
        <Route path="wallet" element={<WalletPage />} />
        <Route path="deposits" element={<DepositsPage />} />
        <Route path="withdrawals" element={<WithdrawalsPage />} />
        <Route path="ai-referee" element={<AiRefereePage />} />
        <Route path="disputes" element={<DisputesPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="audit-logs" element={<AuditLogsPage />} />
        <Route path="permissions" element={<PermissionsPage />} />
        <Route path="risk" element={<RiskPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

