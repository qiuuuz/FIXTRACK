import { ArrowLeft } from "lucide-react";
import { useState, type FormEvent } from "react";
import { AppShell } from "@/components/AppShell";
import { api, ApiError, setCsrfToken } from "@/lib/api";
import type { AuthResponse } from "@/lib/types";

interface AuthPageProps {
  mode: "login" | "register";
  onAuthenticated: (response: AuthResponse) => void;
}

export function AuthPage({ mode, onAuthenticated }: AuthPageProps) {
  const isRegister = mode === "register";
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = isRegister
        ? await api.auth.register({ email, full_name: fullName, password })
        : await api.auth.login({ email, password });
      setCsrfToken(response.csrf_token);
      onAuthenticated(response);
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "Terjadi kesalahan yang tidak terduga.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell
      variant="auth"
      headerSlot={
        <a href="/" className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-muted hover:text-brand-strong">
          <ArrowLeft size={16} aria-hidden="true" />
          Beranda
        </a>
      }
    >
      <section className="mx-auto grid w-full max-w-5xl items-center gap-8 py-5 sm:gap-10 sm:py-7 lg:min-h-[52vh] lg:grid-cols-[minmax(0,0.95fr)_minmax(20rem,1fr)] lg:gap-12 lg:py-8">
        <section className="max-w-xl">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-strong sm:tracking-[0.16em]">
            FIXTRACK · layanan publik
          </p>
          <h1 className="mt-3 max-w-[18ch] text-3xl leading-tight font-bold tracking-tight sm:text-4xl">
            {isRegister ? "Buat akun warga" : "Masuk ke akun Anda"}
          </h1>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-muted">
            {isRegister
              ? "Daftar dengan email untuk mengirim laporan fasilitas dan memantau perkembangannya."
              : "Masuk untuk melihat laporan fasilitas yang Anda kirim atau mengelola antrean sebagai petugas pemerintah."}
          </p>
        </section>

        <section
          className="glass-panel w-full rounded-2xl border border-line p-5 shadow-xl sm:p-7"
          aria-labelledby="auth-heading"
        >
          <div className="flex items-center gap-3">
            <img
              src="/assets/fixtrack-logo.png"
              alt=""
              aria-hidden="true"
              className="h-10 w-auto max-w-[104px] object-contain"
            />
            <div>
              <h2 id="auth-heading" className="text-lg font-bold">
                {isRegister ? "Registrasi warga" : "Masuk"}
              </h2>
              <p className="text-sm text-muted">Email dan kata sandi</p>
            </div>
          </div>

          <form onSubmit={(event) => void submit(event)} className="mt-6 space-y-5" aria-busy={busy}>
            {isRegister ? (
              <div>
                <label htmlFor="auth-name" className="mb-2 block text-sm font-semibold">Nama lengkap</label>
                <input
                  id="auth-name"
                  name="name"
                  autoComplete="name"
                  required
                  minLength={2}
                  maxLength={120}
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  className="min-h-12 w-full rounded-lg border border-input-border bg-white/90 px-3 text-base transition-colors focus:border-brand-strong"
                />
              </div>
            ) : null}
            <div>
              <label htmlFor="auth-email" className="mb-2 block text-sm font-semibold">Email</label>
              <input
                id="auth-email"
                name="email"
                type="email"
                autoComplete="username"
                required
                maxLength={254}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="min-h-12 w-full rounded-lg border border-input-border bg-white/90 px-3 text-base transition-colors focus:border-brand-strong"
              />
            </div>
            <div>
              <label htmlFor="auth-password" className="mb-2 block text-sm font-semibold">Kata sandi</label>
              <input
                id="auth-password"
                name="password"
                type="password"
                autoComplete={isRegister ? "new-password" : "current-password"}
                required
                minLength={isRegister ? 12 : 1}
                maxLength={128}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                aria-describedby={isRegister ? "password-hint" : undefined}
                className="min-h-12 w-full rounded-lg border border-input-border bg-white/90 px-3 text-base transition-colors focus:border-brand-strong"
              />
              {isRegister ? (
                <p id="password-hint" className="mt-2 text-sm leading-relaxed text-muted">
                  Gunakan minimal 12 karakter.
                </p>
              ) : null}
            </div>
            {error ? <p role="alert" className="rounded-lg bg-danger-soft p-3 text-sm text-danger">{error}</p> : null}
            <button
              type="submit"
              disabled={busy}
              className="min-h-12 w-full rounded-lg bg-brand px-4 text-base font-bold text-ink transition hover:brightness-95 disabled:cursor-wait disabled:opacity-60"
            >
              {busy ? "Memproses…" : isRegister ? "Buat akun" : "Masuk"}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-muted">
            {isRegister ? "Sudah punya akun?" : "Belum punya akun warga?"}{" "}
            <a className="font-semibold text-brand-strong underline underline-offset-2" href={isRegister ? "/login" : "/register"}>
              {isRegister ? "Masuk" : "Daftar"}
            </a>
          </p>
          <p className="mt-5 border-t border-line pt-4 text-center text-xs leading-relaxed text-muted">
            Akun admin pemerintah dibuat oleh pengelola sistem dan tidak dapat didaftarkan dari halaman ini.
          </p>
        </section>
      </section>
    </AppShell>
  );
}
