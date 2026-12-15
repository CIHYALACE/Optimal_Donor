import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, Link } from "react-router-dom";
import { registerUser, clearError } from "../store/slices/authSlice";
import { formatApiError } from "../utils/formatError";

function getPasswordStrength(password = "") {
  if (!password) return { score: 0, label: "", color: "#e2e8f0" };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) return { score: 25, label: "Weak", color: "#ef4444" };
  if (score === 2) return { score: 50, label: "Fair", color: "#f59e0b" };
  if (score === 3) return { score: 75, label: "Good", color: "#10b981" };
  return { score: 100, label: "Strong", color: "#059669" };
}

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    phone_number: "",
  });
  const [formErrors, setFormErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [registrationSuccess, setRegistrationSuccess] = useState(false);

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error, isAuthenticated } = useSelector((state) => state.auth);

  useEffect(() => {
    if (isAuthenticated) {
      navigate("/");
    }
    return () => {
      dispatch(clearError());
    };
  }, [isAuthenticated, navigate, dispatch]);

  useEffect(() => {
    if (!registrationSuccess) return undefined;
    const timer = setTimeout(() => {
      navigate("/login");
    }, 4000);
    return () => clearTimeout(timer);
  }, [registrationSuccess, navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validateForm = () => {
    const errors = {};
    if (!formData.name.trim()) errors.name = "Name is required";
    if (!formData.email.trim()) {
      errors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      errors.email = "Email is invalid";
    }
    if (!formData.password) {
      errors.password = "Password is required";
    } else if (formData.password.length < 8) {
      errors.password = "Password must be at least 8 characters";
    }
    if (!formData.confirmPassword) {
      errors.confirmPassword = "Please confirm your password";
    } else if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = "Passwords do not match";
    }
    if (formData.phone_number && !/^01\d{9}$/.test(formData.phone_number)) {
      errors.phone_number = "Phone number must be 11 digits and start with 01";
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    const registrationData = {
      name: formData.name.trim(),
      email: formData.email.trim(),
      password: formData.password,
      phone_number: formData.phone_number.trim() || null,
    };

    const resultAction = await dispatch(registerUser(registrationData));
    if (!resultAction.error) {
      setRegistrationSuccess(true);
      setFormData({
        name: "",
        email: "",
        password: "",
        confirmPassword: "",
        phone_number: "",
      });
    }
  };

  const strength = getPasswordStrength(formData.password);

  return (
    <section className="od-auth-bg d-flex align-items-center py-5">
      <div className="container">
        <div className="od-auth-split mx-auto" style={{ maxWidth: "1020px" }}>
          <div className="row g-0">
            {/* Left Showcase Panel */}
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
                  Start making a real difference today.
                </h2>
                <p className="small text-white-50 mb-0" style={{ lineHeight: 1.7 }}>
                  Join thousands of donors and organizers funding education, healthcare, emergency
                  relief, and local innovation.
                </p>
              </div>

              <div className="p-3 rounded-4 mt-4" style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)" }}>
                <div className="d-flex align-items-center gap-2 mb-1 small fw-semibold text-white">
                  <i className="fa-solid fa-circle-check" style={{ color: "var(--brand-400)" }} aria-hidden="true"></i>
                  Free to start, transparent forever
                </div>
                <p className="small text-white-50 mb-0">
                  Create unlimited campaigns, share updates, and view full donation history.
                </p>
              </div>
            </div>

            {/* Right Form Panel */}
            <div className="col-lg-7 p-4 p-md-5">
              <div className="mb-4">
                <span className="od-section-kicker d-block mb-1">Get Started</span>
                <h1 className="h3 fw-bold mb-1">Create your account</h1>
                <p className="text-muted small mb-0">
                  Fill in your details below to join Optimal Donor.
                </p>
              </div>

              {registrationSuccess && (
                <div className="alert alert-success rounded-3 small" role="alert">
                  <i className="fa-solid fa-circle-check me-2" aria-hidden="true"></i>
                  Registration successful! Check your email for the activation link before signing
                  in. Redirecting to login...
                </div>
              )}

              {error && !registrationSuccess && (
                <div className="alert alert-danger rounded-3 small" role="alert">
                  <i className="fa-solid fa-circle-exclamation me-2" aria-hidden="true"></i>
                  {formatApiError(error, "Registration failed.")}
                </div>
              )}

              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label className="form-label" htmlFor="name">
                    Full Name
                  </label>
                  <div className="od-field-wrap">
                    <i className="fa-regular fa-user od-field-icon" aria-hidden="true"></i>
                    <input
                      type="text"
                      id="name"
                      name="name"
                      placeholder="Jane Doe"
                      autoComplete="name"
                      value={formData.name}
                      onChange={handleChange}
                      className={`form-control ${formErrors.name ? "is-invalid" : ""}`}
                    />
                  </div>
                  {formErrors.name && <div className="text-danger small mt-1">{formErrors.name}</div>}
                </div>

                <div className="mb-3">
                  <label className="form-label" htmlFor="email">
                    Email Address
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

                <div className="row g-3 mb-2">
                  <div className="col-sm-6">
                    <label className="form-label" htmlFor="password">
                      Password
                    </label>
                    <div className="od-field-wrap has-right-btn">
                      <i className="fa-solid fa-lock od-field-icon" aria-hidden="true"></i>
                      <input
                        type={showPassword ? "text" : "password"}
                        id="password"
                        name="password"
                        placeholder="Min. 8 characters"
                        autoComplete="new-password"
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

                  <div className="col-sm-6">
                    <label className="form-label" htmlFor="confirmPassword">
                      Confirm Password
                    </label>
                    <div className="od-field-wrap">
                      <i className="fa-solid fa-lock od-field-icon" aria-hidden="true"></i>
                      <input
                        type={showPassword ? "text" : "password"}
                        id="confirmPassword"
                        name="confirmPassword"
                        placeholder="Repeat password"
                        autoComplete="new-password"
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        className={`form-control ${formErrors.confirmPassword ? "is-invalid" : ""}`}
                      />
                    </div>
                    {formErrors.confirmPassword && (
                      <div className="text-danger small mt-1">{formErrors.confirmPassword}</div>
                    )}
                  </div>
                </div>

                {formData.password && (
                  <div className="mb-3">
                    <div className="od-strength-bar mb-1">
                      <div
                        className="od-strength-fill"
                        style={{ width: `${strength.score}%`, backgroundColor: strength.color }}
                      />
                    </div>
                    <small style={{ color: strength.color, fontWeight: 600 }}>
                      Password strength: {strength.label}
                    </small>
                  </div>
                )}

                <div className="mb-4 mt-2">
                  <label className="form-label" htmlFor="phone_number">
                    Mobile Phone <span className="text-muted fw-normal">(Optional)</span>
                  </label>
                  <div className="od-field-wrap">
                    <i className="fa-solid fa-phone od-field-icon" aria-hidden="true"></i>
                    <input
                      type="text"
                      id="phone_number"
                      name="phone_number"
                      value={formData.phone_number}
                      onChange={handleChange}
                      placeholder="01xxxxxxxxx"
                      className={`form-control ${formErrors.phone_number ? "is-invalid" : ""}`}
                    />
                  </div>
                  {formErrors.phone_number && (
                    <div className="text-danger small mt-1">{formErrors.phone_number}</div>
                  )}
                </div>

                <div className="d-grid">
                  <button
                    type="submit"
                    className="btn btn-success btn-lg py-2"
                    disabled={loading || registrationSuccess}
                  >
                    {loading ? (
                      <>
                        <span
                          className="spinner-border spinner-border-sm me-2"
                          role="status"
                          aria-hidden="true"
                        ></span>
                        Creating account...
                      </>
                    ) : (
                      <>
                        Create Account
                        <i className="fa-solid fa-arrow-right ms-2" aria-hidden="true"></i>
                      </>
                    )}
                  </button>
                </div>
              </form>

              <p className="text-center small text-muted mt-4 mb-0">
                Already have an account?{" "}
                <Link
                  to="/login"
                  className="fw-semibold text-decoration-none"
                  style={{ color: "var(--brand-700)" }}
                >
                  Sign In
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
