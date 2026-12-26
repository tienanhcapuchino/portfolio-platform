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

/** The jobs of the CV (prototype `roleRows`): every job with its text open. */
export function RoleRows({
  rows,
  currentLabel,
}: {
  readonly rows: readonly RoleRowData[];
  readonly currentLabel: string;
}) {
  return (
    <div className="roles" data-testid="cv-roles">
      {rows.map((row) => (
        <div key={row.key} className="role-row open rv in" data-testid="cv-role">
          <div className="role-head">
            <span className="when">
              {row.when}
              {row.current ? (
                <>
                  {' '}
                  <b>{currentLabel}</b>
                </>
              ) : null}
            </span>
            <h3>
              {row.role}
              <span>{row.organization}</span>
            </h3>
          </div>
          <div className="role-body">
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
      ))}
    </div>
  );
}
