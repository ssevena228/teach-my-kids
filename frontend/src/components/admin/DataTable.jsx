import {
  flexRender,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import Select from "../ui/Select.jsx";

const features = tableFeatures({ rowPaginationFeature, rowSortingFeature });

const resolveUpdate = (updater, current) => typeof updater === "function" ? updater(current) : updater;

const DataTable = ({
  columns,
  data,
  totalRows,
  pagination,
  onPaginationChange,
  sorting,
  onSortingChange,
  search,
  onSearchChange,
  filters = null,
  pageSizeOptions = [10, 25, 50, 100],
  showPageSize = true,
  searchPlaceholder = "Search records...",
  loading = false,
  error = "",
  emptyMessage = "No records found.",
}) => {
  const table = useTable({
    features,
    data,
    columns,
    rowCount: totalRows,
    state: { pagination, sorting },
    manualPagination: true,
    manualSorting: true,
    enableMultiSort: false,
    onPaginationChange: (updater) => onPaginationChange(resolveUpdate(updater, pagination)),
    onSortingChange: (updater) => {
      onSortingChange(resolveUpdate(updater, sorting));
      onPaginationChange({ ...pagination, pageIndex: 0 });
    },
    getRowId: (row) => row._id,
  });

  const pageCount = table.getPageCount();
  const firstRecord = totalRows === 0 ? 0 : pagination.pageIndex * pagination.pageSize + 1;
  const lastRecord = Math.min((pagination.pageIndex + 1) * pagination.pageSize, totalRows);

  return <div className="admin-data-table mt-6">
    <div className="admin-table-toolbar mb-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
      <label className="block min-w-0 flex-1">
        <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Search records</span>
        <span className="relative block">
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400" aria-hidden="true">⌕</span>
          <input type="search" value={search} onChange={(event) => onSearchChange(event.target.value)} placeholder={searchPlaceholder} className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-10 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" />
          {search && <button type="button" onClick={() => onSearchChange("")} className="absolute inset-y-0 right-2 px-2 text-lg text-slate-400 hover:text-slate-700" aria-label="Clear search">×</button>}
        </span>
      </label>
      {filters && <div className="flex w-full min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end lg:w-auto">{filters}</div>}
      {showPageSize && <label className="flex items-center gap-2 text-sm text-slate-600 lg:pb-0.5"><span className="font-medium">Rows</span>
        <Select value={pagination.pageSize} onChange={(event) => onPaginationChange({ pageIndex: 0, pageSize: Number(event.target.value) })} className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 outline-none focus:border-indigo-500">
          {pageSizeOptions.map((size) => <option key={size} value={size}>{size}</option>)}
        </Select>
      </label>}
      </div>
    </div>

    {error && <div role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

    <div role="region" aria-label="Scrollable records table" tabIndex={0} className="admin-table-scroll overflow-auto rounded-xl border border-slate-200 focus-visible:outline-2 focus-visible:outline-indigo-500">
      <table className="min-w-full text-left text-sm">
        <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-xs tracking-wide text-slate-500 shadow-[0_1px_0_0_rgb(226,232,240)]">
          {table.getHeaderGroups().map((headerGroup) => <tr key={headerGroup.id}>{headerGroup.headers.map((header) => {
            const sortable = header.column.getCanSort();
            const direction = header.column.getIsSorted();
            return <th key={header.id} scope="col" className={`whitespace-nowrap px-4 py-3 font-semibold ${header.column.id === "actions" ? "admin-table-action-cell" : ""}`}>
              {header.isPlaceholder ? null : <button type="button" disabled={!sortable} onClick={header.column.getToggleSortingHandler()} className={`inline-flex items-center gap-1.5 text-left ${sortable ? "cursor-pointer hover:text-indigo-700" : "cursor-default"}`}>
                {flexRender(header.column.columnDef.header, header.getContext())}
                {sortable && <span className={direction ? "text-indigo-600" : "text-slate-300"} aria-hidden="true">{direction === "asc" ? "↑" : direction === "desc" ? "↓" : "↕"}</span>}
              </button>}
            </th>;
          })}</tr>)}
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {loading ? Array.from({ length: Math.min(pagination.pageSize, 5) }, (_, rowIndex) => <tr key={rowIndex}>{columns.map((column, columnIndex) => <td key={column.id || column.accessorKey || columnIndex} className={`px-4 py-5 ${column.id === "actions" ? "admin-table-action-cell" : ""}`}><span className="block h-3.5 animate-pulse rounded bg-slate-100" /></td>)}</tr>) : table.getRowModel().rows.map((row) => <tr key={row.id} className="align-top transition hover:bg-slate-50/70">{row.getAllCells().map((cell) => <td key={cell.id} className={`px-4 py-4 leading-6 ${cell.column.id === "actions" ? "admin-table-action-cell" : ""}`}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>)}</tr>)}
        </tbody>
      </table>
      {!loading && !error && data.length === 0 && <div className="px-4 py-12 text-center text-sm text-slate-500">{emptyMessage}</div>}
    </div>

    <div className="mt-4 flex flex-col gap-3 text-sm text-slate-600 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <span>Showing {firstRecord}–{lastRecord} of {totalRows}</span>
      <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-start">
        <button type="button" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage() || loading} className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-center font-medium hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 sm:flex-none">Previous</button>
        <span className="whitespace-nowrap px-1 sm:px-2">Page {totalRows ? pagination.pageIndex + 1 : 0} of {pageCount}</span>
        <button type="button" onClick={() => table.nextPage()} disabled={!table.getCanNextPage() || loading} className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-center font-medium hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 sm:flex-none">Next</button>
      </div>
    </div>
  </div>;
};

export default DataTable;
