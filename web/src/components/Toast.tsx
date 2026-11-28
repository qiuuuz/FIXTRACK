import { AlertCircle, CheckCircle2 } from "lucide-react";

export interface ToastMessage {
  kind: "success" | "error";
  text: string;
}

export function Toast({ message }: { message: ToastMessage | null }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-md items-start gap-2 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg transition-opacity ${
        message ? "opacity-100" : "opacity-0"
      } ${message?.kind === "error" ? "bg-danger" : "bg-ink"}`}
    >
      {message?.kind === "error" ? (
        <AlertCircle size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
      ) : (
        <CheckCircle2 size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
      )}
      <span>{message?.text ?? ""}</span>
    </div>
  );
}
