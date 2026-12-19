"use client";

import { useRef, useState } from "react";
import { AlertTriangle, ArrowRight, Check, FileSpreadsheet, Loader2, Lock, ReceiptText, ScanSearch, UploadCloud } from "lucide-react";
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

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) onFile(file);
  };

  return (
    <main className="relative overflow-hidden">
      <div className="paper-grid pointer-events-none absolute inset-0 opacity-70 [mask-image:radial-gradient(ellipse_75%_55%_at_50%_0%,black,transparent)]" />
      <div className="relative mx-auto max-w-6xl px-5 pb-20 pt-12 sm:px-8 sm:pt-16">
        <div className="grid items-center gap-12 lg:grid-cols-[1.08fr_0.92fr]">
          <div className="animate-fade-up">
            <div className="mono mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-card/80 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-green" />
              For finance ops &amp; audit teams
            </div>
            <h1 className="text-[44px] font-semibold leading-[1.02] tracking-[-0.035em] text-ink sm:text-[60px]">
              Ask your spreadsheet anything.
              <span className="serif-accent mt-2 block text-[46px] leading-[1.05] text-green sm:text-[62px]">Every number comes with receipts.</span>
            </h1>
            <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-ink-2">
              ProofSheet computes every figure locally in your browser, traces it to the rows behind it, and flags dirty data before it
              changes the answer — so you can defend every number you put your name on.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-4 w-4 text-green" /> Numbers computed, never typed by a model
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-4 w-4 text-green" /> Your file never leaves this browser
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-4 w-4 text-green" /> Every step routed by Nexus Auto
              </span>
            </div>

            <div className="mt-7 flex items-center gap-2 text-[12.5px] text-muted">
              {engine.status === "ready" && (
                <>
                  <span className="h-2 w-2 rounded-full bg-green" /> Local Python sandbox ready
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

          <div className="animate-fade-up [animation-delay:90ms]">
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
              className={`group relative flex cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed bg-card px-8 py-12 text-center shadow-card transition-all ${
                dragging ? "scale-[1.01] border-green bg-green-tint/50" : "border-line-2 hover:border-green/60 hover:shadow-float"
              }`}
            >
              <div className="mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-green-tint text-green transition-transform group-hover:-translate-y-0.5">
                <UploadCloud className="h-7 w-7" strokeWidth={1.8} />
              </div>
              <div className="text-[19px] font-semibold tracking-[-0.01em]">Drop a CSV or XLSX here</div>
              <div className="mt-1.5 text-[14px] text-muted">or click to browse your files</div>
              <div className="mono mt-6 inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-3 py-1 text-[11px] text-muted">
                <Lock className="h-3 w-3 text-green" /> Parsed &amp; computed on this device
              </div>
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
          </div>
        </div>

        <section className="mt-16">
          <div className="mb-4 flex items-end justify-between">
            <div>
              <div className="mono text-[11px] font-medium uppercase tracking-[0.16em] text-faint">No file handy?</div>
              <h2 className="mt-1 text-[20px] font-semibold tracking-[-0.02em]">Start with a real, messy public dataset</h2>
            </div>
            <div className="hidden text-[12.5px] text-muted sm:block">Real files, real traps — bundled with sources.</div>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {SAMPLES.map((s, i) => (
              <button
                key={s.id}
                onClick={() => onSample(s.id)}
                disabled={loadingSample !== null}
                style={{ animationDelay: `${140 + i * 60}ms` }}
                className="animate-fade-up group flex flex-col rounded-2xl border border-line bg-card p-5 text-left shadow-card transition-all hover:-translate-y-0.5 hover:border-green/50 hover:shadow-float disabled:opacity-60"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="grid h-10 w-10 place-items-center rounded-xl bg-paper-2 text-ink-2">
                    <FileSpreadsheet className="h-5 w-5" strokeWidth={1.8} />
                  </div>
                  {loadingSample === s.id ? (
                    <Loader2 className="h-4 w-4 animate-spin text-green" />
                  ) : (
                    <ArrowRight className="h-4 w-4 text-faint transition-all group-hover:translate-x-0.5 group-hover:text-green" />
                  )}
                </div>
                <div className="mt-4 text-[15.5px] font-semibold tracking-[-0.01em]">{s.name}</div>
                <div className="mt-1 text-[13px] leading-snug text-muted">{s.description}</div>
                <div className="mono mt-3 text-[11.5px] text-faint">
                  {s.rows.toLocaleString()} rows · {s.license}
                </div>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {s.traps.slice(0, 2).map((t) => (
                    <span key={t} className="inline-flex items-center gap-1 rounded-md border border-amber-line bg-amber-tint px-2 py-0.5 text-[11px] font-medium text-amber">
                      <AlertTriangle className="h-2.5 w-2.5" /> {t}
                    </span>
                  ))}
                </div>
              </button>
            ))}
          </div>
        </section>

        <section className="mt-16 grid gap-4 rounded-3xl border border-line bg-card/70 p-6 sm:grid-cols-3 sm:p-8">
          {[
            { icon: Lock, n: "01", title: "Load", body: "Your CSV or XLSX is parsed and profiled in the browser. Nothing is uploaded to a server." },
            { icon: ScanSearch, n: "02", title: "Ask", body: "Nexus Auto plans the analysis and writes Python. The code runs in a local sandbox — the model never types a number." },
            { icon: ReceiptText, n: "03", title: "Check the receipts", body: "Click any figure to see the rows behind it, the code that computed it, and what duplicates or gaps would change." },
          ].map(({ icon: Icon, n, title, body }) => (
            <div key={n} className="flex gap-4">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line bg-paper text-green">
                <Icon className="h-5 w-5" strokeWidth={1.8} />
              </div>
              <div>
                <div className="mono text-[11px] text-faint">{n}</div>
                <div className="text-[15px] font-semibold tracking-[-0.01em]">{title}</div>
                <p className="mt-1 text-[13px] leading-relaxed text-muted">{body}</p>
              </div>
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}
