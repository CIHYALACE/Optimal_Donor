import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { activateAccount, clearAuthState } from "../store/slices/authSlice";
import { formatApiError } from "../utils/formatError";

const Activate = () => {
  const { loading, success, error } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const { uid, token } = useParams();
  const navigate = useNavigate();
  const [attempted, setAttempted] = useState(false);

  useEffect(() => {
    dispatch(clearAuthState());
    if (uid && token) {
      dispatch(activateAccount({ uid, token })).finally(() => setAttempted(true));
    } else {
      setAttempted(true);
    }
    return () => {
      dispatch(clearAuthState());
    };
  }, [uid, token, dispatch]);

  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => {
        navigate("/login");
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [success, navigate]);

  const showSpinner = loading || (!attempted && Boolean(uid && token));

  return (
    <section className="od-auth-bg d-flex align-items-center py-5">
      <div className="container">
        <div className="mx-auto" style={{ maxWidth: "480px" }}>
          <div className="od-card p-4 p-md-5 text-center">
            <h1 className="h3 fw-bold mb-4">Account Activation</h1>

            {showSpinner ? (
              <div className="py-3">
                <div className="spinner-border text-success" role="status">
                  <span className="visually-hidden">Activating account...</span>
                </div>
                <p className="mt-3 text-muted small mb-0">Activating your account...</p>
              </div>
            ) : success ? (
              <div className="alert alert-success rounded-3" role="alert">
                <h5 className="fw-bold mb-2">Activation Successful!</h5>
                <p className="small mb-2">Your account is now active.</p>
                <Link to="/login" className="btn btn-success btn-sm mt-2">
                  Sign In Now
                </Link>
              </div>
            ) : (
              <div className="alert alert-danger rounded-3" role="alert">
                <h5 className="fw-bold mb-2">Activation Failed</h5>
                <p className="small mb-3">
                  {formatApiError(error, "Invalid or expired activation link.")}
                </p>
                <Link to="/register" className="btn btn-outline-danger btn-sm">
                  Register Again
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Activate;
