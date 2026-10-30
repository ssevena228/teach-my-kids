import { notifyStudentAssignment } from "../services/student-notification.service.js";
import { permanentlyDeleteProfile } from "../services/profile-deletion.service.js";
import { ensureTeacherSuspensionAllowed } from "../models/teacher-assignment-guard.model.js";
import { calculateAssignmentFinance } from "../services/assignment-finance.service.js";
import { ensurePortalAccount } from "../models/portal-account.model.js";
import { emailDeliveryMessage } from "../services/email.service.js";
import { notifyTeacherStatusChange } from "../services/teacher-approval.service.js";
import fs from "node:fs/promises";
import path from "node:path";
import { isDatabaseReady, withTransaction } from "../config/db.js";
import { isValidId } from "../utils/database.js";
import { ACTIVE_ASSIGNMENT_STATUSES, countActiveAssignmentsForTutor, createAssignmentRecord, findAssignmentById, listAssignmentsForStudent, listAssignmentsForTutor, updateAssignmentRecord } from "../models/assignment.model.js";
import { LEAD_SOURCES, STUDENT_STATUSES, TUTOR_AVAILABILITY_STATUSES, TUTOR_VERIFICATION_STATUSES, addStudentHistory, addTeacherHistory, findStudentById, findTeacherById, listAssignableTeacherRecords, updateStudentProfileRecord, updateTeacherProfileRecord } from "../models/registration.model.js";
import { deleteStoredFile, storeUploadedFile } from "../services/google-drive.service.js";
import { createPortalNotification } from "../services/notification.service.js";
import { invalidateCache } from "../services/cache.service.js";
import { PUBLIC_CACHE_KEYS } from "../services/public-cache.js";

const clean = (value) => String(value ?? "").trim();
const list = (value) => (Array.isArray(value) ? value : value ? [value] : []).map(clean).filter(Boolean);
const phonePattern = /^[6-9]\d{9}$/; const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/; const pincodePattern = /^\d{6}$/;
const educationBoards = ["CBSE", "ICSE", "State Board", "Other"];
const subjectSelections = ["all", "specific"]; const tuitionModes = ["Home Tuition"];
const assignmentEntryStatuses = ["tutor_assigned", "demo_scheduled", "tuition_started"];
const feeCycles = ["hourly", "monthly"]; const commissionCycles = ["one_time", "monthly"];
const genders = ["Male", "Female", "Other"]; const tutorTeachingModes = ["Offline / At Student's Home"];

const validResumeSignature = async (file) => {
  if (!file) return false;
  if (file.buffer) { const header = file.buffer.subarray(0, 5); const extension = path.extname(file.originalname).toLowerCase(); return extension === ".pdf" && header.toString() === "%PDF-"; }
  const handle = await fs.open(file.path, "r");
  try { const header = Buffer.alloc(5); await handle.read(header, 0, header.length, 0); const extension = path.extname(file.originalname).toLowerCase(); return extension === ".pdf" && header.toString() === "%PDF-"; }
  finally { await handle.close(); }
};
const removeFile = async (filePath) => { if (filePath) await fs.unlink(filePath).catch(() => {}); };
const ensureDatabase = (res) => { if (isDatabaseReady()) return true; res.status(503).json({ success: false, message: "Management service is temporarily unavailable." }); return false; };
const appendNote = (existing, note) => note ? [existing, note].filter(Boolean).join("\n").slice(-2000) : existing || "";

export const getStudentProfile = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  try { const [student, assignments] = await Promise.all([findStudentById(req.params.id), listAssignmentsForStudent(req.params.id)]); if (!student) return res.status(404).json({ success: false, message: "Student enquiry not found." }); return res.json({ success: true, student, assignments }); }
  catch (error) { return next(error); }
};
export const getTutorProfile = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  try { const [tutor, assignments] = await Promise.all([findTeacherById(req.params.id, { includePrivateResume: false }), listAssignmentsForTutor(req.params.id)]); if (!tutor) return res.status(404).json({ success: false, message: "Tutor profile not found." }); return res.json({ success: true, tutor, assignments }); }
  catch (error) { return next(error); }
};

