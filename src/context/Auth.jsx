import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { apiUrl } from "../lib/api";

const Ctx = createContext(null);

export const useAuth = () => useContext(Ctx);

async function api(path, options = {}) {
  let response;

  try {
    response = await fetch(apiUrl(path), {
      ...options,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        "X-Requested-With": "SANGEET",
        ...options.headers,
      },
    });
  } catch (error) {
    if (error?.message?.startsWith("SANGEET server URL is missing")) {
      throw error;
    }
    throw new Error(
      "Unable to connect to SANGEET server. Check your internet or network connection.",
    );
  }

  if (response.status === 204) {
    return null;
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.message || data?.detail || `Request failed (${response.status})`,
    );
  }

  return data;
}

function normalizeUser(data) {
  if (!data || !data.id) {
    throw new Error("Invalid user response received from SANGEET server.");
  }

  return {
    id: data.id,
    email: data.email,
    name: data.displayName,
    displayName: data.displayName,
    profileImageUrl: data.profileImageUrl || null,
    createdAt: data.createdAt || null,
    created: data.createdAt || null,
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const data = await api("/api/auth/me");

      if (!data) {
        setUser(null);
        return null;
      }

      const normalizedUser = normalizeUser(data);
      setUser(normalizedUser);

      return normalizedUser;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const signup = async (name, email, password) => {
    const data = await api("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        displayName: name.trim(),
        email: email.trim().toLowerCase(),
        password,
      }),
    });

    const normalizedUser = normalizeUser(data);
    setUser(normalizedUser);

    return normalizedUser;
  };

  const login = async (email, password) => {
    const data = await api("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        password,
      }),
    });

    const normalizedUser = normalizeUser(data);
    setUser(normalizedUser);

    return normalizedUser;
  };

  const updateProfilePicture = async (imageData) => {
    const data = await api("/api/auth/profile-picture", {
      method: "PUT",
      body: JSON.stringify({ imageData }),
    });

    const normalizedUser = normalizeUser(data);
    setUser(normalizedUser);
    return normalizedUser;
  };

  const logout = async () => {
    try {
      await api("/api/auth/logout", {
        method: "POST",
      });
    } finally {
      setUser(null);
    }
  };

  const rename = async (name, preferences = {}) => {
    if (!user) {
      throw new Error("Please log in.");
    }

    const current = await api("/api/users/me");

    if (!current) {
      throw new Error("Unable to fetch current user preferences.");
    }

    const data = await api("/api/users/me", {
      method: "PUT",
      body: JSON.stringify({
        displayName: name.trim(),
        defaultVolume:
          preferences.defaultVolume ??
          current.preferences?.defaultVolume ??
          0.8,
        shuffleDefault:
          preferences.shuffleDefault ??
          current.preferences?.shuffleDefault ??
          false,
      }),
    });

    if (!data) {
      throw new Error("Unable to update profile.");
    }

    setUser((previous) => ({
      ...previous,
      name: data.displayName,
      displayName: data.displayName,
    }));

    return data;
  };

  return (
    <Ctx.Provider
      value={{
        user,
        loading,
        signup,
        login,
        logout,
        updateProfilePicture,
        rename,
        refreshUser,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}
