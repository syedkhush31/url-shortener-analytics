import axios from "axios";

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});

// Every helper resolves to the `data` field of { success, message, data }
const unwrap = (promise) => promise.then((res) => res.data.data);

export const shortenUrl = (payload) => unwrap(API.post("/shorten", payload));

export const getAllUrls = () => unwrap(API.get("/urls"));

export const getUrl = (id) => unwrap(API.get(`/urls/${id}`));

export const updateUrl = (id, payload) =>
  unwrap(API.patch(`/urls/${id}`, payload));

export const deleteUrl = (id) => API.delete(`/urls/${id}`);

export const getAnalytics = (id, range = "7d") =>
  unwrap(API.get(`/urls/${id}/analytics`, { params: { range } }));

export const getClicks = (id, page = 1, limit = 10) =>
  unwrap(API.get(`/urls/${id}/clicks`, { params: { page, limit } }));

export const getStats =() => unwrap(API.get("/stats"));

// Readable message from a failed request
export const getErrorMessage = (error, fallback = "Something went wrong.") =>
  error?.response?.data?.message || fallback;

export default API;
