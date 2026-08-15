import { createContext, useContext, useEffect, useState } from "react";

const IdentityContext = createContext(null);
const STORAGE_KEY = "transit_identity";

export function IdentityProvider({ children }) {
  const [identity, setIdentityState] = useState(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      if (identity) localStorage.setItem(STORAGE_KEY, JSON.stringify(identity));
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      // localStorage unavailable - identity just won't persist across reloads
    }
  }, [identity]);

  function setIdentity(name, role) {
    setIdentityState({ name, role });
  }

  function clearIdentity() {
    setIdentityState(null);
  }

  return (
    <IdentityContext.Provider value={{ identity, setIdentity, clearIdentity }}>
      {children}
    </IdentityContext.Provider>
  );
}

export function useIdentity() {
  const ctx = useContext(IdentityContext);
  if (!ctx) throw new Error("useIdentity must be used within an IdentityProvider");
  return ctx;
}
