'use client';

import { useState } from 'react';

export interface RoleRowData {
  readonly key: string;
  /** The period (or the words that stand for it) and whether the job is current. */
  readonly when: string | null;
  readonly current: boolean;
  readonly role: string;
  readonly organization: string;
  readonly description: string | null;
  readonly achievements: readonly string[];
}

/** The jobs of the CV (prototype `roleRows`): a button per job opens and closes its text; every job starts open. */
export function RoleRows({
  rows,
  currentLabel,
}: {
  readonly rows: readonly RoleRowData[];
  readonly currentLabel: string;
}) {
  const [closed, setClosed] = useState<ReadonlySet<string>>(new Set());
  const toggle = (key: string) =>
    setClosed((previous) => {
      const next = new Set(previous);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  return (
    <div className="roles" data-testid="cv-roles">
      {rows.map((row, index) => {
        const open = !closed.has(row.key);
        const id = `rb${index}${rows.length}`;
        return (
          <div
            key={row.key}
            className={`role-row rv in${open ? ' open' : ''}`}
            data-testid="cv-role"
          >
            <button
              type="button"
              aria-expanded={open}
              aria-controls={id}
              onClick={() => toggle(row.key)}
            >
              <span className="when">
                {row.when}
                {row.current ? <b>{currentLabel}</b> : null}
              </span>
              <h3>
                {row.role}
                <span>{row.organization}</span>
              </h3>
              <i className="pm" aria-hidden="true" />
            </button>
            <div className="role-body" id={id}>
              <div>
                <div className="in">
                  {row.description ? <p>{row.description}</p> : null}
                  {row.achievements.length > 0 ? (
                    <ul>
                      {row.achievements.map((achievement) => (
                        <li key={achievement}>{achievement}</li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