export const updateStudentStatus = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  const status = clean(req.body.status); const note = clean(req.body.note); const nextFollowUpAt = req.body.nextFollowUpAt || null;
  const demoScheduledAt = req.body.demoScheduledAt || null; const tuitionStartedAt = req.body.tuitionStartedAt || null;
  const agreedFee = req.body.agreedFee === "" || req.body.agreedFee == null ? null : Number(req.body.agreedFee);
  const tutorFee = req.body.tutorFee === "" || req.body.tutorFee == null ? null : Number(req.body.tutorFee);
  const feeCycle = clean(req.body.feeCycle) || "monthly"; const tutorCommission = req.body.tutorCommission === "" || req.body.tutorCommission == null ? null : Number(req.body.tutorCommission);
  const commissionCycle = clean(req.body.commissionCycle) || "one_time"; const commissionNotes = clean(req.body.commissionNotes);
  if (!STUDENT_STATUSES.includes(status)) return res.status(400).json({ success: false, message: "Please select a valid enquiry status." });
  if (nextFollowUpAt && Number.isNaN(new Date(nextFollowUpAt).getTime())) return res.status(400).json({ success: false, message: "Please enter a valid follow-up date." });
  if (status === "demo_scheduled" && (!demoScheduledAt || Number.isNaN(new Date(demoScheduledAt).getTime()) || new Date(demoScheduledAt) <= new Date())) return res.status(400).json({ success: false, message: "Please select a valid future demo date and time." });
  if (status === "tuition_started" && (!tuitionStartedAt || Number.isNaN(new Date(tuitionStartedAt).getTime()))) return res.status(400).json({ success: false, message: "Please enter the tuition start date." });
  if (status === "tuition_started" && (!Number.isFinite(agreedFee) || agreedFee <= 0 || !Number.isFinite(tutorFee) || tutorFee <= 0)) return res.status(400).json({ success: false, message: "Please enter valid parent and tutor fees." });
  if (status === "tuition_started" && !feeCycles.includes(feeCycle)) return res.status(400).json({ success: false, message: "Please select a valid fee cycle." });
  if (tutorCommission !== null && (!Number.isFinite(tutorCommission) || tutorCommission < 0 || !commissionCycles.includes(commissionCycle))) return res.status(400).json({ success: false, message: "Please enter valid tutor commission details." });
  let changedAssignmentId;
  let previousAssignmentStatus;
  try {
    await withTransaction(async (connection) => {
      const [students] = await connection.execute("SELECT * FROM student_registrations WHERE id=? AND deleted_at IS NULL FOR UPDATE", [req.params.id]);
      const student = students[0]; if (!student) { const error = new Error("Student enquiry not found."); error.status = 404; throw error; }
      const [assignments] = await connection.execute("SELECT * FROM assignments WHERE student_enquiry_id=? AND active=1 LIMIT 1 FOR UPDATE", [student.id]);
      const assignment = assignments[0];
      if (assignment) {
        changedAssignmentId = assignment.id;
        previousAssignmentStatus = assignment.status;
      }
      if (student.status !== status && ["not_interested", "closed"].includes(status) && note.length < 3) { const error = new Error("A reason is required when closing or marking an enquiry not interested."); error.status = 400; throw error; }
      const statusMap = { teacher_assigned: "tutor_assigned", demo_scheduled: "demo_scheduled", demo_completed: "demo_completed", tuition_started: "tuition_started" };
      if (statusMap[status] && !assignment) { const error = new Error("Assign a tutor before selecting this status."); error.status = 409; throw error; }
      if (assignment && statusMap[status] && assignment.status !== statusMap[status]) await updateAssignmentRecord(assignment.id, { status: statusMap[status] }, { from: assignment.status, to: statusMap[status], note, changedBy: req.user.username }, connection);
      if (assignment && status === "demo_scheduled") await updateAssignmentRecord(assignment.id, { demoScheduledAt }, null, connection);
      if (assignment && status === "tuition_started") {
        const finance = calculateAssignmentFinance({ agreedFee, tutorFee, tutorCommission,
          gstRate: req.body.gstRate ?? (assignment.agreed_fee == null ? 18 : assignment.gst_rate),
          gstMode: req.body.gstMode ?? assignment.gst_mode,
        });
        await updateAssignmentRecord(assignment.id, { tuitionStartedAt, ...finance, feeCycle, commissionCycle, commissionNotes: commissionNotes || null }, null, connection);
      }
      if (assignment && ["not_interested", "closed"].includes(status)) { const nextAssignmentStatus = status === "closed" && assignment.status === "tuition_started" ? "completed" : "cancelled"; await updateAssignmentRecord(assignment.id, { status: nextAssignmentStatus, active: false }, { from: assignment.status, to: nextAssignmentStatus, note, changedBy: req.user.username }, connection); }
      await connection.execute("UPDATE student_registrations SET status=?,next_follow_up_at=?,internal_notes=? WHERE id=?", [status,nextFollowUpAt,appendNote(student.internal_notes,note),student.id]);
      if (student.status !== status) await addStudentHistory(connection, student.id, { from: student.status, to: status, note, changedBy: req.user.username });
    });
    const emailDelivery = status === "tuition_started" && changedAssignmentId
      ? await notifyStudentAssignment(await findAssignmentById(changedAssignmentId), previousAssignmentStatus)
      : null;
    return res.json({ success: true, message: `Student status updated.${emailDelivery ? ` ${emailDeliveryMessage(emailDelivery)}` : ""}`, student: await findStudentById(req.params.id), emailDelivery });
  } catch (error) { return next(error); }
};

