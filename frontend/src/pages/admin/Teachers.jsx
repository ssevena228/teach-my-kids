import { useEffect, useState } from "react";
import Select from "../../components/ui/Select.jsx";
import AdminActionButton from "../../components/admin/AdminActionButton.jsx";
import AdminDrawer from "../../components/admin/AdminDrawer.jsx";
import AdminTeacherForm from "../../features/tutors/components/admin/AdminTeacherForm.jsx";
import ConfirmationDialog from "../../components/admin/ConfirmationDialog.jsx";
import DataTable from "../../components/admin/DataTable.jsx";
import TeacherProfileDrawer from "../../features/tutors/components/admin/TeacherProfileDrawer.jsx";
import { availabilityStatuses, verificationStatuses } from "../../features/tutors/constants.js";
import { getApiError } from "../../services/api.js";
import { deleteTutor as deleteTutorRequest, downloadTutorResume, listTutors, updateTutorStatus, viewTutorResume } from "../../features/tutors/api.js";

const Teachers = () => {
  const [data, setData] = useState({ items: [], pagination: { total: 0 } });
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 25 });
  const [sorting, setSorting] = useState([{ id: "createdAt", desc: true }]);
  const [search, setSearch] = useState("");
  const [verificationFilter, setVerificationFilter] = useState("");
  const [availabilityFilter, setAvailabilityFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedTutorId, setSelectedTutorId] = useState(null);
  const [editingTutor, setEditingTutor] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [updatingStatusId, setUpdatingStatusId] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true); setError("");
      try {
        const activeSort = sorting[0] || { id: "createdAt", desc: true };
        const { data: result } = await listTutors({
          params: { page: pagination.pageIndex + 1, limit: pagination.pageSize, search: search.trim(), verificationStatus: verificationFilter || undefined, availabilityStatus: availabilityFilter || undefined, sortBy: activeSort.id, sortOrder: activeSort.desc ? "desc" : "asc" },
          signal: controller.signal,
        });
        setData(result);
      } catch (requestError) {
        if (requestError.code !== "ERR_CANCELED") setError(getApiError(requestError, "Unable to load tutor registrations."));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, search ? 300 : 0);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [availabilityFilter, pagination, refreshKey, search, sorting, verificationFilter]);

  const downloadResume = async (teacher) => {
    try {
      const response = await downloadTutorResume(teacher._id);
      const url = URL.createObjectURL(response.data); const anchor = document.createElement("a");
      anchor.href = url; anchor.download = teacher.resume.originalName; document.body.appendChild(anchor); anchor.click(); anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (requestError) { setError(getApiError(requestError, "Unable to download resume.")); }
  };

  const viewResume = async (teacher) => {
    const previewWindow = window.open("", "_blank");
    if (!previewWindow) {
      setError("Resume preview was blocked. Please allow pop-ups or use Download resume.");
      return;
    }
    previewWindow.opener = null;
    previewWindow.document.title = "Loading resume…";
    previewWindow.document.body.innerHTML = '<p style="font: 16px sans-serif; padding: 24px; color: #475569">Loading resume…</p>';
    try {
      const response = await viewTutorResume(teacher._id);
      const url = URL.createObjectURL(response.data);
      previewWindow.location.replace(url);
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (requestError) {
      previewWindow.close();
      setError(getApiError(requestError, "Unable to view resume."));
    }
  };

  const updateTutorStatusInline = async (tutorId, verificationStatus, availabilityStatus) => {
    if (!tutorId || !verificationStatus || !availabilityStatus) return;
    setUpdatingStatusId(tutorId);
    setError("");

    try {
      const { data } = await updateTutorStatus(tutorId, {
        verificationStatus,
        availabilityStatus,
        note: "Updated from tutor list",
      });

      setData((current) => {
        const nextItems = current.items.map((item) => {
          if (item._id !== tutorId) return item;
          return { ...item, verificationStatus, availabilityStatus };
        });

        const activeFilters = [verificationFilter, availabilityFilter].filter(Boolean);
        if (activeFilters.length) {
          return {
            ...current,
            items: nextItems.filter((item) => {
              const matchesVerification = !verificationFilter || item.verificationStatus === verificationFilter;
              const matchesAvailability = !availabilityFilter || item.availabilityStatus === availabilityFilter;
              return matchesVerification && matchesAvailability;
            }),
          };
        }

        return { ...current, items: nextItems };
      });

      setNotice(data.message);
    } catch (requestError) {
      setError(getApiError(requestError, "Unable to update tutor status."));
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const columns = [
    {
      accessorKey: "fullName", header: "Tutor",
      cell: ({ row, getValue }) => <div className="min-w-48"><strong className="text-slate-900">{getValue()}</strong><div className="mt-1"><a href={`tel:${row.original.mobileNumber}`} className="font-medium text-indigo-600 hover:underline">{row.original.mobileNumber}</a></div><div className="break-all text-slate-500">{row.original.email}</div></div>,
    },
    {
      accessorKey: "teachingExperience", header: "Qualification",
      cell: ({ row, getValue }) => <div className="min-w-36"><span>{row.original.highestQualification}</span><div className="mt-1 text-slate-500">{getValue()} years experience</div></div>,
    },
    {
      id: "subjects", header: "Can teach", enableSorting: false,
      cell: ({ row }) => <div className="min-w-52"><span>{row.original.subjects.join(", ")}</span><div className="mt-1 text-slate-500">{row.original.classesHandled.join(", ")}</div></div>,
    },
    {
      id: "locations", header: "Locations & modes", enableSorting: false,
      cell: ({ row }) => <div className="min-w-52"><span>{row.original.preferredLocations.join(", ")}</span><div className="text-slate-500">{row.original.teachingModes.join(", ")}</div></div>,
    },
    {
      id: "profileStatus", header: "Status", enableSorting: false,
      cell: ({ row }) => (
        <div className="min-w-56 space-y-2">
          <Select
            value={row.original.verificationStatus || "pending_review"}
            onChange={(event) => updateTutorStatusInline(row.original._id, event.target.value, row.original.availabilityStatus || "available")}
            disabled={updatingStatusId === row.original._id}
            className={`w-full rounded-lg border px-2.5 py-2 text-xs font-semibold outline-none transition focus:border-indigo-500 disabled:cursor-not-allowed disabled:opacity-60 ${row.original.verificationStatus === "verified" ? "border-emerald-600 bg-emerald-50 text-emerald-800" : "border-slate-600 bg-white text-slate-700"}`}
          >
            {verificationStatuses.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </Select>
          <Select
            value={row.original.availabilityStatus || "available"}
            onChange={(event) => updateTutorStatusInline(row.original._id, row.original.verificationStatus || "pending_review", event.target.value)}
            disabled={updatingStatusId === row.original._id}
            className={`w-full rounded-lg border px-2.5 py-2 text-xs font-semibold outline-none transition focus:border-indigo-500 disabled:cursor-not-allowed disabled:opacity-60 ${row.original.availabilityStatus === "available" ? "border-emerald-600 bg-emerald-50 text-emerald-800" : "border-slate-600 bg-white text-slate-700"}`}
          >
            {availabilityStatuses.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </Select>
        </div>
      ),
    },
    {
      id: "students", header: "Students", enableSorting: false,
      cell: ({ row }) => <span className="inline-flex whitespace-nowrap rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{row.original.assignedStudentCount || 0} active</span>,
    },
    {
      accessorKey: "createdAt", header: "Resume / Received",
      cell: ({ row, getValue }) => <div className="min-w-44">{row.original.resume?.originalName ? <><div className="flex flex-wrap gap-2"><AdminActionButton action="view" label="View resume" onClick={() => viewResume(row.original)} /><button type="button" onClick={() => downloadResume(row.original)} className="rounded-md border border-indigo-200 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-50">Download</button></div><div className="mt-2 max-w-48 truncate text-xs text-slate-500" title={row.original.resume.originalName}>{row.original.resume.originalName}</div></> : <span className="text-xs text-slate-400">Resume pending</span>}<div className="mt-1 text-xs text-slate-500">{new Date(getValue()).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" })}</div></div>,
    },
    {
      id: "actions", header: "Action", enableSorting: false,
      cell: ({ row }) => <div className="flex min-w-0 flex-wrap gap-2"><AdminActionButton action="view" label="View tutor profile" onClick={() => setSelectedTutorId(row.original._id)} /><AdminActionButton action="edit" label="Edit tutor" onClick={() => { setEditingTutor(row.original); setDrawerOpen(true); }} /><AdminActionButton action="delete" label="Delete tutor" onClick={() => setDeleteTarget(row.original)} /></div>,
    },
  ];

  const updateSearch = (value) => { setSearch(value); setPagination((current) => ({ ...current, pageIndex: 0 })); };
  const updateVerificationFilter = (value) => { setVerificationFilter(value); setPagination((current) => ({ ...current, pageIndex: 0 })); };
  const updateAvailabilityFilter = (value) => { setAvailabilityFilter(value); setPagination((current) => ({ ...current, pageIndex: 0 })); };

  const saved = (message) => { setDrawerOpen(false); setEditingTutor(null); setNotice(message); setPagination((current) => ({ ...current, pageIndex: 0 })); setRefreshKey((value) => value + 1); };
  const closeForm = () => { setDrawerOpen(false); setEditingTutor(null); };
  const deleteTutor = async () => {
    setDeleting(true); setError("");
    try { const { data: result } = await deleteTutorRequest(deleteTarget._id); setNotice(result.message); setDeleteTarget(null); setPagination((current) => ({ ...current, pageIndex: 0 })); setRefreshKey((value) => value + 1); }
    catch (requestError) { setError(getApiError(requestError, "Unable to delete tutor profile.")); setDeleteTarget(null); }
    finally { setDeleting(false); }
  };

  return <>
  <section className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200 sm:p-5 lg:p-6">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><h1 className="text-2xl font-bold text-slate-900">Tutor registrations</h1><p className="mt-2 text-slate-600">{data.pagination.total || 0} tutor profiles found.</p></div>
      <button type="button" onClick={() => { setNotice(""); setEditingTutor(null); setDrawerOpen(true); }} className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 sm:w-auto">+ Add teacher</button>
    </div>
    {notice && <div role="status" className="mt-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>}
    <DataTable columns={columns} data={data.items} totalRows={data.pagination.total || 0} pagination={pagination} onPaginationChange={setPagination} sorting={sorting} onSortingChange={setSorting} search={search} onSearchChange={updateSearch} filters={<><label className="block min-w-44"><span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Verification</span><Select value={verificationFilter} onChange={(event) => updateVerificationFilter(event.target.value)} className="w-full rounded-lg border border-slate-600 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500"><option value="">All verification</option>{verificationStatuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select></label><label className="block min-w-48"><span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Availability</span><Select value={availabilityFilter} onChange={(event) => updateAvailabilityFilter(event.target.value)} className="w-full rounded-lg border border-slate-600 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500"><option value="">All availability</option>{availabilityStatuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select></label>{(verificationFilter || availabilityFilter) && <button type="button" onClick={() => { updateVerificationFilter(""); updateAvailabilityFilter(""); }} className="rounded-lg border border-slate-600 bg-white px-3 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100">Clear filters</button>}</>} searchPlaceholder="Search by name, phone, email, qualification, subject or area..." loading={loading} error={error} emptyMessage="No tutor registrations match these filters." />
  </section>
  <AdminDrawer open={drawerOpen} onClose={closeForm} title={editingTutor ? "Edit tutor profile" : "Add tutor profile"} description={editingTutor ? "Update profile, expertise, preferences and admin information." : "Create and classify a tutor profile without leaving the admin workspace."}><AdminTeacherForm key={editingTutor?._id || "new-tutor"} tutor={editingTutor} onSuccess={saved} onCancel={closeForm} /></AdminDrawer>
  <TeacherProfileDrawer key={selectedTutorId || "closed-tutor-profile"} tutorId={selectedTutorId} onClose={() => setSelectedTutorId(null)} onUpdated={() => setRefreshKey((value) => value + 1)} onViewResume={viewResume} onDownloadResume={downloadResume} />
  <ConfirmationDialog open={Boolean(deleteTarget)} title="Delete tutor profile?" message={`Are you sure you want to delete ${deleteTarget?.fullName || "this tutor"}? Tutors with active student assignments cannot be deleted.`} busy={deleting} onCancel={() => setDeleteTarget(null)} onConfirm={deleteTutor} />
  </>;
};

export default Teachers;
