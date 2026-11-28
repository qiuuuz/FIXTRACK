import { useEffect, useState } from "react";
import { AdminDashboard } from "@/components/AdminDashboard";
import { AuthPage } from "@/components/AuthPage";
import { HomePage } from "@/components/HomePage";
import { UserDashboard } from "@/components/UserDashboard";
import { AppShell } from "@/components/AppShell";
import { api, ApiError, setCsrfToken } from "@/lib/api";
import type { AuthResponse, AuthUser } from "@/lib/types";

function messageFrom(error: unknown): string {
  return error instanceof ApiError ? error.message : "Terjadi kesalahan yang tidak terduga.";
}

function isProtectedPath(path: string): boolean {
  return path === "/admin" || path === "/dashboard";
}

export default function App() {
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  const protectedPath = isProtectedPath(path);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(protectedPath);
  const [authError, setAuthError] = useState<string | null>(null);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  useEffect(() => {
    if (!protectedPath) return;
    let active = true;
    api.auth.current()
      .then((response) => {
        if (!active) return;
        setCsrfToken(response.csrf_token);
        setUser(response.user);
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof ApiError && error.status === 401) {
          setCsrfToken(null);
          setUser(null);
          return;
        }
        setAuthError(messageFrom(error));
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, [protectedPath]);

  function authenticated(response: AuthResponse) {
    setUser(response.user);
    setCsrfToken(response.csrf_token);
    window.location.assign(response.user.role === "admin" ? "/admin" : "/dashboard");
  }

  async function logout() {
    setLogoutError(null);
    try {
      await api.auth.logout();
      setCsrfToken(null);
      window.location.assign("/");
    } catch (error) {
      setLogoutError(messageFrom(error));
    }
  }

  if (path === "/login" || path === "/register") {
    return <AuthPage mode={path === "/register" ? "register" : "login"} onAuthenticated={authenticated} />;
  }
  if (!protectedPath) return <HomePage />;

  if (authLoading) {
    return (
      <AppShell>
        <p role="status" className="py-16 text-center text-sm text-muted">Memeriksa sesi…</p>
      </AppShell>
    );
  }
  if (authError) {
    return (
      <AppShell>
        <div role="alert" className="mx-auto max-w-xl rounded-xl bg-danger-soft p-5 text-sm text-danger">
          <p className="font-semibold">Tidak dapat memeriksa sesi.</p>
          <p className="mt-1">{authError}</p>
          <button type="button" onClick={() => window.location.reload()} className="mt-4 min-h-10 rounded-lg border border-danger/30 px-3 font-semibold">
            Coba lagi
          </button>
        </div>
      </AppShell>
    );
  }
  if (!user) return <AuthPage mode="login" onAuthenticated={authenticated} />;

  if (path === "/admin" && user.role !== "admin") {
    return (
      <AppShell>
        <section className="mx-auto max-w-xl py-16 text-center">
          <h1 className="text-2xl font-bold">Akses admin diperlukan</h1>
          <p className="mt-2 text-sm text-muted">Akun warga tidak dapat membuka dashboard pemerintah.</p>
          <a href="/dashboard" className="mt-5 inline-flex min-h-10 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-ink">
            Ke dashboard warga
          </a>
        </section>
      </AppShell>
    );
  }
  if (path === "/dashboard" && user.role === "admin") {
    return (
      <AppShell>
        <p className="py-16 text-center text-sm text-muted">
          Akun admin akan dialihkan ke <a href="/admin" className="font-semibold text-brand-strong underline">dashboard pemerintah</a>.
        </p>
      </AppShell>
    );
  }
  if (path === "/admin") return <AdminDashboard user={user} onLogout={() => void logout()} logoutError={logoutError} />;
  return <UserDashboard user={user} onLogout={() => void logout()} logoutError={logoutError} />;
}
