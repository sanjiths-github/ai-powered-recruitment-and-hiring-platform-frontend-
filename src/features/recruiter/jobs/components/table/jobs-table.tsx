'use client';
import Link from 'next/link';
import { JobRecruiter } from '../../../profile/job-ownership';
import { useMemo } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  type ColumnDef,
  type RowSelectionState,
} from '@tanstack/react-table';
import { BriefcaseBusiness, MapPin, UsersRound } from 'lucide-react';
import { JobSkillChips } from '../skills/job-skills';
import { JobActions } from '../dialogs/job-actions';
import type { Job } from '../../types/jobs.types';
import { jobDate, label, statusLabels } from '../../utils/job-utils';
export function JobStatus({ status }: { status: string }) {
  return (
    <span
      className={`badge badge-${status === 'PUBLISHED' ? 'success' : ['PAUSED', 'EXPIRED', 'PENDING_REVIEW'].includes(status) ? 'warning' : ['REJECTED'].includes(status) ? 'danger' : 'neutral'}`}
    >
      {statusLabels[status] ?? label(status)}
    </span>
  );
}
export function JobTitle({ job }: { job: Job }) {
  return (
    <div className="jobs-title-cell">
      <Link href={`/recruiter/jobs/${job.id}`}>{job.title}</Link>
      <JobRecruiter job={job} />
      <p>
        <span>
          <BriefcaseBusiness size={14} />
          {label(job.employmentType)}
        </span>
        <span>
          <MapPin size={14} />
          {label(job.workMode)}
        </span>
      </p>
    </div>
  );
}
export function JobsTable({
  jobs,
  selection,
  onSelection,
  canWrite,
}: {
  jobs: Job[];
  selection: RowSelectionState;
  onSelection: (
    updater: RowSelectionState | ((old: RowSelectionState) => RowSelectionState),
  ) => void;
  canWrite: boolean;
}) {
  'use no memo'; // TanStack Table v8 owns mutable row APIs; keep this component outside compiler memoization.
  const columns = useMemo<ColumnDef<Job>[]>(
    () => [
      {
        id: 'select',
        header: ({ table }) => (
          <input
            type="checkbox"
            aria-label="Select all jobs on this page"
            checked={table.getIsAllPageRowsSelected()}
            disabled={!canWrite}
            onChange={table.getToggleAllPageRowsSelectedHandler()}
          />
        ),
        cell: ({ row }) => (
          <input
            aria-label={`Select ${row.original.title}`}
            type="checkbox"
            checked={row.getIsSelected()}
            disabled={!canWrite}
            onChange={row.getToggleSelectedHandler()}
          />
        ),
      },
      { id: 'title', header: 'Job Title', cell: ({ row }) => <JobTitle job={row.original} /> },
      {
        id: 'skills',
        header: 'Skills / Tags',
        cell: ({ row }) => <JobSkillChips skills={row.original.skills} />,
      },
      {
        id: 'applicants',
        header: 'Applicants',
        cell: ({ row }) => (
          <Link href={`/recruiter/applicants?jobId=${row.original.id}`} className="jobs-applicants">
            <UsersRound size={16} />
            {row.original._count.applications}
          </Link>
        ),
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => <JobStatus status={row.original.effectiveStatus} />,
      },
      {
        id: 'posted',
        header: 'Posted',
        cell: ({ row }) => <span className="jobs-posted">{jobDate(row.original.publishedAt)}</span>,
      },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => <JobActions job={row.original} canWrite={canWrite} />,
      },
    ],
    [canWrite],
  );
  // TanStack v8 is intentionally isolated from compiler memoization above.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: jobs,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getRowId: (row) => row.id,
    state: { rowSelection: selection },
    onRowSelectionChange: onSelection,
    enableRowSelection: canWrite,
    manualPagination: true,
  });
  return (
    <div className="jobs-management-table">
      <table>
        <thead>
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => (
                <th key={header.id} scope="col">
                  {flexRender(header.column.columnDef.header, header.getContext())}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id} className={row.getIsSelected() ? 'selected' : ''}>
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
