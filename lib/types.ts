export type Cell = string | number | null;
export type Row = Record<string, Cell> & { __row: number };

export type Currency = "GBP" | "USD" | "EUR";
export type ColType = "number" | "date" | "text" | "empty";

export interface ColumnProfile {
  name: string;
  type: ColType;
  missing: number;
  sentinelMissing: number;
  distinct: number;
  samples: string[];
  numeric?: { min: number; max: number; sum: number; negatives: number };
  dateFormats?: { pattern: string; count: number }[];
  dateOrder?: string;
  variants?: { normalized: string; raw: string[]; rows: number }[];
}

export type FlagKind = "duplicates" | "missing" | "date_formats" | "variants" | "negatives" | "truncation" | "header_repeat" | "total_mismatch";

export interface Flag {
  id: string;
  kind: FlagKind;
  severity: "material" | "info";
  title: string;
  detail: string;
  evidenceRows: number[];
  impact?: { amountColumn: string; amount: number; sharePct: number };
}

export interface Dataset {
  id: string;
  name: string;
  sourceUrl?: string;
  license?: string;
  rows: Row[];
  columns: string[];
  profile: ColumnProfile[];
  flags: Flag[];
  amountColumn?: string;
  currency: Currency;
  dedupedRows: Row[];
  duplicateRowCount: number;
  promptProfile: string;
}

export interface SampleMeta {
  id: string;
  name: string;
  file: string;
  description: string;
  rows: number;
  sourceUrl: string;
  license: string;
  currency: Currency;
  traps: string[];
}

export type ValueFormat = "currency" | "number" | "percent" | "text";

export interface Kpi {
  label: string;
  value: number | string;
  format: ValueFormat;
}

export interface ChartSpec {
  type: "bar" | "line";
  title: string;
  x_label: string;
  y_label: string;
  format: ValueFormat;
  data: { label: string; value: number }[];
}

export interface TableSpec {
  columns: { key: string; label: string; format: ValueFormat }[];
  rows: Record<string, string | number>[];
}

export interface AnalysisResult {
  headline: Kpi;
  kpis: Kpi[];
  chart?: ChartSpec;
  table?: TableSpec;
  source_rows: number[];
  assumptions: string[];
  notes?: string;
}

export interface Fact {
  id: number;
  label: string;
  value: number | string;
  format: ValueFormat;
  formatted: string;
}

export interface Plan {
  restated_question: string;
  metric: string;
  group_by: string[];
  filters: string[];
  time_range: string;
  assumptions: string[];
  data_quality_notes: string[];
}

export interface StepLog {
  step: "plan" | "code" | "repair" | "narrate" | "claims" | "check" | "verdict";
  attempt: number;
  scenario?: "recorded" | "deduped";
  model: string;
  latencyMs: number;
  promptTokens: number;
  completionTokens: number;
  costUsd: number;
  ok: boolean;
}

export type ClaimVerdict = "verified" | "wrong" | "unsupported";

export interface AuditedClaim {
  id: number;
  text: string;
  claimed: number;
  claimedFormatted: string;
  format: ValueFormat;
  verdict: ClaimVerdict;
  computed: number | null;
  computedFormatted: string;
  dedupedComputed: number | null;
  delta: number | null;
  pct: number | null;
  explanation: string;
  sourceRows: number[];
}

export interface AuditResult {
  answerText: string;
  claims: AuditedClaim[];
  counts: { verified: number; wrong: number; unsupported: number };
  verdictText: string;
  code: string;
  steps: StepLog[];
  totalMs: number;
  generatedAt: string;
}

export interface ModelResponse {
  content: string;
  servedModel: string;
  latencyMs: number;
  promptTokens: number;
  completionTokens: number;
  costUsd: number;
}

export interface ModelMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export type ModelCaller = (messages: ModelMessage[], opts?: { temperature?: number; maxTokens?: number }) => Promise<ModelResponse>;

export interface ExecResult {
  ok: boolean;
  result?: AnalysisResult;
  error?: string;
}

export type PythonRunner = (code: string, rows: Row[]) => Promise<ExecResult>;

export interface Narrative {
  text: string;
  factIds: number[];
  grounded: boolean;
}

export interface ScenarioResult {
  result: AnalysisResult;
  facts: Fact[];
  narrative: Narrative;
  sourceRows: number[];
}

export interface MaterialDifference {
  delta: number;
  pct: number;
  recordedHeadline: number;
  dedupedHeadline: number;
}

export interface Answer {
  question: string;
  plan: Plan;
  code: string;
  codeAttempts: number;
  scenarios: { recorded: ScenarioResult; deduped?: ScenarioResult };
  materialDifference?: MaterialDifference;
  steps: StepLog[];
  totalMs: number;
  generatedAt: string;
}

export interface PipelineProgress {
  step: "profile" | "plan" | "code" | "execute" | "verify" | "repair" | "scenario" | "narrate" | "done";
  status: "start" | "ok" | "retry" | "error";
  detail?: string;
  log?: StepLog;
}
