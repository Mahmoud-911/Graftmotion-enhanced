import original from "@/data/original.json";
import {
  galleryLabels,
  studioDefaults,
  item,
  sections,
  type Content,
  type Entry,
  type Section,
} from "./schema";
export {
  schema,
  item,
  sections,
  type Content,
  type Entry,
  type Section,
  type Key,
} from "./schema";
export const defaultAppearance: Content["appearance"] = {
  background: "/moon.png",
  base: "#090909",
  accent: "#909090",
  heading: "#ffffff",
  body: "#b3b3b3",
  font: "Satoshi",
  blur: 22,
  animation: true,
  cursor: true,
  interactiveGlass: true,
  hoverPreviews: true,
  liquidNav: true,
  expansion: true,
  glow: 52,
  skyStrength: 72,
  skyTint: "#abbfff",
  speed: 480,
  mono: true,
};
const block = (
  badge: string,
  title: string,
  emphasis: string,
  description: string,
  items: Entry[] = [],
): Section => ({ badge, title, emphasis, description, items, hidden: false });
const projects = [...original.featuredWork, ...original.moreWork]
  .filter((v) => v.videoUrl)
  .map((v, i) =>
    item(
      [
        "Pinterest UI Animation",
        "SpotUp Website Promo",
        "HED Product Promo",
        "Carloop",
        "Motion Study 01",
        "Motion Study 02",
      ][i] || v.title,
      "",
      {
        video: v.videoUrl,
        image: v.thumbnail,
        meta: [
          "UI Animation",
          "Website Promo",
          "Product Film",
          "App Promo",
          "Motion Graphics",
          "Motion Graphics",
        ][i],
      },
    ),
  );
export const defaults: Content = {
  studio: studioDefaults,
  gallery: galleryLabels,
  intro: {
    role: "Motion Graphics Designer",
    headline: "Graft",
    emphasis: "motion",
    description:
      "I’m Mahmoud, a motion designer turning apps, websites and products into animated stories.",
    video: original.hero.videoUrl,
    poster: original.hero.videoUrl.replace(".mp4", ".jpg"),
    alignment: "Left",
    note1: "From a tap to a whole user journey.",
    credit1: "UI Animation",
    note2: "A closer look at your product in motion.",
    credit2: "Product Films",
    primary: "See All Projects",
    primaryLink: "/projects",
    secondary: "Contact Now",
    secondaryLink: "/contact",
  },
  navigation: {
    brand: "Graftmotion",
    logo: "",
    cta: "Work With Me",
    link: original.site.ctaUrl,
    links: [
      item("Services", "", { link: "/#services" }),
      item("Projects", "", { link: "/projects" }),
      item("Profile", "", { link: "/#profile" }),
      item("Testimonials", "", { link: "/#testimonials" }),
      item("Contact", "", { link: "/contact" }),
    ],
  },
  profile: {
    portrait: "",
    name: "Hello, I’m Mahmoud",
    role: "Motion Graphics Designer at Graftmotion",
    status: "",
    bio: "I design motion for digital products. I start with the moment a viewer needs to understand, then use timing, type and sound to guide their eye.",
    skills:
      "UI Animation, Product Films, Motion Design, Typography, Editing, Sound Design",
    button: "Connect with me",
  },
  contact: {
    email: original.site.email,
    emailButton: "Email Me",
    socialButton: "Instagram",
    social: original.site.ctaUrl,
    banner: "",
    copyright: "Graftmotion",
  },
  seo: {
    title: "Graftmotion — Motion Graphics by Mahmoud",
    description:
      "Explore UI animations, product films and motion graphics by Mahmoud at Graftmotion.",
    image: "",
  },
  appearance: defaultAppearance,
  order: [...sections],
  sections: {
    projects: block(
      "Portfolio",
      "All ",
      "Projects",
      "A selection of my UI animations, launch videos and product films.",
      projects,
    ),
    profile: block(
      "Profile",
      "Mahmoud, ",
      "Motion Designer",
      "A little about me and the clients I’ve worked with.",
      original.clients.map((c) => item(c.name, "", { image: c.logo })),
    ),
    process: block(
      "How it works",
      "My ",
      "Process",
      "From the first brief to the final export.",
      [
        item(
          "The brief",
          "Send your product, audience, deadline and any references you like. We’ll decide what the video needs to show.",
        ),
        item(
          "Storyboard",
          "I’ll map out the main shots and share style frames so you can review the direction before animation starts.",
        ),
        item(
          "Animation",
          "I’ll bring the frames to life with transitions, type and sound, then send a draft for your feedback.",
        ),
        item(
          "Delivery",
          "After revisions, I’ll export the final video in the sizes and formats we agreed on.",
        ),
      ],
    ),
    services: block(
      "What I do",
      "Motion ",
      "Services",
      "Animation for the places your audience meets your product.",
      [
        item(
          "UI Animation",
          "Turn screens into a walk-through that shows how your app works.",
          { image: projects[0].image },
        ),
        item(
          "Product Films",
          "Use camera moves, lighting and close-ups to reveal what makes a product different.",
        ),
        item(
          "Kinetic Typography",
          "Give your words a rhythm with animated titles and captions.",
        ),
        item(
          "Website Promos",
          "Show visitors the most useful parts of your site in a short launch video.",
          { image: projects[1].image },
        ),
      ],
    ),
    recent: block(
      "Recent Projects",
      "Recent ",
      "Work",
      "A closer look at my latest motion projects.",
    ),
    benefits: block("Working together", "What to ", "Expect", "", [
      item(
        "A clear direction",
        "Review the look and pacing before I animate the full piece.",
      ),
      item(
        "Direct collaboration",
        "You’ll share notes with the person making the video.",
      ),
      item(
        "Platform-ready edits",
        "We can plan landscape, square and vertical versions from the start.",
      ),
      item(
        "A considered soundtrack",
        "Music and sound effects follow the rhythm of the animation.",
      ),
    ]),
    testimonials: block("Happy Clients", "Client ", "Reviews", ""),
    faq: block("FAQ", "Questions, ", "Answers", "Planning a motion project?", [
      item(
        "What should I send you?",
        "A short brief, brand assets, the intended platform and your deadline are a good start. For UI work, include your design files or a screen recording.",
      ),
      item(
        "How long does a project take?",
        "That depends on the length and complexity of the animation. I’ll share a timeline after reviewing your brief.",
      ),
      item(
        "Can you animate an existing design?",
        "Yes. Send the original layers or a Figma file and let me know which interactions you want to highlight.",
      ),
      item(
        "How much does a video cost?",
        "Send an example, the approximate runtime and the formats you need so I can prepare a quote.",
      ),
    ]),
    contact: block("Let’s Connect", "Let’s Work ", "Together", "", [
      item(
        "Have a project in mind?",
        "Send me the brief, your ideal delivery date and a reference you like.",
      ),
      item("Prefer a quick message?", "My Instagram DMs are open."),
    ]),
  },
};
