import "dotenv/config";
import fs from "node:fs/promises";
import path from "node:path";
import { connectDB, disconnectDB, query, withTransaction } from "../config/db.js";

const sourceDirectory = process.env.MONGO_EXPORT_DIR ? path.resolve(process.env.MONGO_EXPORT_DIR) : "";
const collections = ["application_meta", "admins", "subjects", "academicclasses", "teacherregistrations", "featuredprofiles", "studentregistrations", "homepages", "enquiries", "assignments", "aboutpages", "sitesettings", "vacancies", "notifications", "driveconnections"];

const revive = (value) => {
  if (Array.isArray(value)) return value.map(revive);
  if (!value || typeof value !== "object") return value;
  if (typeof value.$oid === "string") return value.$oid;
  if (value.$date !== undefined) return new Date(typeof value.$date === "object" ? value.$date.$numberLong : value.$date);
  for (const key of ["$numberInt", "$numberLong", "$numberDouble", "$numberDecimal"]) if (value[key] !== undefined) return Number(value[key]);
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, revive(item)]));
};

const readCollection = async (name) => {
  for (const extension of ["json", "jsonl"]) {
    try {
      const text = await fs.readFile(path.join(sourceDirectory, `${name}.${extension}`), "utf8");
      const trimmed = text.trim();
      if (!trimmed) return [];
      const parsed = trimmed.startsWith("[") ? JSON.parse(trimmed) : trimmed.split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line));
      return revive(parsed);
    } catch (error) { if (error.code !== "ENOENT") throw error; }
  }
  return [];
};

const objectId = (value) => value == null ? null : String(value._id || value);
const bool = (value) => value ? 1 : 0;
const date = (value, fallback = null) => value ? new Date(value) : fallback;

const upsert = async (connection, table, row, key = "id") => {
  const entries = Object.entries(row); const columns = entries.map(([column]) => `\`${column}\``);
  const updates = entries.filter(([column]) => column !== key).map(([column]) => `\`${column}\`=VALUES(\`${column}\`)`);
  await connection.execute(`INSERT INTO \`${table}\` (${columns.join(",")}) VALUES (${entries.map(() => "?").join(",")}) ON DUPLICATE KEY UPDATE ${updates.join(",")}`, entries.map(([, value]) => value ?? null));
};

const replaceOrdered = async (connection, table, ownerColumn, ownerId, valueColumns, values) => {
  await connection.execute(`DELETE FROM \`${table}\` WHERE \`${ownerColumn}\`=?`, [ownerId]);
  for (const [index, value] of values.entries()) {
    const item = typeof value === "object" && value !== null ? value : { [valueColumns[0]]: value };
    await connection.execute(`INSERT INTO \`${table}\` (\`${ownerColumn}\`,${valueColumns.map((column) => `\`${column}\``).join(",")},sort_order) VALUES (${[ownerColumn, ...valueColumns, "sort_order"].map(() => "?").join(",")})`, [ownerId, ...valueColumns.map((column) => item[column] ?? null), index]);
  }
};

const replaceHistory = async (connection, table, ownerColumn, ownerId, history = []) => {
  await connection.execute(`DELETE FROM \`${table}\` WHERE \`${ownerColumn}\`=?`, [ownerId]);
  for (const item of history) await connection.execute(`INSERT INTO \`${table}\` (\`${ownerColumn}\`,from_status,to_status,note,changed_by,changed_at) VALUES (?,?,?,?,?,?)`, [ownerId,item.from || null,item.to,item.note || null,item.changedBy,item.changedAt || new Date()]);
};