export const updateTutorStatus = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  const verificationStatus = clean(req.body.verificationStatus); const availabilityStatus = clean(req.body.availabilityStatus); const note = clean(req.body.note);
  if (!TUTOR_VERIFICATION_STATUSES.includes(verificationStatus)) return res.status(400).json({ success: false, message: "Please select a valid verification status." });
  if (!TUTOR_AVAILABILITY_STATUSES.includes(availabilityStatus)) return res.status(400).json({ success: false, message: "Please select a valid availability status." });
  if ((["rejected", "suspended"].includes(verificationStatus) || availabilityStatus === "inactive") && note.length < 3) return res.status(400).json({ success: false, message: "A reason is required for this status." });
  let previousStatus;
  try {
    await withTransaction(async (connection) => {
      const [rows] = await connection.execute("SELECT * FROM teacher_registrations WHERE id=? AND deleted_at IS NULL FOR UPDATE", [req.params.id]); const tutor = rows[0];
      if (!tutor) { const error = new Error("Tutor profile not found."); error.status = 404; throw error; }
      await ensureTeacherSuspensionAllowed(connection, tutor.id, verificationStatus);
      previousStatus = tutor.verification_status;
      if (tutor.verification_status !== verificationStatus) await addTeacherHistory(connection, tutor.id, { from: `verification:${tutor.verification_status}`, to: `verification:${verificationStatus}`, note, changedBy: req.user.username });
      if (tutor.availability_status !== availabilityStatus) await addTeacherHistory(connection, tutor.id, { from: `availability:${tutor.availability_status}`, to: `availability:${availabilityStatus}`, note, changedBy: req.user.username });
      await connection.execute("UPDATE teacher_registrations SET verification_status=?,availability_status=?,internal_notes=? WHERE id=?", [verificationStatus,availabilityStatus,appendNote(tutor.internal_notes,note),tutor.id]);
      if (verificationStatus === "verified") await ensurePortalAccount({ role: "teacher", profileId: tutor.id, approvedBy: req.user.username }, connection);
    });
    await invalidateCache(PUBLIC_CACHE_KEYS.featuredProfiles);
    const tutor = await findTeacherById(req.params.id);
    const emailDelivery = await notifyTeacherStatusChange(tutor, previousStatus, req.user.username);
    return res.json({ success: true, message: `Tutor status updated.${emailDelivery ? ` ${emailDeliveryMessage(emailDelivery)}` : ""}`, tutor, emailDelivery });
  } catch (error) { return next(error); }
};

export const listAssignableTutors = async (req, res, next) => { void req; if (!ensureDatabase(res)) return; try { return res.json({ success: true, tutors: await listAssignableTeacherRecords() }); } catch (error) { return next(error); } };

export const updateStudentProfile = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  const data = { fullName:clean(req.body.fullName),guardianName:clean(req.body.guardianName),contactNumber:clean(req.body.contactNumber),email:clean(req.body.email).toLowerCase(),schoolName:clean(req.body.schoolName),educationBoard:clean(req.body.educationBoard),classGrade:clean(req.body.classGrade),subjectSelection:clean(req.body.subjectSelection),subjects:list(req.body.subjects),tuitionMode:clean(req.body.tuitionMode),preferredBatchTime:clean(req.body.preferredBatchTime),addressLine:clean(req.body.addressLine),locality:clean(req.body.locality),city:clean(req.body.city),state:clean(req.body.state),pincode:clean(req.body.pincode),status:clean(req.body.status),leadSource:clean(req.body.leadSource),nextFollowUpAt:req.body.nextFollowUpAt || null,internalNotes:clean(req.body.internalNotes) };
  const invalid = data.fullName.length < 2 ? "Please enter a valid student name." : !data.guardianName || !data.schoolName || !data.educationBoard || !data.classGrade || !data.preferredBatchTime || !data.addressLine || !data.locality || !data.city || !data.state ? "Please complete all required fields." : !phonePattern.test(data.contactNumber) ? "Please enter a valid 10-digit mobile number." : !emailPattern.test(data.email) ? "Please enter a valid email address." : !pincodePattern.test(data.pincode) ? "Please enter a valid 6-digit pincode." : !educationBoards.includes(data.educationBoard) || !subjectSelections.includes(data.subjectSelection) || !tuitionModes.includes(data.tuitionMode) || !STUDENT_STATUSES.includes(data.status) || !LEAD_SOURCES.includes(data.leadSource) ? "Please select valid profile options." : data.subjectSelection === "specific" && !data.subjects.length ? "Please add at least one subject." : data.nextFollowUpAt && Number.isNaN(new Date(data.nextFollowUpAt).getTime()) ? "Please enter a valid follow-up date." : null;
  if (invalid) return res.status(400).json({ success: false, message: invalid }); if (data.subjectSelection === "all") data.subjects = [];
  try { const current = await findStudentById(req.params.id); if (!current) return res.status(404).json({ success:false,message:"Student enquiry not found." }); if (data.status !== current.status) return res.status(400).json({ success:false,message:"Change enquiry status from View Profile so workflow history remains accurate." }); const student = await updateStudentProfileRecord(req.params.id,data); return res.json({ success:true,message:"Student profile updated successfully.",student }); }
  catch (error) { return next(error); }
};

