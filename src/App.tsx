import type { ReactElement } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import HomePage from './pages/HomePage';
import AuctionsPage from './pages/AuctionsPage';
import AuctionDetailPage from './pages/AuctionDetailPage';
import AuthPage from './pages/AuthPage';
import DashboardHomePage from './pages/dashboard/DashboardHomePage';
import DashboardAuctionFormPage from './pages/dashboard/DashboardAuctionFormPage';
import DashboardAuctionDetailPage from './pages/dashboard/DashboardAuctionDetailPage';
import DashboardApprovalsPage from './pages/dashboard/DashboardApprovalsPage';
import NotFoundPage from './pages/NotFoundPage';

function RequireHost({ children }: { children: ReactElement }) {
  const { profile, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <div className="app-loading">Preparing the auction rooms...</div>;
  }

  if (!profile) {
    return <Navigate to={`/auth?redirect=${encodeURIComponent(location.pathname)}`} replace />;
  }

  if (profile.role !== 'host' && profile.role !== 'admin') {
    return <Navigate to="/auctions" replace />;
  }

  return children;
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/auctions" element={<AuctionsPage />} />
      <Route path="/auctions/:slug" element={<AuctionDetailPage />} />
      <Route path="/auth" element={<AuthPage />} />
      <Route
        path="/dashboard"
        element={
          <RequireHost>
            <DashboardHomePage />
          </RequireHost>
        }
      />
      <Route
        path="/dashboard/auctions/new"
        element={
          <RequireHost>
            <DashboardAuctionFormPage />
          </RequireHost>
        }
      />
      <Route
        path="/dashboard/auctions/:id/edit"
        element={
          <RequireHost>
            <DashboardAuctionFormPage />
          </RequireHost>
        }
      />
      <Route
        path="/dashboard/auctions/:id"
        element={
          <RequireHost>
            <DashboardAuctionDetailPage />
          </RequireHost>
        }
      />
      <Route
        path="/dashboard/approvals"
        element={
          <RequireHost>
            <DashboardApprovalsPage />
          </RequireHost>
        }
      />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default App;
