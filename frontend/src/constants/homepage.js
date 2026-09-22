export const courses = [
  { title: "Class 1–5", tag: "A strong foundation", description: "Build confidence in reading, numbers and everyday learning.", image: "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?q=80&w=800&auto=format&fit=crop", enquiry: { classGrade: "Class 1–5" } },
  { title: "Class 6–8", tag: "Curiosity into clarity", description: "Understand the fundamentals and develop good study habits.", image: "https://images.unsplash.com/photo-1427504494785-3a9ca7044f45?q=80&w=800&auto=format&fit=crop", enquiry: { classGrade: "Class 6–8" } },
  { title: "Class 9–10", tag: "Ready for the next step", description: "Strengthen concepts with structured board exam preparation.", image: "https://images.unsplash.com/photo-1571260899304-425eee4c7efc?q=80&w=800&auto=format&fit=crop", enquiry: { classGrade: "Class 9–10" } },
  { title: "Class 11–12", tag: "Go deeper", description: "Focused subject guidance for senior secondary learning.", image: "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?q=80&w=800&auto=format&fit=crop", enquiry: { classGrade: "Class 11–12" } },
  { title: "JEE Preparation", tag: "Engineering aspirations", description: "Discuss your goals in mathematics, physics and chemistry.", image: "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?q=80&w=800&auto=format&fit=crop", enquiry: { classGrade: "JEE Preparation", subject: "Discuss with team" } },
  { title: "NEET Preparation", tag: "A future in medicine", description: "Request focused support in biology, physics and chemistry.", image: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?q=80&w=800&auto=format&fit=crop", enquiry: { classGrade: "NEET Preparation", subject: "Discuss with team" } },
  { title: "CUET Preparation", tag: "Your university journey", description: "Find guidance for your chosen subjects and entrance goals.", image: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=800&auto=format&fit=crop", enquiry: { classGrade: "CUET Preparation", subject: "Discuss with team" } },
  { title: "Computer Courses", tag: "Skills for tomorrow", description: "Explore computing fundamentals and programming support.", image: "https://images.unsplash.com/photo-1531482615713-2afd69097998?q=80&w=800&auto=format&fit=crop", enquiry: { classGrade: "Computer Courses", subject: "Computer Science" } },
];
export const reasons = [
  { title: "Tutors you can get to know", description: "Explore qualifications, subjects and experience before making your choice.", enquiry: {} },
  { title: "Learning at their pace", description: "Discuss your child's strengths, challenges and learning goals with the tutor.", enquiry: {} },
  { title: "A schedule that fits", description: "Share your preferred days and timings so we can look for the right match.", enquiry: {} },
  { title: "Your home. Their comfort.", description: "Request home tuition in your area or choose the flexibility of online learning.", enquiry: {} },
  { title: "Stay part of the journey", description: "Discuss progress updates and learning milestones with your chosen tutor.", enquiry: {} },
  { title: "A team to talk to", description: "Reach out for help with your enquiry, tutor selection or the next steps.", enquiry: {} },
];
export const faqs = [
  ["How do I find a tutor?", "Share the student's class, subject, location and preferred timing. Our team reviews your request and contacts you to discuss a suitable tutor, subject to availability."],
  ["Are the tutors verified?", "A Verified badge is shown only for featured tutors whose registration is marked verified by our team. You can ask us about the checks completed before choosing a tutor."],
  ["How much does home tuition cost?", "Fees depend on the class, subject, location, lesson frequency and tutor. Ask for a quote and confirm the fee and payment arrangement before starting."],
  ["How can I book a demo class?", "Submit a tutor request and mention your interest in a demo when our team contacts you. Timing, availability and any demo charges will be confirmed before booking."],
  ["Can I request online classes?", "Yes. Select Online in the enquiry form. Our team will check tutor availability for your subject and schedule."],
  ["Can I change my tutor?", "Contact our team if the match is not working for you. We can discuss your concerns and check alternative tutors. Availability and any applicable terms will be confirmed with you."],
];
export const imageUrl = (value) => value ? `${(import.meta.env.VITE_API_URL || "/api").replace(/\/api\/?$/, "")}${value}` : "";
