import type { Metadata } from "next";
import EvalReport from "./EvalReport";

export const metadata: Metadata = {
  title: "Eval — ProofSheet vs a single-shot LLM",
  description:
    "Reproducible evaluation of ProofSheet (plan → code → local pandas → grounded narrative) against a single-shot Nexus Auto baseline on real, messy public datasets.",
};

export default function EvalPage() {
  return <EvalReport />;
}
