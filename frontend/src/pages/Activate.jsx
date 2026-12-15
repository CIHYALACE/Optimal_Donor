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
    <div className="container mt-5 mb-5">
      <div className="row justify-content-center">
        <div className="col-md-6">
          <div className="card shadow-sm border-top border-success border-2">
            <div className="card-body text-center p-4">
              <h2 className="card-title mb-4">Account Activation</h2>

              {showSpinner ? (
                <div className="d-flex flex-column align-items-center py-3">
                  <div className="spinner-border text-success" role="status">
                    <span className="visually-hidden">Activating account...</span>
                  </div>
                  <p className="mt-3 text-muted mb-0">Activating your account...</p>
                </div>
              ) : success ? (
                <div className="alert alert-success" role="alert">
                  <h4 className="alert-heading">Activation Successful!</h4>
                  <p>Your account has been successfully activated.</p>
                  <hr />
                  <p className="mb-0">
                    Redirecting to login shortly. If not redirected,{" "}
                    <Link to="/login">click here</Link>.
                  </p>
                </div>
              ) : (
                <div className="alert alert-danger" role="alert">
                  <h4 className="alert-heading">Activation Failed</h4>
                  <p>{formatApiError(error, "Invalid or expired activation link.")}</p>
                  <hr />
                  <p className="mb-0">
                    Please try again or <Link to="/register">register again</Link>.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Activate;
