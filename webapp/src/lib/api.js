const API_BASE_URL = import.meta.env.VITE_API_URL || "";
const RAW_ADMIN_API_URL = import.meta.env.VITE_ADMIN_API_URL || "";

function trimTrailingSlash(value) {
  return value.replace(/\/+$/, "");
}

function formatErrorDetail(detail) {
  if (typeof detail === "string" && detail.trim()) {
    return detail;
  }

  if (Array.isArray(detail) && detail.length > 0) {
    return detail
      .map((item) => {
        if (typeof item === "string") {
          return item;
        }

        if (item && typeof item === "object") {
          const location = Array.isArray(item.loc) ? item.loc.join(".") : "";
          const message = typeof item.msg === "string" ? item.msg : "";
          return [location, message].filter(Boolean).join(": ");
        }

        return "";
      })
      .filter(Boolean)
      .join("; ");
  }

  return "";
}

function buildApiUrl(path) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const baseUrl = trimTrailingSlash(API_BASE_URL);
  return `${baseUrl}${normalizedPath}`;
}

const API_URL = API_BASE_URL ? trimTrailingSlash(API_BASE_URL) : "";
const ADMIN_API_URL = RAW_ADMIN_API_URL
  ? trimTrailingSlash(RAW_ADMIN_API_URL)
  : `${API_URL}/admin`;

async function request(url, options = {}) {
  const response = await fetch(url, options);
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const errorMessage =
      formatErrorDetail(result.detail) ||
      formatErrorDetail(result.message) ||
      response.statusText ||
      "Request failed";
    throw new Error(errorMessage);
  }
  return result;
}

export { API_URL, ADMIN_API_URL };

export function apiGet(path, options = {}) {
  return request(buildApiUrl(path), options);
}

export function apiPost(path, payload, options = {}) {
  const { headers, ...restOptions } = options;
  return request(buildApiUrl(path), {
    ...restOptions,
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(headers || {}),
    },
    body: JSON.stringify(payload),
  });
}

export function fetchPublicMenu() {
  return apiGet("/api/menu");
}

export function fetchPublicSettings() {
  return apiGet("/api/settings");
}

export function submitOrder(payload) {
  return apiPost("/api/order", payload);
}

export function submitBooking(payload) {
  return apiPost("/api/booking", payload);
}

export function submitBanquet(payload) {
  return apiPost("/api/banquet", payload);
}

function adminRequest(path, password, options = {}) {
  return request(`${ADMIN_API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "X-Admin-Password": password,
      ...(options.headers || {}),
    },
  });
}

export function fetchAdminDashboard(password) {
  return adminRequest("/dashboard", password);
}

export function fetchAdminMenu(password) {
  return adminRequest("/menu-items", password);
}

export function createAdminMenuItem(password, payload) {
  return adminRequest("/menu-items", password, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateAdminMenuItem(password, itemId, payload) {
  return adminRequest(`/menu-items/${itemId}`, password, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function deleteAdminMenuItem(password, itemId) {
  return adminRequest(`/menu-items/${itemId}`, password, {
    method: "DELETE",
  });
}

export function toggleAdminMenuItem(password, itemId) {
  return adminRequest(`/menu-items/${itemId}/toggle`, password, {
    method: "PATCH",
  });
}

export function fetchAdminOrders(password) {
  return adminRequest("/orders", password);
}

export function updateAdminOrderStatus(password, orderId, status) {
  return adminRequest(`/orders/${orderId}/status`, password, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export function fetchAdminBookings(password) {
  return adminRequest("/bookings", password);
}

export function updateAdminBookingStatus(password, bookingId, status) {
  return adminRequest(`/bookings/${bookingId}/status`, password, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export function fetchAdminBanquets(password) {
  return adminRequest("/banquets", password);
}

export function updateAdminBanquetStatus(password, requestId, status) {
  return adminRequest(`/banquets/${requestId}/status`, password, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export function fetchAdminSettings(password) {
  return adminRequest("/settings", password);
}

export function updateAdminSettings(password, payload) {
  return adminRequest("/settings", password, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}