export const updateTutorProfile = async (req, res, next) => {
  let storedResume; const discardUpload = () => removeFile(req.file?.path); if (!ensureDatabase(res)) { await discardUpload(); return; }
  const data = { fullName:clean(req.body.fullName),mobileNumber:clean(req.body.mobileNumber),email:clean(req.body.email).toLowerCase(),gender:clean(req.body.gender),highestQualification:clean(req.body.highestQualification),teachingExperience:Number(req.body.teachingExperience),subjects:list(req.body.subjects),specificTopics:clean(req.body.specificTopics),classesHandled:list(req.body.classesHandled),currentAddress:clean(req.body.currentAddress),addressLocality:clean(req.body.addressLocality),addressCity:clean(req.body.addressCity),addressState:clean(req.body.addressState),addressPincode:clean(req.body.addressPincode),preferredLocations:list(req.body.preferredLocations),teachingModes:list(req.body.teachingModes),expectedFee:req.body.expectedFee === "" || req.body.expectedFee == null ? undefined : Number(req.body.expectedFee),expectedFeeCycle:clean(req.body.expectedFeeCycle)||"monthly",feeNegotiable:String(req.body.feeNegotiable)==="true",mobileVerified:String(req.body.mobileVerified)==="true",verificationStatus:clean(req.body.verificationStatus),availabilityStatus:clean(req.body.availabilityStatus),leadSource:clean(req.body.leadSource),internalNotes:clean(req.body.internalNotes) };
  const invalid = data.fullName.length < 2 ? "Please enter a valid tutor name." : !phonePattern.test(data.mobileNumber) ? "Please enter a valid 10-digit mobile number." : !emailPattern.test(data.email) ? "Please enter a valid email address." : !genders.includes(data.gender) || !data.highestQualification || !data.currentAddress || !data.addressLocality || !data.addressCity || !data.addressState ? "Please complete all required fields." : !Number.isFinite(data.teachingExperience) || data.teachingExperience < 0 || data.teachingExperience > 70 ? "Teaching experience must be a valid number." : !pincodePattern.test(data.addressPincode) ? "Please enter a valid 6-digit pincode." : !data.subjects.length || !data.classesHandled.length || !data.preferredLocations.length || !data.teachingModes.length ? "Please complete subjects, classes, locations and teaching modes." : data.teachingModes.some((mode)=>!tutorTeachingModes.includes(mode)) ? "Please select valid teaching modes." : data.expectedFee !== undefined && (!Number.isFinite(data.expectedFee) || data.expectedFee < 0) ? "Expected fee must be a valid amount." : !feeCycles.includes(data.expectedFeeCycle) ? "Please select a valid expected fee cycle." : !TUTOR_VERIFICATION_STATUSES.includes(data.verificationStatus) || !TUTOR_AVAILABILITY_STATUSES.includes(data.availabilityStatus) || !LEAD_SOURCES.includes(data.leadSource) ? "Please select valid profile statuses." : null;
  if (invalid) { await discardUpload(); return res.status(400).json({ success:false,message:invalid }); }
  if (req.file && !(await validResumeSignature(req.file).catch(()=>false))) { await discardUpload(); return res.status(400).json({ success:false,message:"The uploaded file is not a valid PDF resume." }); }
  try {
    const current = await findTeacherById(req.params.id); if (!current) { await discardUpload(); return res.status(404).json({ success:false,message:"Tutor profile not found." }); }
    const oldResume = req.file ? current.resume : null; let resume; if (req.file) { storedResume = await storeUploadedFile(req.file,"teacher-cv"); resume = { provider:storedResume.provider,storedName:storedResume.storedName,fileId:storedResume.fileId,originalName:req.file.originalname,mimeType:req.file.mimetype,size:req.file.size }; }
    const history=[]; if(current.verificationStatus!==data.verificationStatus) history.push({from:`verification:${current.verificationStatus}`,to:`verification:${data.verificationStatus}`,note:"Changed while editing profile",changedBy:req.user.username}); if(current.availabilityStatus!==data.availabilityStatus) history.push({from:`availability:${current.availabilityStatus}`,to:`availability:${data.availabilityStatus}`,note:"Changed while editing profile",changedBy:req.user.username});
    const tutor=await updateTeacherProfileRecord(req.params.id,data,{resume,history}); await invalidateCache(PUBLIC_CACHE_KEYS.featuredProfiles); if(oldResume) await deleteStoredFile({...oldResume,category:"teacher-cv"}); const emailDelivery = await notifyTeacherStatusChange(tutor, current.verificationStatus, req.user.username); return res.json({success:true,message:`Tutor profile updated successfully.${emailDelivery ? ` ${emailDeliveryMessage(emailDelivery)}` : ""}`,tutor,emailDelivery});
  } catch(error) { if(storedResume) await deleteStoredFile({...storedResume,category:"teacher-cv"}); await discardUpload(); return next(error); }
};

