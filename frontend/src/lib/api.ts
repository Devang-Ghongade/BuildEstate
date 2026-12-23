import type { Inquiry, Property, User } from "../types";

const API_URL = import.meta.env.VITE_API_URL || "";
const TOKEN_KEY = "buildestate_token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const response = await fetch(`${API_URL}/api${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    }
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.message || "Something went wrong. Please try again.");
  return payload as T;
}

export const api = {
  properties: (params: URLSearchParams = new URLSearchParams()) =>
    request<{ properties: Property[]; total: number; page: number; pageSize: number }>(`/properties${params.size ? `?${params}` : ""}`),
  property: (id: string) => request<{ property: Property }>(`/properties/${id}`),
  mine: () => request<{ properties: Property[] }>("/properties/mine"),
  addProperty: (property: Omit<Property, "_id" | "featured" | "listedBy" | "approvalStatus">) =>
    request<{ property: Property }>("/properties", { method: "POST", body: JSON.stringify(property) }),
  updateProperty: (id: string, property: Partial<Property>, admin = false) =>
    request<{ property: Property }>(`${admin ? "/admin" : ""}/properties/${id}`, { method: "PATCH", body: JSON.stringify(property) }),
  deleteProperty: (id: string) => request<{ message: string }>(`/properties/${id}`, { method: "DELETE" }),
  login: (email: string, password: string) =>
    request<{ token: string; user: User }>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  register: (name: string, email: string, password: string) =>
    request<{ token: string; user: User }>("/auth/register", { method: "POST", body: JSON.stringify({ name, email, password }) }),
  me: () => request<{ user: User }>("/auth/me"),
  favorites: () => request<{ properties: Property[] }>("/users/me/favorites"),
  saveFavorite: (id: string) => request<{ saved: boolean }>(`/users/me/favorites/${encodeURIComponent(id)}`, { method: "PUT" }),
  removeFavorite: (id: string) => request<{ saved: boolean }>(`/users/me/favorites/${encodeURIComponent(id)}`, { method: "DELETE" }),
  createInquiry: (data: { propertyId: string; type: "contact" | "viewing"; name: string; email: string; phone: string; message: string }) =>
    request<{ inquiry: { id: string; status: string } }>("/inquiries", { method: "POST", body: JSON.stringify(data) }),
  inquiries: () => request<{ inquiries: Inquiry[] }>("/inquiries"),
  updateInquiry: (id: string, status: Inquiry["status"]) =>
    request<{ inquiry: Inquiry }>(`/inquiries/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ status }) }),
  adminSummary: () => request<{ summary: { totalListings: number; forSale: number; cities: number; newThisMonth: number } }>("/admin/summary"),
  adminProperties: (page = 1) => request<{ properties: Property[]; total: number; page: number; pageSize: number }>(`/admin/properties?page=${page}`),
  setApproval: (id: string, status: NonNullable<Property["approvalStatus"]>) =>
    request<{ property: Property }>(`/admin/properties/${id}/approval`, { method: "PATCH", body: JSON.stringify({ status }) }),
  deleteAdminProperty: (id: string) => request<{ message: string }>(`/admin/properties/${id}`, { method: "DELETE" })
};
