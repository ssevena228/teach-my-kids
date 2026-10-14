import mongoose from "mongoose";

const text = (max) => ({ type: String, trim: true, maxlength: max, required: true });
const sectionSchema = new mongoose.Schema({
  title: text(120),
  text: text(1200),
}, { _id: false });

const aboutPageSchema = new mongoose.Schema({
  key: { type: String, default: "about", unique: true, immutable: true },
  isPublished: { type: Boolean, default: true },
  hero: {
    eyebrow: text(60),
    title: text(160),
    description: text(700),
  },
  story: {
    title: text(120),
    paragraphs: {
      type: [{ type: String, trim: true, maxlength: 1200 }],
      validate: {
        validator: (items) => items.length > 0 && items.length <= 6,
        message: "Story must contain between 1 and 6 paragraphs.",
      },
    },
  },
  mission: sectionSchema,
  vision: sectionSchema,
  stats: {
    type: [new mongoose.Schema({ value: text(30), label: text(80) }, { _id: false })],
    validate: { validator: (items) => items.length <= 6, message: "A maximum of 6 statistics can be added." },
  },
  values: {
    type: [new mongoose.Schema({ icon: text(8), title: text(80), description: text(400) }, { _id: false })],
    validate: { validator: (items) => items.length <= 6, message: "A maximum of 6 values can be added." },
  },
  cta: {
    title: text(120),
    description: text(500),
    buttonLabel: text(50),
    buttonLink: {
      ...text(200),
      match: [/^\/(?!\/)/, "Button link must be an internal path beginning with /."],
    },
  },
}, { timestamps: true });

export const AboutPage = mongoose.model("AboutPage", aboutPageSchema);

export const defaultAboutPage = () => ({
  isPublished: true,
  hero: {
    eyebrow: "About Grow Wing",
    title: "Personal guidance that helps every learner grow",
    description: "We connect families with verified, capable tutors for focused home tuition built around each student's goals.",
  },
  story: {
    title: "Learning works better when it feels personal",
    paragraphs: [
      "Grow Wing was created to make finding the right home tutor simpler, safer, and more dependable for families.",
      "We bring students, parents, and educators together with thoughtful matching and ongoing support—so learning can move forward with confidence.",
    ],
  },
  mission: {
    title: "Our mission",
    text: "Make quality, one-to-one learning accessible by matching every student with a tutor who understands their needs.",
  },
  vision: {
    title: "Our vision",
    text: "A future where every learner has the personal support and confidence to achieve more.",
  },
  stats: [
    { value: "1:1", label: "Personal attention" },
    { value: "100%", label: "Home tuition focused" },
    { value: "7 days", label: "Support through the week" },
  ],
  values: [
    { icon: "✓", title: "Trust first", description: "We prioritize verified information, clear communication, and dependable support." },
    { icon: "◎", title: "The right match", description: "Every learner is different, so tutor selection should be thoughtful and personal." },
    { icon: "↗", title: "Real progress", description: "We focus on confidence, consistency, and learning outcomes that last." },
  ],
  cta: {
    title: "Ready to find the right tutor?",
    description: "Tell us what your child needs and our team will help you take the next step.",
    buttonLabel: "Find a tutor",
    buttonLink: "/contact?role=student",
  },
});
