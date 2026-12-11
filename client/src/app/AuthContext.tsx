import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { authApi } from "../api/auth";
import type { Organization } from "../api/types";
import { setUnauthorizedHandler } from "../api/client";
import { notify } from "../lib/notify";
import { queryClient } from "../lib/queryClient";
import { Spinner } from "../components/ui";

type AuthValue = {
  organization: Organization | null;
  ready: boolean;
  setOrganization: (org: Organization | null) => void;
  logout: () => Promise<void>;
};
const AuthContext = createContext<AuthValue | null>(null);
export const useAuth = () => {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
};
export function AuthProvider({ children }: { children: ReactNode }) {
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    authApi
      .me()
      .then((org) => {
        if (live) setOrganization(org);
      })
      .catch(() => undefined)
      .finally(() => {
        if (live) setReady(true);
      });
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    setUnauthorizedHandler(() => {
      setOrganization(null);
      queryClient.clear();
      const returnTo = location.pathname + location.search;
      if (location.pathname.startsWith("/app")) {
        notify.error("Your session ended. Please sign in again.", "session-expired");
        location.assign(`/login?returnTo=${encodeURIComponent(returnTo)}`);
      }
    });
  }, []);
  const logout = async () => {
    await authApi.logout();
    setOrganization(null);
    queryClient.clear();
    notify.success("You’re signed out.");
  };
  const value = useMemo(
    () => ({ organization, ready, setOrganization, logout }),
    [organization, ready],
  );
  if (!ready)
    return (
      <div className="boot-screen">
        <div className="brand-lockup">
          <span className="brand-mark">g</span> gather
        </div>
        <Spinner label="Checking your session" />
      </div>
    );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
