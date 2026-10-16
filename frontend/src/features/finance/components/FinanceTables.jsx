import { useState } from "react";
import DataTable from "../../../components/admin/DataTable.jsx";
import { billColumns } from "./financeColumns.jsx";

export function LedgerBillTable({ bills, open, mode }) {
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [search, setSearch] = useState(""); const [sorting, setSorting] = useState([]);
  const filtered = bills.filter((bill) => [bill.bill_number, bill.student_name, bill.teacher_name, bill.student_code, bill.teacher_code].some((value) => String(value || "").toLowerCase().includes(search.trim().toLowerCase())));
  return <DataTable columns={billColumns(open, mode)} data={filtered.slice(pagination.pageIndex * pagination.pageSize, (pagination.pageIndex + 1) * pagination.pageSize)} totalRows={filtered.length} pagination={pagination} onPaginationChange={setPagination} sorting={sorting} onSortingChange={setSorting} search={search} onSearchChange={(value) => { setSearch(value); setPagination((current) => ({ ...current, pageIndex: 0 })); }} emptyMessage="No bills created yet." searchPlaceholder="Search bill, student / teacher ID or name…" />;
}