export const deleteStudentProfile = async (req,res,next) => { if(!ensureDatabase(res)) return; try { await withTransaction(async(connection)=>{ const [rows]=await connection.execute("SELECT * FROM student_registrations WHERE id=? AND deleted_at IS NULL FOR UPDATE",[req.params.id]); const student=rows[0]; if(!student){const error=new Error("Student enquiry not found.");error.status=404;throw error;} const [assignments]=await connection.execute("SELECT * FROM assignments WHERE student_enquiry_id=? AND active=1 LIMIT 1 FOR UPDATE",[student.id]); const assignment=assignments[0]; if(assignment) await updateAssignmentRecord(assignment.id,{active:false,status:"cancelled"},{from:assignment.status,to:"cancelled",note:"Student profile deleted by admin",changedBy:req.user.username},connection); await connection.execute("UPDATE student_registrations SET deleted_at=CURRENT_TIMESTAMP(3),deleted_by=? WHERE id=?",[req.user.username,student.id]); await connection.execute("UPDATE portal_accounts SET access_status='revoked',token_version=token_version+1,activation_token_hash=NULL,activation_expires_at=NULL WHERE student_id=?",[student.id]); await addStudentHistory(connection,student.id,{from:student.status,to:"deleted",note:"Profile archived by admin",changedBy:req.user.username}); }); return res.json({success:true,message:"Student profile archived successfully."}); } catch(error){return next(error);} };

export const deleteTutorProfile = async (req,res,next) => { if(!ensureDatabase(res)) return; try { await withTransaction(async(connection)=>{ const [rows]=await connection.execute("SELECT * FROM teacher_registrations WHERE id=? AND deleted_at IS NULL FOR UPDATE",[req.params.id]); const tutor=rows[0]; if(!tutor){const error=new Error("Tutor profile not found.");error.status=404;throw error;} if(await countActiveAssignmentsForTutor(tutor.id,connection)){const error=new Error("Reassign or close this tutor's active students before deleting the profile.");error.status=409;throw error;} await connection.execute("UPDATE teacher_registrations SET deleted_at=CURRENT_TIMESTAMP(3),deleted_by=?,availability_status='inactive' WHERE id=?",[req.user.username,tutor.id]); await connection.execute("UPDATE portal_accounts SET access_status='revoked',token_version=token_version+1,activation_token_hash=NULL,activation_expires_at=NULL WHERE teacher_id=?",[tutor.id]); await addTeacherHistory(connection,tutor.id,{from:`availability:${tutor.availability_status}`,to:"deleted",note:"Profile archived by admin",changedBy:req.user.username}); }); await invalidateCache(PUBLIC_CACHE_KEYS.featuredProfiles); return res.json({success:true,message:"Tutor profile archived successfully."}); } catch(error){return next(error);} };

const assignmentInput = (body) => ({ gstRate:body.gstRate,gstMode:body.gstMode,tuitionMode:clean(body.tuitionMode),subjects:Array.isArray(body.subjects)?body.subjects.map(clean).filter(Boolean):[],notes:clean(body.notes),demoScheduledAt:body.demoScheduledAt||null,tuitionStartedAt:body.tuitionStartedAt||null,agreedFee:body.agreedFee===""||body.agreedFee==null?null:Number(body.agreedFee),tutorFee:body.tutorFee===""||body.tutorFee==null?null:Number(body.tutorFee),feeCycle:clean(body.feeCycle)||"monthly",tutorCommission:body.tutorCommission===""||body.tutorCommission==null?null:Number(body.tutorCommission),commissionCycle:clean(body.commissionCycle)||"one_time",commissionNotes:clean(body.commissionNotes) });
const assignmentValidation = (data,status) => !tuitionModes.includes(data.tuitionMode)?"Please select a valid tuition mode.":!assignmentEntryStatuses.includes(status)?"Please select a valid assignment stage.":status==="demo_scheduled"&&(!data.demoScheduledAt||Number.isNaN(new Date(data.demoScheduledAt).getTime())||new Date(data.demoScheduledAt)<=new Date())?"Please enter a valid future demo date.":status==="tuition_started"&&(!data.tuitionStartedAt||Number.isNaN(new Date(data.tuitionStartedAt).getTime()))?"Please enter the tuition start date.":status==="tuition_started"&&(!Number.isFinite(data.agreedFee)||data.agreedFee<=0||!Number.isFinite(data.tutorFee)||data.tutorFee<=0)?"Please enter valid parent and tutor fees.":status==="tuition_started"&&!feeCycles.includes(data.feeCycle)?"Please select a valid fee cycle.":data.tutorCommission!==null&&(!Number.isFinite(data.tutorCommission)||data.tutorCommission<0||!commissionCycles.includes(data.commissionCycle))?"Please enter valid tutor commission details.":null;

