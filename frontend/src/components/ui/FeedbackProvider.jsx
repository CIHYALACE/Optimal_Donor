import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

const FeedbackContext = createContext(null);

const VARIANT_META = {
  success: {
    icon: "fa-solid fa-circle-check",
    cls: "od-variant-success",
    border: "rgba(16, 185, 129, 0.28)",
  },
  error: {
    icon: "fa-solid fa-circle-exclamation",
    cls: "od-variant-error",
    border: "rgba(239, 68, 68, 0.28)",
  },
  warning: {
    icon: "fa-solid fa-triangle-exclamation",
    cls: "od-variant-warning",
    border: "rgba(245, 158, 11, 0.28)",
  },
  info: {
    icon: "fa-solid fa-circle-info",
    cls: "od-variant-info",
    border: "rgba(20, 184, 166, 0.28)",
  },
};

export function FeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [confirmState, setConfirmState] = useState(null);
  const nextId = useRef(1);
  const confirmResolver = useRef(null);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (variant, title, message = "", duration = 3800) => {
      const id = nextId.current++;
      setToasts((prev) => [...prev.slice(-3), { id, variant, title, message }]);
      if (duration > 0) {
        setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== id));
        }, duration);
      }
      return id;
    },
    []
  );

  const confirm = useCallback(
    ({
      title = "Are you sure?",
      message = "",
      confirmText = "Confirm",
      cancelText = "Cancel",
      variant = "primary",
    }) => {
      return new Promise((resolve) => {
        confirmResolver.current = resolve;
        setConfirmState({ title, message, confirmText, cancelText, variant });
      });
    },
    []
  );

  const handleConfirmChoice = useCallback((choice) => {
    if (confirmResolver.current) {
      confirmResolver.current(choice);
      confirmResolver.current = null;
    }
    setConfirmState(null);
  }, []);

  useEffect(() => {
    if (!confirmState) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") handleConfirmChoice(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmState, handleConfirmChoice]);

  const value = useMemo(
    () => ({
      toast: {
        success: (title, message) => pushToast("success", title, message),
        error: (title, message) => pushToast("error", title, message, 5000),
        warning: (title, message) => pushToast("warning", title, message, 4500),
        info: (title, message) => pushToast("info", title, message),
      },
      confirm,
    }),
    [pushToast, confirm]
  );

  const confirmMeta =
    confirmState?.variant === "danger" ? VARIANT_META.error : VARIANT_META.info;

  return (
    <FeedbackContext.Provider value={value}>
      {children}

      {/* Sleek Toast Stack */}
      <div className="od-toast-stack" aria-live="polite" aria-atomic="true">
        {toasts.map((item) => {
          const meta = VARIANT_META[item.variant] || VARIANT_META.info;
          return (
            <div
              key={item.id}
              className="od-toast"
              style={{ borderColor: meta.border }}
              role="status"
            >
              <span className={`od-toast-icon ${meta.cls}`}>
                <i className={meta.icon} aria-hidden="true"></i>
              </span>
              <div className="flex-grow-1 min-w-0">
                <div className="fw-bold small" style={{ color: "var(--text-primary)" }}>
                  {item.title}
                </div>
                {item.message && (
                  <div className="text-muted" style={{ fontSize: "0.8rem", lineHeight: 1.4 }}>
                    {item.message}
                  </div>
                )}
              </div>
              <button
                type="button"
                className="od-toast-close"
                aria-label="Dismiss notification"
                onClick={() => dismissToast(item.id)}
              >
                <i className="fa-solid fa-xmark" aria-hidden="true"></i>
              </button>
            </div>
          );
        })}
      </div>

      {/* Modern Confirm Dialog */}
      {confirmState && (
        <div
          className="od-dialog-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="od-confirm-title"
          onClick={() => handleConfirmChoice(false)}
        >
          <div className="od-dialog-card" onClick={(e) => e.stopPropagation()}>
            <div className={`od-dialog-icon mx-auto mb-3 ${confirmMeta.cls}`}>
              <i className={confirmMeta.icon} aria-hidden="true"></i>
            </div>
            <h3 id="od-confirm-title" className="h5 fw-bold text-center mb-2">
              {confirmState.title}
            </h3>
            {confirmState.message && (
              <p className="text-muted small text-center mb-4" style={{ lineHeight: 1.6 }}>
                {confirmState.message}
              </p>
            )}
            <div className="d-flex gap-2 justify-content-center">
              <button
                type="button"
                className="btn btn-outline-secondary px-4"
                onClick={() => handleConfirmChoice(false)}
              >
                {confirmState.cancelText}
              </button>
              <button
                type="button"
                className={`btn px-4 ${
                  confirmState.variant === "danger" ? "btn-danger" : "btn-success"
                }`}
                onClick={() => handleConfirmChoice(true)}
                autoFocus
              >
                {confirmState.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </FeedbackContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useFeedback() {
  const ctx = useContext(FeedbackContext);
  if (!ctx) {
    throw new Error("useFeedback must be used within FeedbackProvider");
  }
  return ctx;
}
