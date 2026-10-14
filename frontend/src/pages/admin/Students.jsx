import { useCallback, useEffect, useMemo, useState } from "react";
import Select from "../../components/ui/Select.jsx";
import AdminActionButton from "../../components/admin/AdminActionButton.jsx";
import AdminDrawer from "../../components/admin/AdminDrawer.jsx";
import AdminStudentForm from "../../features/students/components/admin/AdminStudentForm.jsx";
import ConfirmationDialog from "../../components/admin/ConfirmationDialog.jsx";
import DataTable from "../../components/admin/DataTable.jsx";
import StudentProfileDrawer from "../../features/students/components/admin/StudentProfileDrawer.jsx";
import { studentStatuses } from "../../features/students/constants.js";
import { statusLabel } from "../../utils/options.js";
import { getApiError } from "../../services/api.js";
import { deleteStudent as deleteStudentRequest, listStudents, updateStudentStatus } from "../../features/students/api.js";
import { useNavigate } from "react-router-dom";

const formatStudentAddress = (student) => {
  const street = student?.addressLine?.trim();
  const locality = student?.locality?.trim();
  const city = student?.city?.trim();
  const state = student?.state?.trim();
  const pincode = student?.pincode?.trim();

  const detailParts = [street, locality, city, state].filter(Boolean);

  if (!detailParts.length && !pincode) return "Address not provided";
  if (detailParts.length && pincode) return `${detailParts.join(", ")}, ${pincode}`;
  if (detailParts.length) return detailParts.join(", ");
  return `PIN: ${pincode}`;
};

const formatBatchTime = (time) => time ? `Batch: ${time}` : "Batch: Not specified";

