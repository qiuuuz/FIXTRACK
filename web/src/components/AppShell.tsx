import { ClipboardList } from "lucide-react";
import type { ReactNode } from "react";
import GradientASCII from "@/components/GradientASCII";
import { GlassSurface } from "@/components/GlassSurface";

interface AppShellProps {
  variant?: "default" | "auth";
  headerSlot?: ReactNode;
  navSlot?: ReactNode;
  children: ReactNode;
}

export function AppShell({ variant = "default", headerSlot, navSlot, children }: AppShellProps) {
  const isAuth = variant === "auth";

  return (
    <div className="relative isolate min-h-screen">
      <div aria-hidden="true" className={`pointer-events-none fixed inset-0 z-0 ${isAuth ? "opacity-50" : ""}`}>
        <GradientASCII
          colors={["#d8891e", "#fffdf6", "#ffeba5", "#f8c138"]}
          shape="horizon"
          characters=" =+xX0S8#@"
          cellSize={18}
          density={0.8}
          glyphOpacity={isAuth ? 0.65 : 0.85}
          glow={isAuth ? 0.12 : 0.2}
          depthOfField={0}
          flicker={isAuth ? 0.06 : 0.2}
          softness={0.5}
          scale={1}
          flow={isAuth ? 0.25 : 0.5}
          speed={isAuth ? 0.65 : 1}
          gradientOpacity={isAuth ? 0.72 : 0.9}
          grain={0.08}
          variation={0}
          mouseInteraction={!isAuth}
          scrambleRadius={0.1}
          clickEffect={isAuth ? "none" : "wave"}
          intro={!isAuth}
          lightMode={false}
          className="h-full w-full"
        />
      </div>
      <div className="relative z-10 min-h-screen">
        <header className="glass-panel border-b border-line bg-surface">
          <div className="mx-auto flex min-h-16 max-w-7xl flex-nowrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex min-w-0 shrink-0 items-center gap-3">
              <div className="grid size-10 shrink-0 place-items-center rounded-[13px] bg-brand text-ink shadow-sm shadow-brand/20" aria-hidden="true">
                <ClipboardList size={20} strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <p className="text-base font-bold tracking-tight">FIXTRACK</p>
                <p className="hidden text-[11px] font-semibold uppercase tracking-[0.14em] text-muted sm:block">Penanganan fasilitas</p>
              </div>
            </div>
            <div className="ml-auto flex shrink-0 items-center">{headerSlot}</div>
          </div>
          {navSlot ? <div className="border-t border-line">{navSlot}</div> : null}
        </header>
        <main
          className={`mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 ${
            isAuth ? "py-4 sm:py-6 lg:py-8" : "py-6 lg:py-8"
          }`}
        >
          <GlassSurface
            width="100%"
            height="auto"
            borderRadius={30}
            backgroundOpacity={isAuth ? 0.46 : 0.3}
            blur={isAuth ? 18 : 16}
            saturation={1.15}
            className={`${isAuth ? "" : "min-h-[65vh]"} p-4 text-ink sm:p-6 lg:p-8`}
          >
            {children}
          </GlassSurface>
        </main>
        <footer className="mx-auto max-w-7xl px-4 pb-8 text-xs leading-relaxed text-muted sm:px-6 lg:px-8">
          <GlassSurface
            height="auto"
            borderRadius={18}
            backgroundOpacity={0.24}
            blur={12}
            className="px-4 py-3"
          >
            <p>
              Hindari menyertakan data pribadi sensitif dalam laporan. Informasi tindak lanjut ditampilkan sesuai hak akses akun.
            </p>
          </GlassSurface>
        </footer>
      </div>
    </div>
  );
}
