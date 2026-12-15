import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { resetPassword, clearAuthState } from "../store/slices/authSlice";
import { formatApiError } from "../utils/formatError";

const ResetPassword = () => {
  const [email, setEmail] = useState("");
  const { loading, success, error } = useSelector((state) => state.auth);
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(clearAuthState());
    return () => {
      dispatch(clearAuthState());
    };
  }, [dispatch]);

  const onSubmit = (e) => {
    e.preventDefault();
    dispatch(resetPassword(email.trim()));
  };

  return (
    <section className="od-auth-bg d-flex align-items-center py-5">
      <div className="container">
        <div className="mx-auto" style={{ maxWidth: "460px" }}>
          <div className="od-card p-4 p-md-5">
            <div className="text-center mb-4">
              <div
                className="rounded-circle d-inline-flex align-items-center justify-content-center mb-3"
                style={{ width: "56px", height: "56px", background: "var(--brand-50)", color: "var(--brand-600)" }}
              >
                <i className="fa-solid fa-key fs-4" aria-hidden="true"></i>
              </div>
              <h1 className="h3 fw-bold mb-1">Reset Password</h1>
              <p className="text-muted small mb-0">
                Enter your email and we&apos;ll send you a secure recovery link.
              </p>
            </div>

            {success ? (
              <div className="alert alert-success rounded-3 small" role="alert">
                <i className="fa-solid fa-circle-check me-2" aria-hidden="true"></i>
                Password reset link sent! Please check your inbox.
              </div>
            ) : (
              <>
                {error && (
                  <div className="alert alert-danger rounded-3 small" role="alert">
                    {formatApiError(error, "Something went wrong. Please try again.")}
                  </div>
                )}
                <form onSubmit={onSubmit}>
                  <div className="mb-4">
                    <label htmlFor="email" className="form-label">
                      Email address
                    </label>
                    <div className="od-field-wrap">
                      <i className="fa-regular fa-envelope od-field-icon" aria-hidden="true"></i>
                      <input
                        type="email"
                        className="form-control"
                        id="email"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <div className="d-grid">
                    <button type="submit" className="btn btn-success btn-lg py-2" disabled={loading}>
                      {loading ? "Sending..." : "Send Reset Link"}
                    </button>
                  </div>
                </form>
              </>
            )}

            <div className="mt-4 text-center small">
              <Link
                to="/login"
                className="fw-semibold text-decoration-none"
                style={{ color: "var(--brand-700)" }}
              >
                <i className="fa-solid fa-arrow-left me-1" aria-hidden="true"></i>
                Back to Sign In
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ResetPassword;