export const assignTutor = async (req,res,next) => {
  if(!ensureDatabase(res))return; const studentId=clean(req.body.studentId),tutorId=clean(req.body.tutorId),data=assignmentInput(req.body); const status=clean(req.body.assignmentStatus)||(data.demoScheduledAt?"demo_scheduled":"tutor_assigned"); const reopen=String(req.body.reopenEnquiry)==="true";
  if(!isValidId(studentId)||!isValidId(tutorId))return res.status(400).json({success:false,message:"Please select a valid student and tutor."}); const invalid=assignmentValidation(data,status); if(invalid)return res.status(400).json({success:false,message:invalid});
  try {
    let assignmentId; let notificationData;
    const finance = status === "tuition_started" ? calculateAssignmentFinance(data) : {};
    await withTransaction(async(connection)=>{ const [students]=await connection.execute("SELECT * FROM student_registrations WHERE id=? AND deleted_at IS NULL FOR UPDATE",[studentId]); const [tutors]=await connection.execute("SELECT * FROM teacher_registrations WHERE id=? AND deleted_at IS NULL FOR UPDATE",[tutorId]); const student=students[0],tutor=tutors[0]; if(!student){const e=new Error("Student enquiry not found.");e.status=404;throw e;} if(!tutor){const e=new Error("Tutor profile not found.");e.status=404;throw e;} if(["not_interested","closed"].includes(student.status)&&!reopen){const e=new Error("Confirm reopening this enquiry before assigning a tutor.");e.status=409;throw e;} if(tutor.verification_status!=="verified"||!["available","partially_available"].includes(tutor.availability_status)){const e=new Error("Only verified and available tutors can be assigned.");e.status=409;throw e;} const [modes]=await connection.execute("SELECT teaching_mode FROM teacher_teaching_modes WHERE teacher_id=?",[tutorId]); if(!modes.some((item)=>item.teaching_mode==="Offline / At Student's Home")){const e=new Error(`${tutor.full_name} does not offer the selected tuition mode.`);e.status=409;throw e;} const [active]=await connection.execute("SELECT id FROM assignments WHERE student_enquiry_id=? AND active=1 AND status IN (?,?,?,?,?,?,?) LIMIT 1 FOR UPDATE",[studentId,...ACTIVE_ASSIGNMENT_STATUSES]); if(active.length){const e=new Error("This enquiry already has an active tutor assignment.");e.status=409;throw e;} const created=await createAssignmentRecord({...finance,studentEnquiryId:studentId,tutorId,subjects:data.subjects,tuitionMode:data.tuitionMode,status,active:true,demoScheduledAt:status==="demo_scheduled"?data.demoScheduledAt:null,tuitionStartedAt:status==="tuition_started"?data.tuitionStartedAt:null,agreedFee:status==="tuition_started"?data.agreedFee:null,tutorFee:status==="tuition_started"?data.tutorFee:null,feeCycle:data.feeCycle,tutorCommission:status==="tuition_started"?data.tutorCommission:null,commissionCycle:data.commissionCycle,commissionNotes:status==="tuition_started"?data.commissionNotes:null,notes:data.notes,assignedBy:req.user.username,history:[{from:null,to:status,note:data.notes||"Tutor assigned",changedBy:req.user.username}]},connection); assignmentId=created._id; notificationData={studentName:student.full_name,tutorName:tutor.full_name}; const nextStatus={tutor_assigned:"teacher_assigned",demo_scheduled:"demo_scheduled",tuition_started:"tuition_started"}[status]; await connection.execute("UPDATE student_registrations SET status=? WHERE id=?",[nextStatus,studentId]); await addStudentHistory(connection,studentId,{from:student.status,to:nextStatus,note:`${["not_interested","closed"].includes(student.status)?"Enquiry reopened and ":""}assigned to ${tutor.full_name}`,changedBy:req.user.username}); });
    const assignment=await findAssignmentById(assignmentId);
    await Promise.all([
      createPortalNotification("teacher",tutorId,{type:"student_assigned",title:"New student assigned",message:`${notificationData.studentName} has been assigned to you.`,link:"/portal/assignments",entityId:assignmentId}),
      createPortalNotification("student",studentId,{type:"teacher_assigned",title:"Teacher assigned",message:`${notificationData.tutorName} has been assigned as your teacher.`,link:"/portal/assignments",entityId:assignmentId}),
    ]);
    const emailDelivery = await notifyStudentAssignment(assignment);
    return res.status(201).json({success:true,message:`Tutor assigned successfully.${emailDelivery ? ` ${emailDeliveryMessage(emailDelivery)}` : ""}`,assignment,emailDelivery});
  }
  catch(error){if(error.code==="ER_DUP_ENTRY")return res.status(409).json({success:false,message:"This enquiry already has an active tutor assignment."});return next(error);}
};

