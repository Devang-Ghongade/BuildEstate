import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, getToken } from "../lib/api";
import type { User } from "../types";

interface AuthValue {
  user: User | null;
  favoriteIds: string[];
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  toggleFavorite: (propertyId: string) => Promise<void>;
  signOut: () => void;
}

const AuthContext = createContext<AuthValue | null>(null);

function getStoredUser(): User | null {
  try {
    return getToken() ? JSON.parse(localStorage.getItem("buildestate_user") || "null") as User | null : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(getStoredUser);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);

  const authenticate = useCallback((payload: { token: string; user: User }) => {
    localStorage.setItem("buildestate_token", payload.token);
    localStorage.setItem("buildestate_user", JSON.stringify(payload.user));
    setUser(payload.user);
  }, []);

  const loadFavorites = useCallback(async () => {
    const result = await api.favorites();
    setFavoriteIds(result.properties.map((property) => property._id));
  }, []);

  useEffect(() => {
    if (!getToken()) return;
    let active = true;
    api.me().then(async ({ user: profile }) => {
      if (!active) return;
      localStorage.setItem("buildestate_user", JSON.stringify(profile));
      setUser(profile);
      const result = await api.favorites();
      if (active) setFavoriteIds(result.properties.map((property) => property._id));
    }).catch(() => {
      if (!active) return;
      localStorage.removeItem("buildestate_token");
      localStorage.removeItem("buildestate_user");
      setUser(null);
      setFavoriteIds([]);
    });
    return () => { active = false; };
  }, []);

  const value = useMemo<AuthValue>(() => ({
    user,
    favoriteIds,
    async signIn(email, password) {
      authenticate(await api.login(email, password));
      await loadFavorites();
    },
    async signUp(name, email, password) {
      authenticate(await api.register(name, email, password));
      setFavoriteIds([]);
    },
    async toggleFavorite(propertyId) {
      if (favoriteIds.includes(propertyId)) {
        await api.removeFavorite(propertyId);
        setFavoriteIds((current) => current.filter((id) => id !== propertyId));
      } else {
        await api.saveFavorite(propertyId);
        setFavoriteIds((current) => current.includes(propertyId) ? current : [...current, propertyId]);
      }
    },
    signOut() {
      localStorage.removeItem("buildestate_token");
      localStorage.removeItem("buildestate_user");
      setUser(null);
      setFavoriteIds([]);
    }
  }), [user, favoriteIds, authenticate, loadFavorites]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within AuthProvider");
  return value;
}
