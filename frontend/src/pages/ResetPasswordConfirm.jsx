import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { resetPasswordConfirm, clearAuthState } from "../store/slices/authSlice";
import { formatApiError } from "../utils/formatError";

const ResetPasswordConfirm = () => {
  const { uid, token } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { loading, success, error } = useSelector((state) => state.auth);

  const [formData, setFormData] = useState({
    new_password: "",
    re_new_password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [passwordMismatch, setPasswordMismatch] = useState(false);

  const { new_password, re_new_password } = formData;

  useEffect(() => {
    dispatch(clearAuthState());
    return () => {
      dispatch(clearAuthState());
    };
  }, [dispatch]);

  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => {
        navigate("/login");
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [success, navigate]);

  const onChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (passwordMismatch) setPasswordMismatch(false);
  };

  const onSubmit = (e) => {
    e.preventDefault();
    if (new_password !== re_new_password) {
      setPasswordMismatch(true);
      return;
    }
    dispatch(
      resetPasswordConfirm({
        uid,
        token,
        new_password,
        re_new_password,
      })
    );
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
                <i className="fa-solid fa-shield-halved fs-4" aria-hidden="true"></i>
              </div>
              <h1 className="h3 fw-bold mb-1">Set New Password</h1>
              <p className="text-muted small mb-0">
                Choose a strong password for your account.
              </p>
            </div>

            {success ? (
              <div className="alert alert-success rounded-3 small" role="alert">
                Password updated successfully! Redirecting to sign in...
              </div>
            ) : (
              <>
                {(error || passwordMismatch) && (
                  <div className="alert alert-danger rounded-3 small" role="alert">
                    {passwordMismatch
                      ? "Passwords do not match."
                      : formatApiError(error, "Failed to reset password.")}
                  </div>
                )}

                <form onSubmit={onSubmit}>
                  <div className="mb-3">
                    <label htmlFor="new_password" className="form-label">
                      New Password
                    </label>
                    <div className="od-field-wrap has-right-btn">
                      <i className="fa-solid fa-lock od-field-icon" aria-hidden="true"></i>
                      <input
                        type={showPassword ? "text" : "password"}
                        className="form-control"
                        id="new_password"
                        name="new_password"
                        placeholder="Min. 8 characters"
                        value={new_password}
                        onChange={onChange}
                        minLength="8"
                        required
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
                  </div>

                  <div className="mb-4">
                    <label htmlFor="re_new_password" className="form-label">
                      Confirm New Password
                    </label>
                    <div className="od-field-wrap">
                      <i className="fa-solid fa-lock od-field-icon" aria-hidden="true"></i>
                      <input
                        type={showPassword ? "text" : "password"}
                        className="form-control"
                        id="re_new_password"
                        name="re_new_password"
                        placeholder="Repeat new password"
                        value={re_new_password}
                        onChange={onChange}
                        minLength="8"
                        required
                      />
                    </div>
                  </div>

                  <div className="d-grid">
                    <button type="submit" className="btn btn-success btn-lg py-2" disabled={loading}>
                      {loading ? "Updating..." : "Update Password"}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default ResetPasswordConfirm;
