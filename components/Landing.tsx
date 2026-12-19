"use client";

import { useRef, useState } from "react";
import { AlertTriangle, ArrowRight, Loader2, UploadCloud } from "lucide-react";
import { SAMPLES } from "@/lib/samples";

interface LandingProps {
  onSample: (id: string) => void;
  onFile: (file: File) => void;
  loadingSample: string | null;
  engine: { status: "idle" | "loading" | "ready" | "error"; detail?: string };
  error: string | null;
}

export default function Landing({ onSample, onFile, loadingSample, engine, error }: LandingProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const primary = SAMPLES[0];
  const others = SAMPLES.slice(1);

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) onFile(file);
  };

  return (
    <main className="hero-glow relative flex-1">
      <div className="grid-bg pointer-events-none absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_80%_60%_at_50%_0%,black,transparent)]" />
      <div className="relative mx-auto max-w-4xl px-5 pb-20 pt-12 sm:px-8 sm:pt-16">
        <h1 className="animate-fade-up text-center text-[40px] font-semibold leading-[1.02] tracking-[-0.04em] text-ink sm:text-[58px]">
          Every number <span className="serif-accent bg-gradient-to-r from-[#d8ff7d] via-[#c8f560] to-[#3ef0a8] bg-clip-text text-transparent">comes with receipts.</span>
        </h1>
        <p className="animate-fade-up mx-auto mt-4 max-w-2xl text-center text-[16px] leading-relaxed text-ink-2/85 sm:text-[17px] [animation-delay:60ms]">
          Drop a spreadsheet, then ask a question — or paste any AI answer and have every number recomputed in your browser.
        </p>

        <div
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFiles(e.dataTransfer.files);
          }}
          className={`animate-fade-up group focus-ring relative mt-10 flex cursor-pointer flex-col items-center justify-center rounded-2xl border px-8 py-12 text-center transition-all [animation-delay:120ms] ${
            dragging
              ? "scale-[1.01] border-green bg-green/10 shadow-[0_0_0_4px_rgba(200,245,96,0.08)]"
              : "border-line-2 bg-gradient-to-b from-raised to-card hover:border-green/50 hover:shadow-[0_0_0_4px_rgba(200,245,96,0.05)]"
          }`}
        >
          <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-green text-[#0b0e06] transition-transform group-hover:-translate-y-0.5">
            <UploadCloud className="h-7 w-7" strokeWidth={2} />
          </div>
          <div className="text-[19px] font-semibold tracking-[-0.01em] text-ink">Drop a CSV or XLSX here</div>
          <div className="mt-1.5 text-[13.5px] text-muted">or click to browse your files</div>
          <input
            ref={inputRef}
            type="file"
            accept=".csv,.tsv,.xlsx,.xls"
            className="hidden"
            onChange={(e) => {
              handleFiles(e.target.files);
              e.currentTarget.value = "";
            }}
          />
        </div>

        {error && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-red-line bg-red-tint px-3.5 py-2.5 text-[13px] text-red">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="animate-fade-up mt-5 flex flex-col items-center gap-3 sm:flex-row sm:justify-center [animation-delay:180ms]">
          <span className="mono whitespace-nowrap text-[10px] uppercase tracking-[0.14em] text-faint">No file handy?</span>
          <button
            onClick={() => onSample(primary.id)}
            disabled={loadingSample !== null}
            className="focus-ring inline-flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-green px-4 text-[13.5px] font-semibold text-[#0b0e06] transition-colors hover:bg-green-2 disabled:opacity-60"
          >
            {loadingSample === primary.id ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Try the {primary.name.split(" · ")[0]} sample
            <ArrowRight className="h-4 w-4" />
          </button>
          {others.map((s) => (
            <button
              key={s.id}
              onClick={() => onSample(s.id)}
              disabled={loadingSample !== null}
              className="focus-ring inline-flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-line bg-card px-3.5 text-[13px] font-medium text-ink-2 transition-colors hover:border-green/50 hover:text-green disabled:opacity-60"
            >
              {loadingSample === s.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              {s.name.split(" · ")[0]} sample
            </button>
          ))}
        </div>

        <div className="animate-fade-up receipt-paper mt-10 overflow-hidden rounded-2xl shadow-float [animation-delay:240ms]">
          <div className="flex items-center justify-between border-b border-dashed border-[#cfc5b1] px-5 py-2.5">
            <span className="mono text-[9.5px] font-semibold uppercase tracking-[0.18em] text-[#7a1d1d]">Real example · AI answer audited</span>
            <span className="mono text-[9.5px] uppercase tracking-[0.14em] text-[#6d6555]">Defra spend · Mar 2024</span>
          </div>
          <div className="grid gap-px bg-[#e3dac8] sm:grid-cols-3">
            {[
              { label: "AI answer said", value: "£410,812,523.75", tone: "text-[#7a1d1d] line-through decoration-[#7a1d1d]/40" },
              { label: "The file computes", value: "£411,292,350.00", tone: "text-[#0d5c44]" },
              { label: "Off by", value: "£479,826", tone: "text-[#9a5b08]" },
            ].map((cell) => (
              <div key={cell.label} className="bg-[#f6f1e6] px-5 py-3.5">
                <div className="text-[11px] text-[#6d6555]">{cell.label}</div>
                <div className={`mono mt-1 text-[19px] font-semibold tracking-[-0.02em] ${cell.tone}`}>{cell.value}</div>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between gap-3 px-5 py-2.5">
            <span className="text-[11.5px] text-[#4c4638]">The same model, given the whole file and the duplicate warning, still missed the total.</span>
            <a href="/eval" className="mono shrink-0 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#14120d] underline decoration-[#9c937f] underline-offset-4 hover:text-[#0d5c44]">
              See the eval →
            </a>
          </div>
        </div>

        <div className="mono mt-6 flex items-center justify-center gap-2 text-[10px] uppercase tracking-[0.12em] text-muted">
          {engine.status === "ready" && (
            <>
              <span className="h-1.5 w-1.5 rounded-full bg-mint shadow-[0_0_8px_#3ef0a8]" /> Local Python sandbox ready · files stay on this device
            </>
          )}
          {engine.status === "loading" && (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin text-amber" /> {engine.detail ?? "Warming local Python sandbox…"}
            </>
          )}
          {engine.status === "error" && (
            <>
              <AlertTriangle className="h-3.5 w-3.5 text-red" /> Sandbox failed to load: {engine.detail}
            </>
          )}
        </div>
      </div>
    </main>
  );
}
