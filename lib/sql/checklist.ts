export type ChecklistItem = {
  label: string;
  pattern: string;
  negate: boolean;
};

export type ChecklistResult = ChecklistItem & { met: boolean };

function stripNoise(sql: string) {
  return sql
    .replace(/--[^\n]*/g, " ")
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/'(?:[^']|'')*'/g, "''");
}

export function evaluateChecklist(items: ChecklistItem[], sql: string): ChecklistResult[] {
  const cleaned = stripNoise(sql);
  return items.map((item) => {
    let matches = false;
    try {
      matches = new RegExp(item.pattern, "i").test(cleaned);
    } catch {
      matches = false;
    }
    return { ...item, met: item.negate ? !matches : matches };
  });
}

export function toChecklist(value: unknown): ChecklistItem[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    if (!entry || typeof entry !== "object") return [];
    const { label, pattern, negate } = entry as Partial<ChecklistItem>;
    if (typeof label !== "string" || typeof pattern !== "string" || !label || !pattern) return [];
    return [{ label, pattern, negate: negate === true }];
  });
}

// One item per line: "Label | regex". Prefix the regex with "!" to require that it is absent.
export function parseChecklistText(text: string): ChecklistItem[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const separator = line.indexOf("|");
      if (separator < 1) throw new Error(`Checklist line "${line}" must look like: Label | regex`);
      const label = line.slice(0, separator).trim();
      let pattern = line.slice(separator + 1).trim();
      const negate = pattern.startsWith("!");
      if (negate) pattern = pattern.slice(1).trim();
      if (!label || !pattern) throw new Error(`Checklist line "${line}" must look like: Label | regex`);
      try {
        new RegExp(pattern, "i");
      } catch {
        throw new Error(`Invalid regex in checklist line "${line}"`);
      }
      return { label, pattern, negate };
    });
}

export function formatChecklistText(items: ChecklistItem[]): string {
  return items.map((item) => `${item.label} | ${item.negate ? "!" : ""}${item.pattern}`).join("\n");
}
