import { formatChecklistText, toChecklist } from "@/lib/sql/checklist";
import { QUESTION_CATEGORIES, QUESTION_DIFFICULTIES } from "@/lib/question-categories";

export type QuestionDefaults = {
  title: string;
  prompt: string;
  category: string;
  difficulty: string;
  points: number;
  referenceSQL: string;
  hint: string | null;
  orderMatters: boolean;
  checklist?: unknown;
  position?: number;
};

export function QuestionFields({
  question,
  idPrefix,
  showPosition = true,
}: {
  question?: QuestionDefaults;
  idPrefix: string;
  showPosition?: boolean;
}) {
  return (
    <div className="grid two">
      <div className="field">
        <label htmlFor={`${idPrefix}-title`}>Title</label>
        <input id={`${idPrefix}-title`} name="title" defaultValue={question?.title} required />
      </div>
      <div className="field">
        <label htmlFor={`${idPrefix}-category`}>Category</label>
        <select
          id={`${idPrefix}-category`}
          name="category"
          defaultValue={question?.category ?? QUESTION_CATEGORIES[0]}
        >
          {QUESTION_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor={`${idPrefix}-difficulty`}>Difficulty</label>
        <select
          id={`${idPrefix}-difficulty`}
          name="difficulty"
          defaultValue={question?.difficulty ?? "Intermediate"}
        >
          {QUESTION_DIFFICULTIES.map((difficulty) => (
            <option key={difficulty} value={difficulty}>
              {difficulty}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor={`${idPrefix}-points`}>Points</label>
        <input
          id={`${idPrefix}-points`}
          name="points"
          type="number"
          min={1}
          max={100}
          defaultValue={question?.points ?? 10}
        />
      </div>
      <div className="field" style={{ gridColumn: "1 / -1" }}>
        <label htmlFor={`${idPrefix}-prompt`}>Prompt</label>
        <textarea
          id={`${idPrefix}-prompt`}
          name="prompt"
          rows={3}
          defaultValue={question?.prompt}
          required
        />
      </div>
      <div className="field" style={{ gridColumn: "1 / -1" }}>
        <label htmlFor={`${idPrefix}-referenceSQL`}>Reference SQL</label>
        <textarea
          id={`${idPrefix}-referenceSQL`}
          name="referenceSQL"
          rows={4}
          className="mono"
          defaultValue={question?.referenceSQL}
          required
        />
      </div>
      <div className="field" style={{ gridColumn: "1 / -1" }}>
        <label htmlFor={`${idPrefix}-checklist`}>Checklist (one per line: Label | regex)</label>
        <textarea
          id={`${idPrefix}-checklist`}
          name="checklist"
          rows={3}
          className="mono"
          placeholder={"Uses a JOIN | \\bJOIN\\b\nAvoids SELECT * | !SELECT\\s+\\*"}
          defaultValue={formatChecklistText(toChecklist(question?.checklist))}
        />
        <p className="muted" style={{ fontSize: 11, margin: "4px 0 0" }}>
          Each item is checked against the student&apos;s SQL (case-insensitive). Prefix the regex with ! to require
          that it does NOT appear. All items must pass in addition to matching the result.
        </p>
      </div>
      <div className="field">
        <label htmlFor={`${idPrefix}-hint`}>Hint</label>
        <input id={`${idPrefix}-hint`} name="hint" defaultValue={question?.hint ?? ""} />
      </div>
      {showPosition ? (
        <div className="field">
          <label htmlFor={`${idPrefix}-position`}>Position</label>
          <input
            id={`${idPrefix}-position`}
            name="position"
            type="number"
            min={0}
            defaultValue={question?.position ?? ""}
            placeholder="Append to end"
          />
        </div>
      ) : null}
      <div className="field checkbox-field">
        <label htmlFor={`${idPrefix}-orderMatters`}>
          <input
            id={`${idPrefix}-orderMatters`}
            name="orderMatters"
            type="checkbox"
            defaultChecked={question?.orderMatters ?? false}
          />
          Row order matters when grading
        </label>
      </div>
    </div>
  );
}
