import { lazy, Suspense, useEffect } from "react";
import { Route, Routes } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import "../style/App.css";
import SharedLayout from "../sharedlayout/SharedLayout";
import ProtectedRoute from "../components/auth/ProtectedRoute";
import { loadUser } from "../store/slices/authSlice";

const HomePage = lazy(() => import("../pages/HomePage"));
const LoginPage = lazy(() => import("../pages/LoginPage"));
const RegisterPage = lazy(() => import("../pages/RegisterPage"));
const UserProfile = lazy(() => import("../pages/UserProfile"));
const CampaignsPage = lazy(() => import("../pages/CampaignsPage"));
const CampaignDetailsPage = lazy(() => import("../pages/CampaignDetailsPage"));
const AboutPage = lazy(() => import("../pages/About"));
const CampaignCreationPage = lazy(() => import("../pages/CampaignCreationPage"));
const Activate = lazy(() => import("../pages/Activate"));
const ResetPassword = lazy(() => import("../pages/ResetPassword"));
const ResetPasswordConfirm = lazy(() => import("../pages/ResetPasswordConfirm"));
const AdminDashboardPage = lazy(() => import("../pages/AdminDashboardPage"));
const NotFoundPage = lazy(() => import("../pages/NotFoundPage"));

function PageLoader() {
  return (
    <div className="d-flex justify-content-center align-items-center py-5 my-5">
      <div className="spinner-border text-success" role="status">
        <span className="visually-hidden">Loading...</span>
      </div>
    </div>
  );
}

function App() {
  const dispatch = useDispatch();
  const { isAuthenticated, user } = useSelector((state) => state.auth);

  useEffect(() => {
    if (isAuthenticated && !user) {
      dispatch(loadUser());
    }
  }, [dispatch, isAuthenticated, user]);

  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<SharedLayout />}>
          <Route index element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/activate/:uid/:token" element={<Activate />} />
          <Route path="/users/activate/:uid/:token" element={<Activate />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route
            path="/password/reset/confirm/:uid/:token"
            element={<ResetPasswordConfirm />}
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <UserProfile />
              </ProtectedRoute>
            }
          />
          <Route path="/campaigns" element={<CampaignsPage />} />
          <Route path="/campaigns/:id" element={<CampaignDetailsPage />} />
          <Route
            path="/campaigns/create"
            element={
              <ProtectedRoute>
                <CampaignCreationPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/campaigns/:id/edit"
            element={
              <ProtectedRoute>
                <CampaignCreationPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin-panel"
            element={
              <ProtectedRoute>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route path="/about" element={<AboutPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}

export default App;
