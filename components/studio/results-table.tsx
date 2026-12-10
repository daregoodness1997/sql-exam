import type { QueryExecution } from "@/lib/sql/types";

export function ResultsTable({ execution }: { execution: QueryExecution | null }) {
  if (!execution) {
    return (
      <div className="studio-empty">
        Run a query to inspect its result set here.
      </div>
    );
  }

  if (!execution.ok) {
    return (
      <div className="studio-error">
        <strong>SQLite error</strong>
        <pre>{execution.error}</pre>
      </div>
    );
  }

  if (execution.results.length === 0) {
    return (
      <div className="studio-empty">
        Query executed successfully but returned no SELECT output.
      </div>
    );
  }

  const last = execution.results[execution.results.length - 1];

  return (
    <div className="studio-results">
      <div className="studio-results-meta">
        <span>
          {last.values.length} row{last.values.length === 1 ? "" : "s"} ·{" "}
          {last.columns.length} col{last.columns.length === 1 ? "" : "s"}
        </span>
        <span className="muted">{execution.elapsed.toFixed(1)} ms</span>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th className="studio-row-num">#</th>
              {last.columns.map((column, index) => (
                <th key={`${column}-${index}`}>{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {last.values.map((row, rowIndex) => (
              <tr key={rowIndex}>
                <td className="studio-row-num">{rowIndex + 1}</td>
                {row.map((cell, cellIndex) => (
                  <td key={cellIndex} className="mono">
                    {cell === null ? <span className="muted">NULL</span> : String(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
