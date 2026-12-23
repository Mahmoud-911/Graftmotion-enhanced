import { z } from "zod";
const str = z.string().max(4000);
const url = str.refine(
  (value) =>
    !value ||
    /^(https?:\/\/|mailto:|tel:|#|\/(?![\/\\]))[^\s\\]*$/i.test(value),
  "Use a full URL or a site path.",
);
const image = url;
const color = str.regex(/^#[\da-f]{6}$/i);
const entry = z.object({
  title: str,
  description: str,
  image,
  video: url,
  link: url,
  meta: str,
  hidden: z.boolean(),
});
export type Entry = z.infer<typeof entry>;
export const item = (
  title = "",
  description = "",
  extras: Partial<Entry> = {},
): Entry => ({
  title,
  description,
  meta: "",
  image: "",
  video: "",
  link: "",
  hidden: false,
  ...extras,
});
export const sections = [
  "projects",
  "profile",
  "process",
  "services",
  "recent",
  "benefits",
  "testimonials",
  "faq",
  "contact",
] as const;
export type Key = (typeof sections)[number];
const section = z.object({
  badge: str,
  title: str,
  emphasis: str,
  description: str,
  hidden: z.boolean(),
  items: z.array(entry).max(200),
});
export type Section = z.infer<typeof section>;
export const galleryLabels = { more: "Show more", less: "Show less" };
export const studioDefaults = {
  availability: "Available" as const,
  inquiry: true,
  useFormLink: true,
  formTitle: "Start a project",
  submit: "Send project brief",
  success: "Thanks for the brief. I’ll get back to you by email.",
  analytics: true,
};
export const schema = z.object({
  studio: z
    .object({
      availability: z.enum(["Available", "Booked", "Hidden"]),
      inquiry: z.boolean(),
      useFormLink: z.boolean(),
      formTitle: str.trim().min(1),
      submit: str.trim().min(1),
      success: str.trim().min(1),
      analytics: z.boolean(),
    })
    .default(studioDefaults),
  gallery: z.object({ more: str, less: str }).default(galleryLabels),
  intro: z.object({
    role: str,
    headline: str,
    emphasis: str,
    description: str,
    video: url,
    poster: image,
    alignment: z.enum(["Left", "Center"]),
    note1: str,
    credit1: str,
    note2: str,
    credit2: str,
    primary: str,
    primaryLink: url,
    secondary: str,
    secondaryLink: url,
  }),
  navigation: z.object({
    brand: str,
    logo: image,
    cta: str,
    link: url,
    links: z.array(entry).max(30),
  }),
  profile: z.object({
    portrait: image,
    name: str,
    role: str,
    status: str,
    bio: str,
    skills: str,
    button: str,
  }),
  contact: z.object({
    email: z.string().email(),
    emailButton: str,
    socialButton: str,
    social: url,
    banner: image,
    copyright: str,
  }),
  appearance: z.object({
    background: image,
    base: color,
    accent: color,
    heading: color,
    body: color,
    font: z.enum(["Satoshi", "Inter", "Manrope"]),
    blur: z.number().min(0).max(60),
    animation: z.boolean(),
    cursor: z.boolean(),
    interactiveGlass: z.boolean().default(true),
    hoverPreviews: z.boolean().default(true),
    liquidNav: z.boolean().default(true),
    expansion: z.boolean().default(true),
    glow: z.number().min(0).max(100).default(52),
    skyStrength: z.number().min(0).max(100).default(72),
    skyTint: color.default("#abbfff"),
    speed: z.number().min(150).max(900).default(480),
    mono: z.boolean(),
  }),
  seo: z.object({ title: str, description: str, image }),
  order: z
    .array(z.enum(sections))
    .length(sections.length)
    .refine((o) => new Set(o).size === sections.length),
  sections: z.record(z.enum(sections), section),
});
export type Content = z.infer<typeof schema>;