const Students = () => {
  const navigate = useNavigate();
  const [data, setData] = useState({ items: [], pagination: { total: 0 } });
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 25 });
  const [sorting, setSorting] = useState([{ id: "createdAt", desc: true }]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedStudentId, setSelectedStudentId] = useState(null);
  const [focusAssignment, setFocusAssignment] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [updatingStatusId, setUpdatingStatusId] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true); setError("");
      try {
        const activeSort = sorting[0] || { id: "createdAt", desc: true };
        const { data: result } = await listStudents({
          params: { page: pagination.pageIndex + 1, limit: pagination.pageSize, search: search.trim(), status: statusFilter || undefined, sortBy: activeSort.id, sortOrder: activeSort.desc ? "desc" : "asc" },
          signal: controller.signal,
        });
        setData(result);
      } catch (requestError) {
        if (requestError.code !== "ERR_CANCELED") setError(getApiError(requestError, "Unable to load student enquiries."));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, search ? 300 : 0);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [pagination, refreshKey, search, sorting, statusFilter]);

  const updateStudentStatusInline = useCallback(async (studentId, nextStatus, hasActiveAssignment) => {
    if (!studentId || !nextStatus) return;
    if (nextStatus === "teacher_assigned" && !hasActiveAssignment) {
      setFocusAssignment(true);
      setSelectedStudentId(studentId);
      return;
    }
    if (nextStatus === "tutor_assignment") {
      navigate(`/admin/assignments?studentId=${studentId}`);
      return;
    }
    setUpdatingStatusId(studentId);
    setError("");

    try {
      const { data } = await updateStudentStatus(studentId, {
        status: nextStatus,
        note: "Updated from student list",
      });

      setData((current) => {
        const nextItems = current.items.map((item) => item._id === studentId ? { ...item, status: nextStatus } : item);
        if (statusFilter && statusFilter !== nextStatus) {
          return { ...current, items: nextItems.filter((item) => item.status === statusFilter) };
        }
        return { ...current, items: nextItems };
      });

      setNotice(data.message);
    } catch (requestError) {
      setError(getApiError(requestError, "Unable to update student status."));
    } finally {
      setUpdatingStatusId(null);
    }
  }, [navigate, statusFilter]);

  const columns = useMemo(() => [
    {
      accessorKey: "fullName", header: "Student",
      cell: ({ row, getValue }) => <div className="min-w-48"><strong className="text-slate-900">{getValue()}</strong><div className="mt-1 text-xs font-medium uppercase tracking-wide text-slate-400">Guardian</div><div className="text-sm font-semibold text-slate-600">{row.original.guardianName || "Not provided"}</div><div className="mt-1 text-xs font-medium uppercase tracking-wide text-slate-400">School</div><div className="text-sm font-semibold text-slate-600">{row.original.schoolName || "Not provided"}</div></div>,
    },
    {
      id: "contact", header: "Contact", enableSorting: false,
      cell: ({ row }) => <div className="min-w-44"><a href={`tel:${row.original.contactNumber}`} className="font-medium text-indigo-600 hover:underline">{row.original.contactNumber}</a><div className="mt-1 break-all text-slate-600">{row.original.email}</div></div>,
    },
    {
      accessorKey: "classGrade", header: "Study",
      cell: ({ row, getValue }) => <div className="min-w-40"><span>{row.original.educationBoard} · {getValue()}</span><div className="mt-1 text-slate-500">{row.original.subjectSelection === "all" ? "All subjects" : row.original.subjects.join(", ")}</div></div>,
    },
    {
      id: "preference", header: "Preference", enableSorting: false,
      cell: ({ row }) => <div className="min-w-48"><span>{row.original.tuitionMode}</span><div className="mt-1 text-slate-500">Address: {formatStudentAddress(row.original)}</div><div className="text-slate-500">{formatBatchTime(row.original.preferredBatchTime)}</div></div>,
    },
    {
      accessorKey: "status", header: "Status",
      cell: ({ row, getValue }) => (
        <label className="block min-w-44">
          <Select
            value={getValue()}
            onChange={(event) => updateStudentStatusInline(row.original._id, event.target.value, Boolean(row.original.activeAssignment))}
            disabled={updatingStatusId === row.original._id}
            className="w-full rounded-lg border border-slate-600 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 outline-none transition focus:border-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {studentStatuses.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
            <option value="tutor_assignment">Tutor Assignment</option>
          </Select>
        </label>
      ),
    },
    {
      id: "assignedTutor", header: "Assigned Tutor", enableSorting: false,
      cell: ({ row }) => row.original.activeAssignment?.tutorId ? <div className="min-w-36"><div className="font-medium text-slate-900">{row.original.activeAssignment.tutorId.fullName}</div><div className="mt-1 text-xs text-slate-500">{statusLabel(studentStatuses, row.original.status)}</div></div> : <span className="whitespace-nowrap text-xs text-slate-400">Not assigned</span>,
    },
    {
      accessorKey: "createdAt", header: "Received",
      cell: ({ getValue }) => <span className="whitespace-nowrap text-slate-500">{new Date(getValue()).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" })}</span>,
    },
    {
      id: "actions", header: "Action", enableSorting: false,
      cell: ({ row }) => <div className="flex min-w-0 flex-wrap gap-2"><AdminActionButton action="view" label="View student profile" onClick={() => { setFocusAssignment(false); setSelectedStudentId(row.original._id); }} /><AdminActionButton action="edit" label="Edit student" onClick={() => { setEditingStudent(row.original); setDrawerOpen(true); }} /><AdminActionButton action="delete" label="Delete student" onClick={() => setDeleteTarget(row.original)} /></div>,
    },
  ], [updateStudentStatusInline, updatingStatusId]);

  const updateSearch = (value) => { setSearch(value); setPagination((current) => ({ ...current, pageIndex: 0 })); };
  const updateStatusFilter = (value) => { setStatusFilter(value); setPagination((current) => ({ ...current, pageIndex: 0 })); };

  const saved = (message) => { setDrawerOpen(false); setEditingStudent(null); setNotice(message); setPagination((current) => ({ ...current, pageIndex: 0 })); setRefreshKey((value) => value + 1); };
  const closeForm = () => { setDrawerOpen(false); setEditingStudent(null); };
  const deleteStudent = async () => {
    setDeleting(true); setError("");
    try { const { data: result } = await deleteStudentRequest(deleteTarget._id); setNotice(result.message); setDeleteTarget(null); setPagination((current) => ({ ...current, pageIndex: 0 })); setRefreshKey((value) => value + 1); }
    catch (requestError) { setError(getApiError(requestError, "Unable to delete student profile.")); setDeleteTarget(null); }
    finally { setDeleting(false); }
  };

  return <>
  <section className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200 sm:p-5 lg:p-6">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><h1 className="text-2xl font-bold text-slate-900">Student enquiries</h1><p className="mt-2 text-slate-600">{data.pagination.total || 0} tuition requests found.</p></div>
      <button type="button" onClick={() => { setNotice(""); setEditingStudent(null); setDrawerOpen(true); }} className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 sm:w-auto">+ Add student</button>
    </div>
    {notice && <div role="status" className="mt-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>}
    <DataTable columns={columns} data={data.items} totalRows={data.pagination.total || 0} pagination={pagination} onPaginationChange={setPagination} sorting={sorting} onSortingChange={setSorting} search={search} onSearchChange={updateSearch} filters={<><label className="block min-w-48"><span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Enquiry status</span><Select value={statusFilter} onChange={(event) => updateStatusFilter(event.target.value)} className="w-full rounded-lg border border-slate-600 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500"><option value="">All statuses</option>{studentStatuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select></label>{statusFilter && <button type="button" onClick={() => updateStatusFilter("")} className="rounded-lg border border-slate-600 bg-white px-3 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100">Clear filter</button>}</>} searchPlaceholder="Search by name, phone, email, school, class or area..." loading={loading} error={error} emptyMessage="No student enquiries match these filters." />
  </section>
  <AdminDrawer open={drawerOpen} onClose={closeForm} title={editingStudent ? "Edit student profile" : " enquiry"} description={editingStudent ? "Update student, academic, address and admin information." : "Create a phone, WhatsApp, walk-in or referral enquiry from the admin panel."}><AdminStudentForm key={editingStudent?._id || "new-student"} student={editingStudent} onSuccess={saved} onCancel={closeForm} /></AdminDrawer>
  <StudentProfileDrawer key={selectedStudentId || "closed-student-profile"} studentId={selectedStudentId} focusAssignment={focusAssignment} onClose={() => { setSelectedStudentId(null); setFocusAssignment(false); }} onUpdated={() => setRefreshKey((value) => value + 1)} />
  <ConfirmationDialog open={Boolean(deleteTarget)} title="Delete student profile?" message={`Are you sure you want to delete ${deleteTarget?.fullName || "this student"}? The record will be archived and any active assignment will be cancelled.`} busy={deleting} onCancel={() => setDeleteTarget(null)} onConfirm={deleteStudent} />
  </>;
};

export default Students;
