/**
 * Safely converts DRF error responses (string, array, or field-keyed object)
 * into a human-readable string safe to render in JSX.
 */
export function formatApiError(error, fallback = "Something went wrong. Please try again.") {
  if (!error) return fallback;
  if (typeof error === "string") return error;
  if (Array.isArray(error)) {
    return error.map((item) => formatApiError(item, "")).filter(Boolean).join(" ") || fallback;
  }
  if (typeof error === "object") {
    if (typeof error.detail === "string") return error.detail;
    if (typeof error.error === "string") return error.error;
    if (typeof error.message === "string") return error.message;
    const messages = Object.entries(error)
      .map(([field, val]) => {
        const text = formatApiError(val, "");
        if (!text) return "";
        return field === "non_field_errors" ? text : `${field}: ${text}`;
      })
      .filter(Boolean);
    if (messages.length > 0) return messages.join(" | ");
  }
  return fallback;
}
