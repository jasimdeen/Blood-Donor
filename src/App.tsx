import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AdminLayout } from './components/AdminLayout.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { ProtectedRoute } from './components/ProtectedRoute.tsx';
import { PublicLayout } from './components/PublicLayout.tsx';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage.tsx';
import { AdminCampsPage } from './pages/admin/AdminCampsPage.tsx';
import { AdminDonorsPage } from './pages/admin/AdminDonorsPage.tsx';
import { AdminLoginPage } from './pages/admin/AdminLoginPage.tsx';
import { AdminMessagesPage } from './pages/admin/AdminMessagesPage.tsx';
import { AdminProfilePage } from './pages/admin/AdminProfilePage.tsx';
import { AdminRequestsPage } from './pages/admin/AdminRequestsPage.tsx';
import { AboutPage } from './pages/public/AboutPage.tsx';
import { BecomeDonorPage } from './pages/public/BecomeDonorPage.tsx';
import { CampsPage } from './pages/public/CampsPage.tsx';
import { CompatibilityPage } from './pages/public/CompatibilityPage.tsx';
import { ContactPage } from './pages/public/ContactPage.tsx';
import { FaqPage } from './pages/public/FaqPage.tsx';
import { FindDonorsPage } from './pages/public/FindDonorsPage.tsx';
import { HomePage } from './pages/public/HomePage.tsx';
import { MyRequestsPage } from './pages/public/MyRequestsPage.tsx';
import { NotFoundPage } from './pages/public/NotFoundPage.tsx';
import { PrivacyPolicyPage } from './pages/public/PrivacyPolicyPage.tsx';
import { RequestBloodPage } from './pages/public/RequestBloodPage.tsx';
import { TermsPage } from './pages/public/TermsPage.tsx';
import { supabase } from './services/supabaseClient.ts';
import { broadcastVerifiedEmailSession } from './services/userAuth.ts';

function EmailVerificationSync() {
  useEffect(() => {
    if (!supabase) return;
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (
        event === 'SIGNED_IN' &&
        session?.access_token &&
        session?.refresh_token &&
        session.user?.email &&
        session.user.app_metadata?.role !== 'admin'
      ) {
        const hasAuthParams =
          window.location.hash.includes('access_token=') ||
          window.location.search.includes('code=');
        if (hasAuthParams) {
          broadcastVerifiedEmailSession({
            access_token: session.access_token,
            refresh_token: session.refresh_token,
            email: session.user.email,
            ts: Date.now(),
          });
          window.history.replaceState(
            {},
            document.title,
            `${window.location.pathname}${window.location.search}`
          );
        }
      }
    });
    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);
  return null;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <ErrorBoundary>
      <EmailVerificationSync />
      <ScrollToTop />
      <Routes>
        {/* Public Pages */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/find-donors" element={<FindDonorsPage />} />
          <Route path="/become-donor" element={<BecomeDonorPage />} />
          <Route path="/my-requests" element={<MyRequestsPage />} />
          <Route path="/request-blood" element={<RequestBloodPage />} />
          <Route path="/camps" element={<CampsPage />} />
          <Route path="/compatibility" element={<CompatibilityPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/faq" element={<FaqPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        {/* Admin Auth */}
        <Route path="/admin/login" element={<AdminLoginPage />} />

        {/* Protected Admin Panel */}
        <Route path="/admin" element={<ProtectedRoute />}>
          <Route element={<AdminLayout />}>
            <Route index element={<Navigate to="/admin/login" replace />} />
            <Route path="dashboard" element={<AdminDashboardPage />} />
            <Route path="requests" element={<AdminRequestsPage />} />
            <Route path="donors" element={<AdminDonorsPage />} />
            <Route path="camps" element={<AdminCampsPage />} />
            <Route path="messages" element={<AdminMessagesPage />} />
            <Route path="profile" element={<AdminProfilePage />} />
          </Route>
        </Route>
      </Routes>
    </ErrorBoundary>
  );
}
