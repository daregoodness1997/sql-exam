"use client";

import { useMemo, useState } from "react";
import type { Database } from "sql.js";

type ColumnInfo = {
  name: string;
  type: string;
  primaryKey: boolean;
};

type TableInfo = {
  name: string;
  rowCount: number;
  columns: ColumnInfo[];
  sample: { columns: string[]; values: unknown[][] } | null;
};

function readSchema(db: Database): TableInfo[] {
  const tables = db.exec(
    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name;",
  );
  if (tables.length === 0) return [];

  return tables[0].values.map((row) => {
    const name = String(row[0]);
    const quoted = `"${name.replaceAll('"', '""')}"`;
    const columnsResult = db.exec(`PRAGMA table_info(${quoted});`);
    const countResult = db.exec(`SELECT COUNT(*) FROM ${quoted};`);
    let sample: TableInfo["sample"] = null;

    try {
      const sampleResult = db.exec(`SELECT * FROM ${quoted} LIMIT 4;`);
      if (sampleResult.length > 0) {
        sample = {
          columns: sampleResult[0].columns,
          values: sampleResult[0].values,
        };
      }
    } catch {
      sample = null;
    }

    const columns = columnsResult.length
      ? columnsResult[0].values.map((column) => ({
          name: String(column[1]),
          type: String(column[2] || "ANY"),
          primaryKey: Number(column[5]) === 1,
        }))
      : [];

    return {
      name,
      rowCount: countResult.length ? Number(countResult[0].values[0][0]) : 0,
      columns,
      sample,
    };
  });
}

export function SchemaExplorer({ db, ready }: { db: Database | null; ready: boolean }) {
  const [openTables, setOpenTables] = useState<Record<string, boolean>>({
    students: true,
  });

  const tables = useMemo(() => {
    if (!db) return [];
    try {
      return readSchema(db);
    } catch {
      return [];
    }
  }, [db]);

  if (!ready) {
    return <p className="muted studio-hint">Initialising in-browser SQLite…</p>;
  }

  return (
    <div className="studio-schema">
      {tables.map((table) => {
        const open = !!openTables[table.name];
        return (
          <div className="studio-schema-card" key={table.name}>
            <button
              type="button"
              className="studio-schema-toggle"
              onClick={() =>
                setOpenTables((prev) => ({ ...prev, [table.name]: !prev[table.name] }))
              }
            >
              <span className="mono">{table.name}</span>
              <span className="chip">{table.rowCount} rows</span>
            </button>

            {open ? (
              <div className="studio-schema-body">
                {table.columns.map((column) => (
                  <div className="studio-schema-column" key={column.name}>
                    <span className="mono">
                      {column.primaryKey ? <span className="studio-pk">PK</span> : null}
                      {column.name}
                    </span>
                    <span className="muted mono">{column.type}</span>
                  </div>
                ))}

                {table.sample && table.sample.values.length > 0 ? (
                  <div className="table-wrap studio-schema-sample">
                    <table>
                      <thead>
                        <tr>
                          {table.sample.columns.map((column) => (
                            <th key={column}>{column}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {table.sample.values.map((row, rowIndex) => (
                          <tr key={rowIndex}>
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
                ) : null}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