const main = async () => {
  if (!sourceDirectory) throw new Error("MONGO_EXPORT_DIR must point to the directory containing mongoexport JSON files.");
  const source = Object.fromEntries(await Promise.all(collections.map(async (name) => [name, await readCollection(name)])));
  if (!(await connectDB())) throw new Error("MySQL connection failed.");

  await withTransaction(async (connection) => {
    for (const doc of source.application_meta) await upsert(connection, "application_meta", { meta_key: objectId(doc._id), completed_at: date(doc.completedAt, new Date()) }, "meta_key");
    for (const doc of source.admins) await upsert(connection, "admins", { id:objectId(doc._id),username:doc.username,password_hash:doc.passwordHash,role:doc.role || "admin",created_at:date(doc.createdAt,new Date()),updated_at:date(doc.updatedAt,new Date()) });
    for (const doc of source.subjects) await upsert(connection, "subjects", { id:objectId(doc._id),name:doc.name,normalized_name:doc.normalizedName,slug:doc.slug,icon:doc.icon || "✦",description:doc.description || "",is_active:bool(doc.isActive !== false),sort_order:Number(doc.sortOrder)||0,created_at:date(doc.createdAt,new Date()),updated_at:date(doc.updatedAt,new Date()) });
    for (const doc of source.academicclasses) await upsert(connection, "academic_classes", { id:objectId(doc._id),name:doc.name,normalized_name:doc.normalizedName,is_active:bool(doc.isActive !== false),sort_order:Number(doc.sortOrder)||0,created_at:date(doc.createdAt,new Date()),updated_at:date(doc.updatedAt,new Date()) });

    for (const doc of source.teacherregistrations) {
      const id=objectId(doc._id); await upsert(connection,"teacher_registrations",{id,full_name:doc.fullName,mobile_number:doc.mobileNumber,email:doc.email,gender:doc.gender,highest_qualification:doc.highestQualification,teaching_experience:Number(doc.teachingExperience)||0,specific_topics:doc.specificTopics||null,current_address:doc.currentAddress,address_locality:doc.addressLocality,address_city:doc.addressCity||"Lucknow",address_state:doc.addressState||"Uttar Pradesh",address_pincode:doc.addressPincode,expected_fee:doc.expectedFee??null,expected_fee_cycle:doc.expectedFeeCycle||"hourly",fee_negotiable:bool(doc.feeNegotiable),mobile_verified:bool(doc.mobileVerified),verification_status:doc.verificationStatus||"pending_review",availability_status:doc.availabilityStatus||"available",lead_source:doc.leadSource||"website",internal_notes:doc.internalNotes||null,created_by:doc.createdBy||"public",contact_consent:bool(doc.contactConsent),consent_recorded_at:date(doc.consentRecordedAt),deleted_at:date(doc.deletedAt),deleted_by:doc.deletedBy||null,created_at:date(doc.createdAt,new Date()),updated_at:date(doc.updatedAt,new Date())});
      await replaceOrdered(connection,"teacher_subjects","teacher_id",id,["subject_name"],doc.subjects||[]); await replaceOrdered(connection,"teacher_classes","teacher_id",id,["class_name"],doc.classesHandled||[]); await replaceOrdered(connection,"teacher_preferred_locations","teacher_id",id,["location"],doc.preferredLocations||[]); await replaceOrdered(connection,"teacher_teaching_modes","teacher_id",id,["teaching_mode"],doc.teachingModes||[]); await replaceHistory(connection,"teacher_status_history","teacher_id",id,doc.statusHistory);
      await connection.execute("DELETE FROM teacher_resumes WHERE teacher_id=?",[id]); if(doc.resume) await connection.execute("INSERT INTO teacher_resumes (teacher_id,provider,stored_name,file_id,original_name,mime_type,size) VALUES (?,?,?,?,?,?,?)",[id,doc.resume.provider||"local",doc.resume.storedName||null,doc.resume.fileId||null,doc.resume.originalName,doc.resume.mimeType,doc.resume.size]);
    }

    for (const doc of source.featuredprofiles) {
      const id=objectId(doc._id); await upsert(connection,"featured_profiles",{id,type:doc.type,name:doc.name,qualification:doc.qualification||null,experience:doc.experience??null,school:doc.school||null,class_grade:doc.classGrade||null,achievement:doc.achievement||null,image_url:doc.imageUrl||null,teacher_id:objectId(doc.teacherId),consent_confirmed:bool(doc.consentConfirmed),description:doc.description||null,is_active:bool(doc.isActive!==false),sort_order:Number(doc.sortOrder)||0,created_at:date(doc.createdAt,new Date()),updated_at:date(doc.updatedAt,new Date())});
      await replaceOrdered(connection,"featured_profile_subjects","profile_id",id,["subject_name"],doc.subjects||[]); await replaceOrdered(connection,"featured_profile_locations","profile_id",id,["location"],doc.locations||[]); await replaceOrdered(connection,"featured_profile_gallery_images","profile_id",id,["image_url"],doc.galleryImages||[]);
    }

    for (const doc of source.studentregistrations) {
      const id=objectId(doc._id); await upsert(connection,"student_registrations",{id,full_name:doc.fullName,guardian_name:doc.guardianName,contact_number:doc.contactNumber,email:doc.email,school_name:doc.schoolName,education_board:doc.educationBoard,class_grade:doc.classGrade,subject_selection:doc.subjectSelection,tuition_mode:doc.tuitionMode,address_line:doc.addressLine,locality:doc.locality,city:doc.city||"Lucknow",state:doc.state||"Uttar Pradesh",pincode:doc.pincode,preferred_batch_time:doc.preferredBatchTime,requested_tutor_id:objectId(doc.requestedTutorId),requested_tutor_name:doc.requestedTutorName||null,status:doc.status||"new",lead_source:doc.leadSource||"website",next_follow_up_at:date(doc.nextFollowUpAt),internal_notes:doc.internalNotes||null,created_by:doc.createdBy||"public",contact_consent:bool(doc.contactConsent),consent_recorded_at:date(doc.consentRecordedAt),deleted_at:date(doc.deletedAt),deleted_by:doc.deletedBy||null,created_at:date(doc.createdAt,new Date()),updated_at:date(doc.updatedAt,new Date())});
      await replaceOrdered(connection,"student_registration_subjects","student_id",id,["subject_name"],doc.subjects||[]); await replaceHistory(connection,"student_status_history","student_id",id,doc.statusHistory);
    }

    for (const doc of source.homepages) {
      const id=objectId(doc._id); await upsert(connection,"homepage_content",{id,content_key:doc.key||"homepage",privacy_policy:doc.policies?.privacy||null,terms_policy:doc.policies?.terms||null,cancellation_policy:doc.policies?.cancellation||null,created_at:date(doc.createdAt,new Date()),updated_at:date(doc.updatedAt,new Date())});
      await replaceOrdered(connection,"homepage_service_areas","homepage_id",id,["area"],doc.serviceAreas||[]); await connection.execute("DELETE FROM homepage_testimonials WHERE homepage_id=?",[id]);
      for(const [index,item] of (doc.testimonials||[]).entries()) await upsert(connection,"homepage_testimonials",{id:objectId(item._id),homepage_id:id,name:item.name,class_grade:item.classGrade,review:item.review,location:item.location||null,rating:item.rating,consent_confirmed:bool(item.consentConfirmed),is_published:bool(item.isPublished),sort_order:index,created_at:date(item.createdAt,doc.createdAt||new Date()),updated_at:date(item.updatedAt,doc.updatedAt||new Date())});
    }
    for(const doc of source.enquiries) await upsert(connection,"homepage_enquiries",{id:objectId(doc._id),class_grade:doc.classGrade,subject:doc.subject,location:doc.location,tuition_mode:doc.tuitionMode,contact_number:doc.contactNumber,preferred_timing:doc.preferredTiming,tutor_id:objectId(doc.tutorId),contact_consent:bool(doc.contactConsent),status:doc.status||"new",created_at:date(doc.createdAt,new Date()),updated_at:date(doc.updatedAt,new Date())});

    for(const doc of source.assignments) {
      const id=objectId(doc._id); await upsert(connection,"assignments",{id,student_enquiry_id:objectId(doc.studentEnquiryId),tutor_id:objectId(doc.tutorId),tuition_mode:doc.tuitionMode,status:doc.status||"tutor_assigned",active:bool(doc.active!==false),demo_scheduled_at:date(doc.demoScheduledAt),tuition_started_at:date(doc.tuitionStartedAt),agreed_fee:doc.agreedFee??null,tutor_fee:doc.tutorFee??null,fee_cycle:doc.feeCycle||"monthly",tutor_commission:doc.tutorCommission??null,commission_cycle:doc.commissionCycle||"one_time",commission_notes:doc.commissionNotes||null,effective_from:date(doc.effectiveFrom,new Date()),ended_at:date(doc.endedAt),end_reason:doc.endReason||null,previous_assignment_id:null,notes:doc.notes||null,assigned_by:doc.assignedBy,created_at:date(doc.createdAt,new Date()),updated_at:date(doc.updatedAt,new Date())});
      await replaceOrdered(connection,"assignment_subjects","assignment_id",id,["subject_name"],doc.subjects||[]); await replaceHistory(connection,"assignment_history","assignment_id",id,doc.history);
    }
    for(const doc of source.assignments) if(doc.previousAssignmentId) await connection.execute("UPDATE assignments SET previous_assignment_id=? WHERE id=?",[objectId(doc.previousAssignmentId),objectId(doc._id)]);

    for(const doc of source.aboutpages) {
      const id=objectId(doc._id); await upsert(connection,"about_pages",{id,page_key:doc.key||"about",is_published:bool(doc.isPublished!==false),hero_eyebrow:doc.hero?.eyebrow,hero_title:doc.hero?.title,hero_description:doc.hero?.description,story_title:doc.story?.title,mission_title:doc.mission?.title,mission_text:doc.mission?.text,vision_title:doc.vision?.title,vision_text:doc.vision?.text,cta_title:doc.cta?.title,cta_description:doc.cta?.description,cta_button_label:doc.cta?.buttonLabel,cta_button_link:doc.cta?.buttonLink,created_at:date(doc.createdAt,new Date()),updated_at:date(doc.updatedAt,new Date())});
      await replaceOrdered(connection,"about_story_paragraphs","about_page_id",id,["paragraph"],doc.story?.paragraphs||[]); await replaceOrdered(connection,"about_stats","about_page_id",id,["value","label"],doc.stats||[]); await replaceOrdered(connection,"about_values","about_page_id",id,["icon","title","description"],doc.values||[]);
    }
    for(const doc of source.sitesettings) {
      const id=objectId(doc._id); await upsert(connection,"site_settings",{id,settings_key:doc.key||"contact",brand_name:doc.brandName||null,logo_url:doc.logoUrl||null,support_heading:doc.supportHeading||null,support_text:doc.supportText||null,phone:doc.phone||null,whatsapp:doc.whatsapp||null,email:doc.email||null,location:doc.location||null,average_response:doc.averageResponse||null,facebook_url:doc.socialLinks?.facebook||null,instagram_url:doc.socialLinks?.instagram||null,youtube_url:doc.socialLinks?.youtube||null,created_at:date(doc.createdAt,new Date()),updated_at:date(doc.updatedAt,new Date())}); await replaceOrdered(connection,"site_response_hours","site_settings_id",id,["label","hours"],doc.responseHours||[]);
    }
    for(const doc of source.vacancies) { const id=objectId(doc._id); await upsert(connection,"vacancies",{id,title:doc.title,department:doc.department||null,location:doc.location,type:doc.type||"Full-time",experience:doc.experience||"0+ years",excerpt:doc.excerpt||null,description:doc.description,is_active:bool(doc.isActive!==false),sort_order:Number(doc.sortOrder)||0,created_at:date(doc.createdAt,new Date()),updated_at:date(doc.updatedAt,new Date())}); await replaceOrdered(connection,"vacancy_skills","vacancy_id",id,["skill"],doc.skills||[]); }
    for(const doc of source.notifications) { const id=objectId(doc._id); await upsert(connection,"notifications",{id,type:doc.type,title:doc.title,message:doc.message,link:doc.link||"/admin",entity_id:objectId(doc.entityId),created_at:date(doc.createdAt,new Date()),updated_at:date(doc.updatedAt,new Date())}); await connection.execute("DELETE FROM notification_reads WHERE notification_id=?",[id]); for(const username of doc.readBy||[]) await connection.execute("INSERT INTO notification_reads (notification_id,username,read_at) VALUES (?,?,?)",[id,username,date(doc.updatedAt,new Date())]); }
    for(const doc of source.driveconnections) await upsert(connection,"drive_connections",{id:objectId(doc._id),connection_key:doc.key||"google-drive",email:doc.email,encrypted_refresh_token:doc.encryptedRefreshToken,connected_by:doc.connectedBy,connected_at:date(doc.connectedAt,new Date()),created_at:date(doc.createdAt,new Date()),updated_at:date(doc.updatedAt,new Date())});
    await upsert(connection,"application_meta",{meta_key:"mongo_export_import_v1",completed_at:new Date()},"meta_key");
  });

  const checks = { admins:"admins",subjects:"subjects",academicclasses:"academic_classes",teacherregistrations:"teacher_registrations",featuredprofiles:"featured_profiles",studentregistrations:"student_registrations",homepages:"homepage_content",enquiries:"homepage_enquiries",assignments:"assignments",aboutpages:"about_pages",sitesettings:"site_settings",vacancies:"vacancies",notifications:"notifications",driveconnections:"drive_connections" };
  let valid=true;
  for(const [collection,table] of Object.entries(checks)){ const target=Number((await query(`SELECT COUNT(*) count FROM \`${table}\``))[0].count); const expected=source[collection].length; const ok=target>=expected; valid&&=ok; console.log(`${collection}: source=${expected}, mysql=${target}, ${ok?"ok":"mismatch"}`); }
  if(!valid) throw new Error("Record-count verification failed.");
  console.log("Mongo export imported and verified. The source MongoDB was not modified.");
};

main().catch((error)=>{console.error(`Mongo export import failed: ${error.message}`);process.exitCode=1;}).finally(()=>disconnectDB());
