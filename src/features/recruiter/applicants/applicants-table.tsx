'use client';
import { useMemo } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  type ColumnDef,
  type RowSelectionState,
  type OnChangeFn,
} from '@tanstack/react-table';
import { type Applicant, applicantHref, dateTime } from './applicants-api';
import { CandidateCell, ApplicantJob } from './applicants-dashboard';
import { ApplicantActions, ApplicationStatus, ScoreRing } from './applicant-actions';
export function ApplicantsTable({
  items,
  selection,
  onSelection,
  query,
}: {
  items: Applicant[];
  selection: RowSelectionState;
  onSelection: OnChangeFn<RowSelectionState>;
  query: string;
}) {
  'use no memo';
  const columns = useMemo<ColumnDef<Applicant>[]>(
    () => [
      {
        id: 'selection',
        header: ({ table }) => (
          <input
            aria-label="Select all applications on this page"
            type="checkbox"
            checked={table.getIsAllPageRowsSelected()}
            onChange={table.getToggleAllPageRowsSelectedHandler()}
          />
        ),
        cell: ({ row }) => (
          <input
            type="checkbox"
            aria-label={`Select ${row.original.candidate.name}`}
            checked={row.getIsSelected()}
            onChange={row.getToggleSelectedHandler()}
          />
        ),
      },
      {
        id: 'candidate',
        header: 'Candidate',
        cell: ({ row }) => <CandidateCell applicant={row.original} query={query} />,
      },
      {
        id: 'job',
        header: 'Job Applied',
        cell: ({ row }) => <ApplicantJob applicant={row.original} />,
      },
      {
        id: 'score',
        header: 'Match',
        cell: ({ row }) => (
          <ScoreRing
            applicant={row.original}
            href={applicantHref(row.original.id, query, 'match')}
          />
        ),
      },
      {
        id: 'date',
        header: 'Applied On',
        cell: ({ row }) => (
          <time className="app-applied-date" dateTime={row.original.createdAt}>
            <span>
              {new Date(row.original.createdAt).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </span>
            <span>
              {new Date(row.original.createdAt).toLocaleTimeString(undefined, {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          </time>
        ),
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => <ApplicationStatus applicant={row.original} />,
      },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => <ApplicantActions applicant={row.original} query={query} />,
      },
    ],
    [query],
  );
  // TanStack Table v8 exposes mutable row methods which React Compiler cannot memoize safely.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: items,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getRowId: (r) => r.id,
    state: { rowSelection: selection },
    onRowSelectionChange: onSelection,
    manualPagination: true,
  });
  return (
    <>
      <div className="app-desktop-list">
        <div
          className="app-table-scroll"
          role="region"
          aria-label="Applications table, scroll horizontally for more columns"
          tabIndex={0}
        >
          <table className="app-table">
            <colgroup>
              {['selection', 'candidate', 'job', 'score', 'date', 'status', 'actions'].map((id) => (
                <col key={id} data-column={id} />
              ))}
            </colgroup>
            <thead>
              {table.getHeaderGroups().map((g) => (
                <tr key={g.id}>
                  {g.headers.map((h) => (
                    <th key={h.id} scope="col" data-column={h.column.id}>
                      {flexRender(h.column.columnDef.header, h.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.map((row) => (
                <tr key={row.id} data-selected={row.getIsSelected()}>
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} data-column={cell.column.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <ApplicantsMobileList
        items={items}
        selection={selection}
        onSelection={onSelection}
        query={query}
      />
    </>
  );
}

export function ApplicantsMobileList({
  items,
  selection,
  onSelection,
  query,
}: {
  items: Applicant[];
  selection: RowSelectionState;
  onSelection: OnChangeFn<RowSelectionState>;
  query: string;
}) {
  return (
    <div className="app-mobile-list">
      <label className="app-mobile-select-all">
        <input
          type="checkbox"
          checked={items.length > 0 && items.every((a) => selection[a.id])}
          onChange={(e) => {
            const checked = e.currentTarget.checked;
            onSelection((previous) => {
              const next = { ...previous };
              for (const a of items) {
                if (checked) next[a.id] = true;
                else delete next[a.id];
              }
              return next;
            });
          }}
        />
        Select all on this page
      </label>
      {items.map((a) => (
        <article
          className="app-mobile-row"
          key={a.id}
          aria-label={`Application from ${a.candidate.name}`}
        >
          <div className="app-mobile-row-heading">
            <CandidateCell applicant={a} query={query} />
            <input
              type="checkbox"
              aria-label={`Select ${a.candidate.name}`}
              checked={!!selection[a.id]}
              onChange={(e) => {
                const checked = e.currentTarget.checked;
                onSelection((previous) => ({ ...previous, [a.id]: checked }));
              }}
            />
          </div>
          <dl className="app-mobile-facts">
            <div>
              <dt>Job applied</dt>
              <dd>
                <ApplicantJob applicant={a} />
              </dd>
            </div>
            <div>
              <dt>Applied on</dt>
              <dd>
                <time dateTime={a.createdAt}>{dateTime(a.createdAt)}</time>
              </dd>
            </div>
          </dl>
          <div className="app-mobile-stage">
            <div>
              <span>Status</span>
              <ApplicationStatus applicant={a} />
            </div>
            <div>
              <span>Relevance</span>
              <ScoreRing applicant={a} href={applicantHref(a.id, query, 'match')} />
            </div>
          </div>
          <footer className="app-mobile-row-footer">
            <span>Applicant actions</span>
            <ApplicantActions applicant={a} query={query} />
          </footer>
        </article>
      ))}
    </div>
  );
}
