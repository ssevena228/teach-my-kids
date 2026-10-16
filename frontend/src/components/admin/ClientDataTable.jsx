import { useMemo, useState } from "react";
import DataTable from "./DataTable.jsx";
import Select from "../ui/Select.jsx";

// Local collections use the same table controls as server-paginated registers.
export default function ClientDataTable({ columns, data, searchFields, searchPlaceholder, loading, emptyMessage, compact = false }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [sorting, setSorting] = useState([{ id: "sortOrder", desc: false }]);
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: compact ? 3 : 10 });
  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    const filtered = data.filter((item) => (status === "all" || Boolean(item.isActive) === (status === "active"))
      && (!term || searchFields.some((field) => String(item[field] ?? "").toLowerCase().includes(term))));
    const sort = sorting[0];
    if (!sort) return filtered;
    return filtered.sort((a, b) => {
      const left = a[sort.id]; const right = b[sort.id];
      const comparison = typeof left === "number" && typeof right === "number" ? left - right
        : String(left ?? "").localeCompare(String(right ?? ""), undefined, { numeric: true, sensitivity: "base" });
      return sort.desc ? -comparison : comparison;
    });
  }, [data, searchFields, search, status, sorting]);
  const pageIndex = Math.min(pagination.pageIndex, Math.max(0, Math.ceil(rows.length / pagination.pageSize) - 1));
  const resetPage = () => setPagination((current) => ({ ...current, pageIndex: 0 }));
  return <DataTable columns={columns} data={rows.slice(pageIndex * pagination.pageSize, (pageIndex + 1) * pagination.pageSize)} totalRows={rows.length}
    showPageSize={!compact}
    pageSizeOptions={compact ? [3] : undefined}
    pagination={{ ...pagination, pageIndex }} onPaginationChange={setPagination} sorting={sorting} onSortingChange={setSorting}
    search={search} onSearchChange={(value) => { setSearch(value); resetPage(); }} searchPlaceholder={searchPlaceholder}
    loading={loading} emptyMessage={search || status !== "all" ? "No records match your search or filter." : emptyMessage}
    filters={!compact && <label className="block min-w-0 sm:w-40"><span className="mb-1.5 block text-xs font-semibold text-slate-500">Visibility</span><Select value={status} onChange={(event) => { setStatus(event.target.value); resetPage(); }} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500"><option value="all">All records</option><option value="active">Active</option><option value="hidden">Hidden</option></Select></label>} />;
}
