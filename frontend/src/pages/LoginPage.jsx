import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { loginUser, clearError } from "../store/slices/authSlice";
import { formatApiError } from "../utils/formatError";

export default function LoginPage() {
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [formErrors, setFormErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = location.state?.from?.pathname || "/";

  const { loading, error, isAuthenticated } = useSelector((state) => state.auth);

  useEffect(() => {
    if (isAuthenticated) {
      navigate(fromPath, { replace: true });
    }
    return () => {
      dispatch(clearError());
    };
  }, [isAuthenticated, navigate, fromPath, dispatch]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validateForm = () => {
    const errors = {};
    if (!formData.email.trim()) {
      errors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      errors.email = "Email is invalid";
    }
    if (!formData.password) {
      errors.password = "Password is required";
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validateForm()) {
      dispatch(
        loginUser({
          email: formData.email.trim(),
          password: formData.password,
        })
      );
    }
  };

  return (
    <section className="od-auth-bg d-flex align-items-center py-5">
      <div className="container">
        <div className="od-auth-split mx-auto" style={{ maxWidth: "960px" }}>
          <div className="row g-0">
            {/* Left Brand Showcase Panel */}
            <div className="col-lg-5 d-none d-lg-flex flex-column justify-content-between p-5 od-banner-mesh text-white">
              <div>
                <div className="d-flex align-items-center gap-2 mb-4">
                  <span className="od-brand-icon">
                    <img src="/donate.png" alt="" width="26" height="26" />
                  </span>
                  <span className="fw-bold fs-5 text-white display-font">
                    Optimal<span style={{ color: "var(--brand-400)" }}>Donor</span>
                  </span>
                </div>
                <h2 className="h3 fw-bold text-white mb-3" style={{ lineHeight: 1.25 }}>
                  Welcome back to your impact hub.
                </h2>
                <p className="small text-white-50 mb-0" style={{ lineHeight: 1.7 }}>
                  Track every donation, manage your active fundraisers, and connect directly with
                  supporters around the world.
                </p>
              </div>

              <div className="d-flex flex-column gap-3 mt-4">
                <div className="d-flex align-items-center gap-3 small">
                  <span
                    className="rounded-circle d-inline-flex align-items-center justify-content-center flex-shrink-0"
                    style={{ width: "34px", height: "34px", background: "rgba(52, 211, 153, 0.2)", color: "var(--brand-400)" }}
                  >
                    <i className="fa-solid fa-shield-halved" aria-hidden="true"></i>
                  </span>
                  <span className="text-white-50">JWT-secured sessions &amp; transparent tracking</span>
                </div>
                <div className="d-flex align-items-center gap-3 small">
                  <span
                    className="rounded-circle d-inline-flex align-items-center justify-content-center flex-shrink-0"
                    style={{ width: "34px", height: "34px", background: "rgba(52, 211, 153, 0.2)", color: "var(--brand-400)" }}
                  >
                    <i className="fa-solid fa-bolt" aria-hidden="true"></i>
                  </span>
                  <span className="text-white-50">Launch &amp; update campaigns in minutes</span>
                </div>
              </div>
            </div>

            {/* Right Form Panel */}
            <div className="col-lg-7 p-4 p-md-5">
              <div className="mb-4">
                <span className="od-section-kicker d-block mb-1">Sign In</span>
                <h1 className="h3 fw-bold mb-1">Access your account</h1>
                <p className="text-muted small mb-0">
                  Enter your credentials below to continue.
                </p>
              </div>

              {error && (
                <div className="alert alert-danger rounded-3 small d-flex align-items-center gap-2" role="alert">
                  <i className="fa-solid fa-circle-exclamation" aria-hidden="true"></i>
                  <span>{formatApiError(error, "Invalid email or password.")}</span>
                </div>
              )}

              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label className="form-label" htmlFor="email">
                    Email address
                  </label>
                  <div className="od-field-wrap">
                    <i className="fa-regular fa-envelope od-field-icon" aria-hidden="true"></i>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      placeholder="you@example.com"
                      autoComplete="email"
                      value={formData.email}
                      onChange={handleChange}
                      className={`form-control ${formErrors.email ? "is-invalid" : ""}`}
                    />
                  </div>
                  {formErrors.email && (
                    <div className="text-danger small mt-1">{formErrors.email}</div>
                  )}
                </div>

                <div className="mb-2">
                  <div className="d-flex justify-content-between align-items-center">
                    <label className="form-label" htmlFor="password">
                      Password
                    </label>
                    <Link
                      to="/reset-password"
                      className="small text-decoration-none fw-semibold"
                      style={{ color: "var(--brand-700)" }}
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <div className="od-field-wrap has-right-btn">
                    <i className="fa-solid fa-lock od-field-icon" aria-hidden="true"></i>
                    <input
                      type={showPassword ? "text" : "password"}
                      id="password"
                      name="password"
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      value={formData.password}
                      onChange={handleChange}
                      className={`form-control ${formErrors.password ? "is-invalid" : ""}`}
                    />
                    <button
                      type="button"
                      className="od-field-right-btn"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      onClick={() => setShowPassword((prev) => !prev)}
                    >
                      <i
                        className={showPassword ? "fa-regular fa-eye-slash" : "fa-regular fa-eye"}
                        aria-hidden="true"
                      ></i>
                    </button>
                  </div>
                  {formErrors.password && (
                    <div className="text-danger small mt-1">{formErrors.password}</div>
                  )}
                </div>

                <div className="d-grid mt-4">
                  <button type="submit" className="btn btn-success btn-lg py-2" disabled={loading}>
                    {loading ? (
                      <>
                        <span
                          className="spinner-border spinner-border-sm me-2"
                          role="status"
                          aria-hidden="true"
                        ></span>
                        Signing in...
                      </>
                    ) : (
                      <>
                        Sign In
                        <i className="fa-solid fa-arrow-right ms-2" aria-hidden="true"></i>
                      </>
                    )}
                  </button>
                </div>
              </form>

              <p className="text-center small text-muted mt-4 mb-0">
                New to Optimal Donor?{" "}
                <Link
                  to="/register"
                  className="fw-semibold text-decoration-none"
                  style={{ color: "var(--brand-700)" }}
                >
                  Create an account
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
