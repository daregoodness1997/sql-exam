"use client";

import { useEffect, useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import {
  formatChecklistText,
  type ChecklistItem,
} from "@/lib/sql/checklist";

type ChecklistRow = ChecklistItem & { id: number };

export function ChecklistEditor({
  idPrefix,
  items,
}: {
  idPrefix: string;
  items: ChecklistItem[];
}) {
  const nextId = useRef(items.length);
  const patternInputs = useRef<Record<number, HTMLInputElement | null>>({});
  const [rows, setRows] = useState<ChecklistRow[]>(
    items.map((item, id) => ({ ...item, id })),
  );

  useEffect(() => {
    rows.forEach((row) => {
      const input = patternInputs.current[row.id];
      if (!input) return;
      if (!row.pattern.trim()) {
        input.setCustomValidity("");
        return;
      }

      try {
        new RegExp(row.pattern, "i");
        input.setCustomValidity("");
      } catch {
        input.setCustomValidity("Enter a valid SQL keyword or regular expression.");
      }
    });
  }, [rows]);

  function updateRow(id: number, patch: Partial<ChecklistItem>) {
    setRows((current) =>
      current.map((row) => (row.id === id ? { ...row, ...patch } : row)),
    );
  }

  const serialized = formatChecklistText(
    rows.map(({ label, pattern, negate }) => ({ label, pattern, negate })),
  );

  return (
    <section className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
      <input type="hidden" name="checklist" value={serialized} />

      <div>
        <h3 className="text-sm font-semibold text-[#111827]">
          Grading requirements
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          Optional rules checked against the student&apos;s SQL, in addition to
          the result. For example, require a JOIN or prevent SELECT *.
        </p>
      </div>

      {rows.length > 0 ? (
        <div className="space-y-3">
          {rows.map((row, index) => {
            let patternError = "";
            if (row.pattern.trim()) {
              try {
                new RegExp(row.pattern, "i");
              } catch {
                patternError = "Use a valid SQL keyword or regular expression.";
              }
            }

            return (
              <div
                className="grid gap-2 rounded-xl border border-slate-200 bg-white p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
                key={row.id}
              >
                <div className="field">
                  <label htmlFor={`${idPrefix}-checklist-label-${row.id}`}>
                    Requirement
                  </label>
                  <input
                    id={`${idPrefix}-checklist-label-${row.id}`}
                    value={row.label}
                    onChange={(event) =>
                      updateRow(row.id, { label: event.target.value })
                    }
                    placeholder="Uses a JOIN"
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor={`${idPrefix}-checklist-pattern-${row.id}`}>
                    SQL must
                  </label>
                  <div className="flex gap-2">
                    <select
                      aria-label={`Requirement ${index + 1}: SQL must`}
                      className="!w-auto shrink-0"
                      value={row.negate ? "exclude" : "include"}
                      onChange={(event) =>
                        updateRow(row.id, {
                          negate: event.target.value === "exclude",
                        })
                      }
                    >
                      <option value="include">Include</option>
                      <option value="exclude">Not include</option>
                    </select>
                    <input
                      id={`${idPrefix}-checklist-pattern-${row.id}`}
                      ref={(element) => {
                        patternInputs.current[row.id] = element;
                      }}
                      value={row.pattern}
                      onChange={(event) =>
                        updateRow(row.id, { pattern: event.target.value })
                      }
                      placeholder="JOIN or GROUP BY"
                      aria-invalid={Boolean(patternError)}
                      required
                    />
                  </div>
                  {patternError ? (
                    <p className="mt-1 text-xs text-rose-600" role="alert">
                      {patternError}
                    </p>
                  ) : null}
                </div>

                <button
                  className="button danger small self-end"
                  type="button"
                  aria-label={`Remove requirement ${index + 1}`}
                  title="Remove requirement"
                  onClick={() =>
                    setRows((current) =>
                      current.filter((item) => item.id !== row.id),
                    )
                  }
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span className="sm:hidden">Remove</span>
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="rounded-lg border border-dashed border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-500">
          No extra requirements. Add one to enforce a specific SQL technique or
          restriction.
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          className="button small"
          type="button"
          onClick={() => {
            const id = nextId.current++;
            setRows((current) => [
              ...current,
              { id, label: "", pattern: "", negate: false },
            ]);
          }}
        >
          <Plus className="h-3.5 w-3.5" />
          Add requirement
        </button>
        <span className="text-[11px] text-slate-400">
          Examples: <code className="font-mono">JOIN</code>,{" "}
          <code className="font-mono">GROUP BY</code>,{" "}
          <code className="font-mono">SELECT *</code>
        </span>
      </div>
    </section>
  );
}