export const reassignTutor = async (req,res,next) => {
  if(!ensureDatabase(res))return; const assignmentId=clean(req.params.id),tutorId=clean(req.body.tutorId),data=assignmentInput(req.body),effectiveFrom=req.body.effectiveFrom||null,reason=clean(req.body.reason);
  if(!isValidId(assignmentId)||!isValidId(tutorId))return res.status(400).json({success:false,message:"Please select a valid active assignment and new tutor."}); if(!tuitionModes.includes(data.tuitionMode))return res.status(400).json({success:false,message:"Please select a valid tuition mode."}); if(!effectiveFrom||Number.isNaN(new Date(effectiveFrom).getTime())||new Date(effectiveFrom).getTime()>Date.now()+86400000)return res.status(400).json({success:false,message:"Please enter a valid teacher change date."}); if(reason.length<3)return res.status(400).json({success:false,message:"Please enter a reason for changing the tutor."});
  try { let replacementId; let notificationData; await withTransaction(async(connection)=>{ const [assignments]=await connection.execute("SELECT * FROM assignments WHERE id=? AND active=1 FOR UPDATE",[assignmentId]); const current=assignments[0]; if(!current){const e=new Error("Active assignment not found. Refresh the profile and try again.");e.status=404;throw e;} if(current.tutor_id===tutorId){const e=new Error("Please select a different tutor.");e.status=400;throw e;} const [students]=await connection.execute("SELECT * FROM student_registrations WHERE id=? AND deleted_at IS NULL FOR UPDATE",[current.student_enquiry_id]); const [tutors]=await connection.execute("SELECT * FROM teacher_registrations WHERE id=? AND deleted_at IS NULL FOR UPDATE",[tutorId]); const student=students[0],tutor=tutors[0]; if(!student||!tutor){const e=new Error(!student?"Student enquiry not found.":"New tutor profile not found.");e.status=404;throw e;} if(tutor.verification_status!=="verified"||!["available","partially_available"].includes(tutor.availability_status)){const e=new Error("Only verified and available tutors can be assigned.");e.status=409;throw e;} const [modes]=await connection.execute("SELECT teaching_mode FROM teacher_teaching_modes WHERE teacher_id=?",[tutorId]); if(!modes.some((item)=>item.teaching_mode==="Offline / At Student's Home")){const e=new Error(`${tutor.full_name} does not offer ${data.tuitionMode}. Select a compatible mode.`);e.status=409;throw e;} if(current.status==="tuition_started"&&(!Number.isFinite(data.agreedFee)||data.agreedFee<=0||!Number.isFinite(data.tutorFee)||data.tutorFee<=0||!feeCycles.includes(data.feeCycle))){const e=new Error("Please enter valid fee details for the new tutor.");e.status=400;throw e;} if(data.tutorCommission!==null&&(!Number.isFinite(data.tutorCommission)||data.tutorCommission<0||!commissionCycles.includes(data.commissionCycle))){const e=new Error("Please enter valid tutor commission details.");e.status=400;throw e;} const finance=current.status==="tuition_started"?calculateAssignmentFinance({...data,gstRate:data.gstRate??current.gst_rate,gstMode:data.gstMode??current.gst_mode}):{gstRate:current.gst_rate,gstMode:current.gst_mode,baseFee:current.base_fee,gstAmount:current.gst_amount,parentTotal:current.parent_total,platformMargin:current.platform_margin}; const [subjects]=await connection.execute("SELECT subject_name FROM assignment_subjects WHERE assignment_id=? ORDER BY sort_order",[current.id]); await updateAssignmentRecord(current.id,{active:false,status:"reassigned",endedAt:effectiveFrom,endReason:reason},{from:current.status,to:"reassigned",note:reason,changedBy:req.user.username},connection); const replacement=await createAssignmentRecord({...finance,studentEnquiryId:current.student_enquiry_id,tutorId,subjects:subjects.map((item)=>item.subject_name),tuitionMode:data.tuitionMode,status:current.status,active:true,demoScheduledAt:current.demo_scheduled_at,tuitionStartedAt:current.tuition_started_at,agreedFee:current.status==="tuition_started"?data.agreedFee:current.agreed_fee,tutorFee:current.status==="tuition_started"?data.tutorFee:current.tutor_fee,feeCycle:data.feeCycle,tutorCommission:current.status==="tuition_started"?data.tutorCommission:current.tutor_commission,commissionCycle:data.commissionCycle,commissionNotes:current.status==="tuition_started"?data.commissionNotes:current.commission_notes,effectiveFrom,previousAssignmentId:current.id,notes:current.notes,assignedBy:req.user.username,history:[{from:null,to:current.status,note:`Reassigned to ${tutor.full_name}: ${reason}`,changedBy:req.user.username}]},connection); replacementId=replacement._id; notificationData={studentId:student.id,studentName:student.full_name,newTutorName:tutor.full_name,oldTutorId:current.tutor_id}; await addStudentHistory(connection,student.id,{from:student.status,to:student.status,note:`Tutor changed to ${tutor.full_name}: ${reason}`,changedBy:req.user.username}); }); await Promise.all([createPortalNotification("teacher",tutorId,{type:"student_assigned",title:"New student assigned",message:`${notificationData.studentName} has been assigned to you.`,link:"/portal/assignments",entityId:replacementId}),createPortalNotification("student",notificationData.studentId,{type:"teacher_assigned",title:"Teacher changed",message:`${notificationData.newTutorName} is now your assigned teacher.`,link:"/portal/assignments",entityId:replacementId}),createPortalNotification("teacher",notificationData.oldTutorId,{type:"assignment_ended",title:"Assignment updated",message:`Your assignment with ${notificationData.studentName} has ended.`,link:"/portal/assignments",entityId:assignmentId})]); return res.status(201).json({success:true,message:"Tutor changed successfully.",assignment:await findAssignmentById(replacementId)}); }
  catch(error){if(error.code==="ER_DUP_ENTRY")return res.status(409).json({success:false,message:"This student already has another active tutor assignment."});return next(error);}
};

