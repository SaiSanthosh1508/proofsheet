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
    <main className="hero-glow relative overflow-hidden">
      <div className="grid-bg pointer-events-none absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_80%_60%_at_50%_0%,black,transparent)]" />
      <div className="relative mx-auto max-w-[1320px] px-5 pb-24 pt-14 sm:px-8 sm:pt-20">
        <div className="grid items-start gap-14 lg:grid-cols-[1.06fr_0.94fr]">
          <div className="animate-fade-up">
            <div className="mono mb-7 inline-flex items-center gap-2.5 rounded-full border border-line bg-card/70 px-3.5 py-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-green shadow-[0_0_10px_#c8f560]" />
              For finance ops &amp; audit teams · AI answer audit
            </div>
            <h1 className="text-[46px] font-semibold leading-[1.0] tracking-[-0.04em] text-ink sm:text-[62px]">
              Your AI said this about your data.
              <span className="serif-accent mt-3 block bg-gradient-to-r from-[#d8ff7d] via-[#c8f560] to-[#3ef0a8] bg-clip-text pb-2 text-[46px] leading-[1.02] text-transparent sm:text-[66px]">
                Every number comes with receipts.
              </span>
            </h1>
            <p className="mt-7 max-w-xl text-[16.5px] leading-relaxed text-ink-2/85">
              Paste any AI answer about a spreadsheet. ProofSheet extracts every number, recomputes it locally in your browser, and stamps each claim{" "}
              <span className="text-mint">verified</span>, <span className="text-red">wrong</span> or <span className="text-amber">unsupported</span> — with the
              source rows and the code. Or ask the file yourself and get a grounded answer you can defend.
            </p>

            <div className="mt-8 grid max-w-xl gap-2.5 text-[13.5px] text-ink-2/80">
              {[
                "Numbers are computed, never typed by a model",
                "Your file's rows never leave this browser",
                "Every step routed by Nexus Auto — served model, latency and cost on the record",
              ].map((t) => (
                <span key={t} className="inline-flex items-center gap-2.5">
                  <span className="grid h-4 w-4 place-items-center rounded-full bg-green/15 text-green">
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                  {t}
                </span>
              ))}
            </div>

            <div className="mt-9 flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
              {engine.status === "ready" && (
                <>
                  <span className="h-1.5 w-1.5 rounded-full bg-mint shadow-[0_0_8px_#3ef0a8]" /> Local Python sandbox ready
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

          <div className="animate-fade-up space-y-4 [animation-delay:90ms]">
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
              className={`group focus-ring relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border px-8 py-10 text-center transition-all ${
                dragging
                  ? "scale-[1.01] border-green bg-green/10 shadow-[0_0_0_4px_rgba(200,245,96,0.08)]"
                  : "border-line-2 bg-gradient-to-b from-raised to-card hover:border-green/50 hover:shadow-[0_0_0_4px_rgba(200,245,96,0.05)]"
              }`}
            >
              <div className="mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-green text-[#0b0e06] transition-transform group-hover:-translate-y-0.5">
                <UploadCloud className="h-7 w-7" strokeWidth={2} />
              </div>
              <div className="text-[19px] font-semibold tracking-[-0.01em] text-ink">Drop a CSV or XLSX here</div>
              <div className="mt-1.5 text-[13.5px] text-muted">or click to browse your files</div>
              <div className="mono mt-6 inline-flex items-center gap-1.5 rounded-full border border-line bg-paper/60 px-3 py-1 text-[10px] uppercase tracking-[0.1em] text-muted">
                <Lock className="h-3 w-3 text-mint" /> Parsed &amp; computed on this device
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
              <div className="flex items-start gap-2 rounded-xl border border-red-line bg-red-tint px-3.5 py-2.5 text-[13px] text-red">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="receipt-paper relative overflow-hidden rounded-2xl shadow-float">
              <div className="flex items-center justify-between border-b border-dashed border-[#cfc5b1] px-5 py-3">
                <span className="mono text-[9.5px] font-semibold uppercase tracking-[0.18em] text-[#7a1d1d]">Specimen · AI answer audited</span>
                <span className="mono text-[9.5px] uppercase tracking-[0.14em] text-[#6d6555]">Defra spend · Mar 2024</span>
              </div>
              <div className="px-5 py-4">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[11.5px] text-[#6d6555]">AI answer said</span>
                  <span className="mono text-[14.5px] font-semibold text-[#7a1d1d] line-through decoration-[#7a1d1d]/50">£410,812,523.75</span>
                </div>
                <div className="mt-1.5 flex items-baseline justify-between gap-3">
                  <span className="text-[11.5px] text-[#6d6555]">The file computes</span>
                  <span className="mono text-[15px] font-semibold text-[#0d5c44]">£411,292,350.00</span>
                </div>
                <div className="mt-1.5 flex items-baseline justify-between gap-3">
                  <span className="text-[11.5px] text-[#6d6555]">De-duplicated truth</span>
                  <span className="mono text-[13px] font-semibold text-[#14120d]">£408,005,849.81</span>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3 border-t border-dashed border-[#cfc5b1] pt-3">
                  <span className="mono text-[11px] font-semibold text-[#9a5b08]">✗ WRONG by £479,826 · 39 duplicate rows</span>
                  <span className="receipt-stamp mono shrink-0 rounded-sm px-1.5 py-0.5 text-[8px] font-bold">VERIFIED</span>
                </div>
                <p className="mt-3 text-[11.5px] leading-relaxed text-[#4c4638]">
                  A single-shot LLM was off by <span className="mono font-semibold text-[#7a1d1d]">£479,826</span> even with the duplicate note in its prompt. ProofSheet stamped the claim wrong, showed the rows and recomputed the figure — locally.
                </p>
                <a href="/eval" className="mono mt-2 inline-flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#14120d] underline decoration-[#9c937f] underline-offset-4 hover:text-[#0d5c44]">
                  See the eval <ArrowRight className="h-3 w-3" />
                </a>
              </div>
            </div>
          </div>
        </div>

        <section className="mt-20">
          <div className="mb-5 flex items-end justify-between">
            <div>
              <div className="mono text-[10px] font-medium uppercase tracking-[0.18em] text-faint">No file handy?</div>
              <h2 className="mt-1.5 text-[24px] font-semibold tracking-[-0.025em]">Start with a real, messy public dataset</h2>
            </div>
            <div className="mono hidden text-[10.5px] uppercase tracking-[0.1em] text-faint sm:block">Real files · real traps · sources bundled</div>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {SAMPLES.map((s, i) => (
              <button
                key={s.id}
                onClick={() => onSample(s.id)}
                disabled={loadingSample !== null}
                style={{ animationDelay: `${140 + i * 60}ms` }}
                className="group animate-fade-up focus-ring flex flex-col rounded-2xl border border-line bg-gradient-to-b from-raised to-card p-5 text-left transition-all hover:-translate-y-0.5 hover:border-green/45 hover:shadow-[0_0_0_4px_rgba(200,245,96,0.05)] disabled:opacity-60"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="grid h-10 w-10 place-items-center rounded-xl border border-line bg-paper text-green">
                    <FileSpreadsheet className="h-5 w-5" strokeWidth={1.8} />
                  </div>
                  {loadingSample === s.id ? (
                    <Loader2 className="h-4 w-4 animate-spin text-green" />
                  ) : (
                    <ArrowRight className="h-4 w-4 text-faint transition-all group-hover:translate-x-0.5 group-hover:text-green" />
                  )}
                </div>
                <div className="mt-4 text-[16px] font-semibold tracking-[-0.015em] text-ink">{s.name}</div>
                <div className="mt-1 text-[13px] leading-snug text-muted">{s.description}</div>
                <div className="mono mt-3 text-[10.5px] uppercase tracking-[0.06em] text-faint">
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

        <section className="mt-20 grid gap-0 border-y border-line sm:grid-cols-3">
          {[
            { icon: Lock, n: "01", title: "Load", body: "Your CSV or XLSX is parsed and profiled in the browser. Nothing is uploaded to a server." },
            { icon: ScanSearch, n: "02", title: "Audit or ask", body: "Paste any AI answer: ProofSheet extracts every claim and recomputes it with pandas in a local sandbox. Or ask the file yourself — the model plans and writes code, never numbers." },
            { icon: ReceiptText, n: "03", title: "Check the receipts", body: "Each claim is stamped verified, wrong or unsupported with its source rows and code — and duplicates that change the number are quantified, not guessed." },
          ].map(({ icon: Icon, n, title, body }, i) => (
            <div key={n} className={`flex gap-4 px-0 py-7 sm:px-7 ${i > 0 ? "border-t border-line sm:border-l sm:border-t-0 sm:border-l" : ""} ${i === 0 ? "sm:pl-0" : ""}`}>
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line bg-card text-green">
                <Icon className="h-5 w-5" strokeWidth={1.8} />
              </div>
              <div>
                <div className="mono text-[10px] tracking-[0.14em] text-green">{n}</div>
                <div className="mt-0.5 text-[15.5px] font-semibold tracking-[-0.015em] text-ink">{title}</div>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{body}</p>
              </div>
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}
