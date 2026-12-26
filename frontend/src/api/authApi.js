const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function request(path, options = {}) {
  const token = localStorage.getItem("token");

  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
    ...options,
  });

  const data = await res.json();

  if (!res.ok) {
    const error = new Error(data.message || "Something went wrong.");
    error.status = res.status;
    error.data = data.data || null;
    throw error;
  }

  return data;
}

export const loginUser = (phone, password) =>
  request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ phone, password }),
  });

export const registerLearner = (payload) =>
  request("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const verifyOtp = (phone, otp) =>
  request("/auth/verify-otp", {
    method: "POST",
    body: JSON.stringify({ phone, otp }),
  });

export const resendOtp = (phone) =>
  request("/auth/resend-otp", {
    method: "POST",
    body: JSON.stringify({ phone }),
  });

export const getCurrentUser = () => request("/auth/me");