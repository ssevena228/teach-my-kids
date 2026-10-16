import TeacherAvailability from "../../features/portal/components/TeacherAvailability.jsx";
import { availabilityStatuses } from "../../features/tutors/constants.js";
import AssignmentFeeBreakdown from "../../features/students/components/AssignmentFeeBreakdown.jsx";
import { useEffect, useMemo, useState } from "react";
import DataTable from "../../components/admin/DataTable.jsx";
import AdminActionButton from "../../components/admin/AdminActionButton.jsx";
import AdminDrawer from "../../components/admin/AdminDrawer.jsx";
import ContactActionMenu from "../../components/admin/ContactActionMenu.jsx";
import Detail from "../../components/admin/profile/ProfileDetail.jsx";
import { getPortalDashboard } from "../../features/portal/api.js";
import { getApiError } from "../../services/api.js";

const label = (value) => String(value || "").replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
const showDate = (value) => value ? new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "—";
const address = (student) => [student?.addressLine, student?.locality, student?.city, student?.state, student?.pincode].filter(Boolean).join(", ") || "Not provided";

const PortalAssignments = () => {
  const [data, setData] = useState(null); const [error, setError] = useState(""); const [search, setSearch] = useState(""); const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 }); const [sorting, setSorting] = useState([]);
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    const refresh = () => getPortalDashboard({ signal: controller.signal })
      .then(({ data: result }) => { if (!controller.signal.aborted) { setData(result); setError(""); } })
      .catch((requestError) => { if (!controller.signal.aborted) setError(getApiError(requestError, "Unable to load assignments.")); });
    refresh();
    window.addEventListener("focus", refresh);
    return () => { controller.abort(); window.removeEventListener("focus", refresh); };
  }, []);
  const teacher = data?.role === "teacher";
  const columns = useMemo(() => [
    teacher && { id: "studentId", header: "Student ID", enableSorting: false, cell: ({ row }) => <span className="whitespace-nowrap font-mono text-xs font-bold text-indigo-700">{row.original.studentEnquiryId?.portalId || "Not generated"}</span> },
    !teacher && { id: "teacherId", header: "Teacher ID", enableSorting: false, cell: ({ row }) => <span className="whitespace-nowrap font-mono text-xs font-bold text-indigo-700">{row.original.tutorId?.portalId || "Not generated"}</span> },
    { id: "person", header: teacher ? "Student" : "Teacher", enableSorting: false, cell: ({ row }) => { const person = teacher ? row.original.studentEnquiryId : row.original.tutorId; return <div className="min-w-44"><strong className="block text-slate-900">{person?.fullName || "Unavailable"}</strong><span className="mt-1 block text-xs text-slate-500">{teacher ? `${person?.educationBoard || ""} ${person?.classGrade || ""}` : label(person?.verificationStatus)}</span></div>; } },
    { id: "subjects", header: "Subjects", enableSorting: false, cell: ({ row }) => <span className="block min-w-40 text-slate-600">{row.original.subjects?.join(", ") || "All subjects"}</span> },
    { id: "contact", header: "Contact", enableSorting: false, cell: ({ row }) => { const person = teacher ? row.original.studentEnquiryId : row.original.tutorId; return <div className="min-w-36 text-slate-600"><ContactActionMenu phone={teacher ? person?.contactNumber : person?.mobileNumber} name={person?.fullName} />{!teacher && <span className="mt-1 block text-xs">{person?.email}</span>}</div>; } },
    { accessorKey: "status", header: "Status", enableSorting: false, cell: ({ getValue }) => <span className="whitespace-nowrap rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">{label(getValue())}</span> },
    !teacher && { id: "availability", header: "Availability", enableSorting: false, cell: ({ row }) => {
      const status = row.original.tutorId?.availabilityStatus;
      const title = availabilityStatuses.find(([value]) => value === status)?.[1] || "Not provided";
      return <span className={`inline-block max-w-48 rounded-lg px-3 py-2 text-xs font-semibold ${status === "available" ? "bg-emerald-50 text-emerald-800" : status === "partially_available" ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-700"}`}>{title}</span>;
    } },
    { accessorKey: "demoScheduledAt", header: "Demo", enableSorting: false, cell: ({ getValue }) => <span className="whitespace-nowrap text-slate-600">{showDate(getValue())}</span> },
    { accessorKey: "tuitionStartedAt", header: "Tuition start", enableSorting: false, cell: ({ getValue }) => <span className="whitespace-nowrap text-slate-600">{showDate(getValue())}</span> },
    { id: "actions", header: "Action", enableSorting: false, cell: ({ row }) => { const person = teacher ? row.original.studentEnquiryId : row.original.tutorId; return <AdminActionButton action="view" label={`View ${person?.fullName || (teacher ? "student" : "teacher")} profile`} onClick={() => setSelectedAssignment(row.original)} />; } },
  ].filter(Boolean), [teacher]);
  const filtered = useMemo(() => { const term = search.trim().toLowerCase(); if (!term) return data?.assignments || []; return (data?.assignments || []).filter((item) => { const person = teacher ? item.studentEnquiryId : item.tutorId; return [person?.portalId, person?.fullName, person?.contactNumber, person?.mobileNumber, person?.email, item.status, label(person?.availabilityStatus), ...(item.subjects || [])].some((value) => String(value || "").toLowerCase().includes(term)); }); }, [data?.assignments, search, teacher]);
  const pageRows = filtered.slice(pagination.pageIndex * pagination.pageSize, (pagination.pageIndex + 1) * pagination.pageSize);
  const currentSelection = data?.assignments?.find((item) => item._id === selectedAssignment?._id) || selectedAssignment;
  const student = currentSelection?.studentEnquiryId;
  const tutor = currentSelection?.tutorId;
  return <>
    {teacher && <div className="mb-5"><TeacherAvailability value={data.profile?.availabilityStatus} onUpdated={(availabilityStatus) => setData((current) => ({ ...current, profile: { ...current.profile, availabilityStatus } }))} /></div>}
    <section className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200 sm:rounded-2xl sm:p-6"><div><h1 className="text-xl font-bold text-slate-900 sm:text-2xl">{teacher ? "Assigned Students" : "Assigned Teacher"}</h1><p className="mt-2 text-xs text-slate-600 sm:text-sm">{teacher ? `${(data?.assignments || []).filter((item) => item.active).length} active student assignments.` : "Your current and previous teacher assignments."}</p></div><DataTable columns={columns} data={pageRows} totalRows={filtered.length} pagination={pagination} onPaginationChange={setPagination} sorting={sorting} onSortingChange={setSorting} search={search} onSearchChange={(value) => { setSearch(value); setPagination((current) => ({ ...current, pageIndex: 0 })); }} loading={!data && !error} error={error} searchPlaceholder={teacher ? "Search student ID, name, contact, subject or status..." : "Search teacher ID, name, contact, subject or status..."} emptyMessage={teacher ? "No students assigned yet." : "No teacher assigned yet."} /></section>
    <AdminDrawer open={Boolean(selectedAssignment)} onClose={() => setSelectedAssignment(null)} title={teacher ? "Student profile" : "Teacher profile"} description={teacher ? "Read-only details for your assigned student." : "Read-only details for your assigned teacher."}>
      {teacher && student && <div className="space-y-5">
        <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-xl font-bold text-slate-950">{student.fullName}</h3><p className="mt-1 font-mono text-xs font-semibold text-indigo-700">{student.portalId || "Student ID not generated"}</p></div><span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">{label(selectedAssignment.status)}</span></div>
          <dl className="mt-5 grid gap-4 sm:grid-cols-2"><Detail label="Guardian" value={student.guardianName} /><Detail label="Contact" value={student.contactNumber} /><Detail label="Email" value={student.email} /><Detail label="School" value={student.schoolName} /><Detail label="Study" value={[student.educationBoard, student.classGrade].filter(Boolean).join(" · ")} /><Detail label="Subjects" value={selectedAssignment.subjects?.join(", ") || "All subjects"} /><Detail label="Tuition mode" value={selectedAssignment.tuitionMode || student.tuitionMode} /><Detail label="Preferred batch" value={student.preferredBatchTime} /><div className="sm:col-span-2"><Detail label="Address" value={address(student)} /></div></dl>
        </section>
        <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5"><h3 className="font-semibold text-slate-900">Assignment details</h3><dl className="mt-4 grid gap-4 sm:grid-cols-2"><Detail label="Status" value={label(selectedAssignment.status)} /><Detail label="Demo" value={showDate(selectedAssignment.demoScheduledAt)} /><Detail label="Tuition start" value={showDate(selectedAssignment.tuitionStartedAt)} /><Detail label="Active" value={selectedAssignment.active ? "Yes" : "No"} /></dl></section>
      </div>}
      {!teacher && tutor && <div className="space-y-5">
        <AssignmentFeeBreakdown finance={selectedAssignment} />
        <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-xl font-bold text-slate-950">{tutor.fullName}</h3><p className="mt-1 font-mono text-xs font-semibold text-indigo-700">{tutor.portalId || "Teacher ID not generated"}</p></div><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">{label(tutor.availabilityStatus)}</span></div>
          <dl className="mt-5 grid gap-4 sm:grid-cols-2"><Detail label="Contact" value={tutor.mobileNumber} /><Detail label="Email" value={tutor.email} /><Detail label="Qualification" value={tutor.highestQualification} /><Detail label="Experience" value={tutor.teachingExperience == null ? "Not provided" : `${tutor.teachingExperience} years`} /><Detail label="Gender" value={tutor.gender} /><Detail label="Verification" value={label(tutor.verificationStatus)} /><Detail label="Subjects" value={selectedAssignment.subjects?.join(", ") || "All assigned subjects"} /><Detail label="Tuition mode" value={selectedAssignment.tuitionMode} />{tutor.specificTopics && <div className="sm:col-span-2"><Detail label="Specialized topics" value={tutor.specificTopics} /></div>}</dl>
        </section>
        <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5"><h3 className="font-semibold text-slate-900">Assignment details</h3><dl className="mt-4 grid gap-4 sm:grid-cols-2"><Detail label="Status" value={label(selectedAssignment.status)} /><Detail label="Demo" value={showDate(selectedAssignment.demoScheduledAt)} /><Detail label="Tuition start" value={showDate(selectedAssignment.tuitionStartedAt)} /><Detail label="Active" value={selectedAssignment.active ? "Yes" : "No"} /></dl></section>
      </div>}
    </AdminDrawer>
  </>;
};
export default PortalAssignments;