// Restoring a profile never resumes cancelled tuition or grants portal access.
const restoreProfile = (role) => async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  if (!isValidId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid profile ID." });
  const teacher = role === "teacher";
  const table = teacher ? "teacher_registrations" : "student_registrations";
  try {
    await withTransaction(async (connection) => {
      const [rows] = await connection.execute(`SELECT * FROM ${table} WHERE id=? FOR UPDATE`, [req.params.id]);
      const profile = rows[0];
      if (!profile || !profile.deleted_at) { const error = new Error("Archived profile not found."); error.status = 404; throw error; }
      await connection.execute(`UPDATE ${table} SET deleted_at=NULL,deleted_by=NULL,${teacher ? "availability_status='temporarily_unavailable'" : "status='new'"} WHERE id=?`, [profile.id]);
      // Also secure accounts archived before access revocation was introduced.
      await connection.execute(`UPDATE portal_accounts SET access_status='revoked',token_version=token_version+1,activation_token_hash=NULL,activation_expires_at=NULL WHERE ${teacher ? "teacher_id" : "student_id"}=?`, [profile.id]);
      await (teacher ? addTeacherHistory : addStudentHistory)(connection, profile.id, { from: "deleted", to: teacher ? "availability:temporarily_unavailable" : "new", note: "Profile restored by admin; portal access requires separate review", changedBy: req.user.username });
    });
    if (teacher) await invalidateCache(PUBLIC_CACHE_KEYS.featuredProfiles);
    return res.json({ success: true, message: "Profile restored with its original ID and history. Review availability and portal access before resuming services." });
  } catch (error) { return next(error); }
};
export const restoreStudentProfile = restoreProfile("student");
export const restoreTutorProfile = restoreProfile("teacher");

const purgeProfile = (role) => async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  try {
    await permanentlyDeleteProfile(role, req.params.id, req.body?.confirmation);
    if (role === "teacher") await invalidateCache(PUBLIC_CACHE_KEYS.featuredProfiles);
    return res.json({ success: true, message: `Profile and linked database records permanently deleted.${role === "teacher" ? " Student payment receipts have been preserved; amounts released from deleted bills remain as student credit." : ""}` });
  } catch (error) { return next(error); }
};
export const permanentlyDeleteStudentProfile = purgeProfile("student");
export const permanentlyDeleteTutorProfile = purgeProfile("teacher");
