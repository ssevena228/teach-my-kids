import TeacherPhotoStack from "./TeacherPhotoStack.jsx";

const TutorPortrait = ({ profile }) => {
  return <div className="relative shrink-0">
    <TeacherPhotoStack profile={profile} large />
    <span className={`absolute -bottom-2 -right-2 grid h-10 w-10 place-items-center rounded-full border-4 border-white text-sm font-black text-white shadow-lg ${profile.verified ? "bg-emerald-500" : "bg-indigo-500"}`} title={profile.verified ? "Verified tutor" : "Featured tutor"} aria-label={profile.verified ? "Verified tutor" : "Featured tutor"}>{profile.verified ? "✓" : "★"}</span>
  </div>;
};

export default TutorPortrait;
