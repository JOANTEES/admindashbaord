// Site content edited in /site-editor and read by the storefront (joantee.com).
// The backend stores this object as-is; see docs/20-site-settings-backend.md.
// The storefront keeps a copy of this shape in joanweb/app/lib/site-settings.ts:
// change both together.

export interface FooterLink {
  id: string;
  title: string;
  url: string;
  target: "_blank" | "_self";
}

export interface SocialLink {
  id: string;
  platform: string;
  url: string;
  icon: string;
}

export interface PageContent {
  id: string;
  title: string;
  slug: string;
  content: string;
  metaTitle: string;
  metaDescription: string;
  isPublished: boolean;
}

export interface SiteContent {
  // Homepage hero. In the headline, wrap words in *asterisks* to show them in
  // gold italics; a line break starts a new line.
  headline: string;
  subheadline: string;
  // SEO
  metaTitle: string;
  metaDescription: string;
  keywords: string;
  ogImage: string;
  // Design. Saved, but the storefront does not apply these yet: its
  // black-and-gold styling is fixed in code.
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  headingFont: string;
  bodyFont: string;
  fontSize: string;
  lineHeight: string;
  borderRadius: string;
  shadowIntensity: string;
}

export interface FooterContent {
  companyName: string;
  description: string;
  address: string;
  phone: string;
  email: string;
  // "{year}" is replaced with the current year on the storefront.
  copyright: string;
}

// A website photo. src is an uploaded image's https link, or a path such as
// /sash-1.webp for the photos built into the storefront.
export interface SitePhoto {
  id: string;
  src: string;
  alt: string;
  caption: string;
  // Pixel size, read on upload; the storefront uses it to lay photos out.
  width?: number;
  height?: number;
}

export interface SiteImages {
  // Navigation, footer and sign-in pages.
  logo: string;
  // Sash carousels and the homepage gallery.
  sashPhotos: SitePhoto[];
  // Homepage hero arches, "Worn on the big day" wall, Pharmacy collection.
  graduatePhotos: SitePhoto[];
  // "Better together": first is the wide photo, second the tall arch.
  groupPhotos: SitePhoto[];
}

export interface SiteSettings {
  siteContent: SiteContent;
  footerContent: FooterContent;
  footerLinks: FooterLink[];
  socialLinks: SocialLink[];
  pages: PageContent[];
  images: SiteImages;
}

export interface SiteSettingsResponse {
  success: boolean;
  message?: string;
  settings: SiteSettings | null;
  updatedAt?: string | null;
}

// What joantee.com shows today. Used until settings are first saved, and to
// fill any field missing from a saved copy.
export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  siteContent: {
    headline: "Wear your *heritage.*\nOwn your moment.",
    subheadline:
      "Custom graduation sashes and stoles in the colours of home — your name, your school, your story, embroidered for the day you've earned.",
    metaTitle: "Sashup with JoanTee — Premium Custom Sash",
    metaDescription:
      "Sashup with JoanTee — design your perfect custom sash in minutes. Choose your background, personalize your design, and get premium delivery.",
    keywords: "",
    ogImage: "https://joantee.com/logo.png",
    primaryColor: "#facc15",
    secondaryColor: "#ca8a04",
    accentColor: "#c8102e",
    backgroundColor: "#000000",
    textColor: "#ffffff",
    headingFont: "Playfair Display",
    bodyFont: "Inter",
    fontSize: "16px",
    lineHeight: "1.6",
    borderRadius: "8px",
    shadowIntensity: "medium",
  },
  footerContent: {
    companyName: "Sashup with JoanTee",
    description: "Premium custom Sash with fast delivery.",
    address: "",
    phone: "",
    email: "",
    copyright: "© {year} Sashup with JoanTee. All rights reserved.",
  },
  footerLinks: [
    { id: "privacy", title: "Privacy Policy", url: "/privacy-policy", target: "_self" },
    { id: "terms", title: "Terms of Service", url: "/terms-of-service", target: "_self" },
  ],
  socialLinks: [
    {
      id: "instagram",
      platform: "Instagram",
      url: "https://www.instagram.com/sashup_with_joantee/",
      icon: "instagram",
    },
    { id: "tiktok", platform: "TikTok", url: "https://vm.tiktok.com/ZMAhGntUb/0", icon: "tiktok" },
    { id: "snapchat", platform: "Snapchat", url: "https://snapchat.com/t/B1sJXJdX", icon: "snapchat" },
    {
      id: "whatsapp",
      platform: "WhatsApp",
      url: "https://chat.whatsapp.com/FC3C47wb7wk6Op4XeNkECc?mode=wwc",
      icon: "whatsapp",
    },
  ],
  pages: [],
  images: {
    logo: "/logo.png",
    sashPhotos: [
      { id: "sash-1", src: "/sash-1.webp", alt: "Custom graduation Sash — Class of 2026", caption: "Class of 2026" },
      { id: "sash-2", src: "/sash-2.webp", alt: "Custom graduation Sash — God Did", caption: "God Did" },
      { id: "sash-3", src: "/sash-3.webp", alt: "Custom graduation Sash — University of Ghana", caption: "Made for you" },
      { id: "sash-4", src: "/sash-4.webp", alt: "Custom graduation Sash design", caption: "Your story" },
      { id: "sash-5", src: "/sash-5.webp", alt: "Premium custom Sash", caption: "Premium finish" },
      { id: "sash-6", src: "/sash-6.webp", alt: "Personalized graduation Sash", caption: "Personalize it" },
      { id: "sash-7", src: "/sash-7.webp", alt: "JoanTee custom Sash", caption: "Celebrate" },
      { id: "sash-8", src: "/sash-8.webp", alt: "Custom graduation Sash — This Far By Grace", caption: "This Far By Grace" },
    ],
    graduatePhotos: [
      { id: "grad-1", src: "/graduates/grad-1.webp", alt: "Graduate holding a custom black and red kente-stripe sash embroidered with her name", caption: "Doctor of Pharmacy · 2026", width: 1024, height: 1280 },
      { id: "grad-2", src: "/graduates/grad-2.webp", alt: "Graduate in gown wearing a JoanTee pharmacy stole with Rx emblem and University of Ghana crest", caption: "Pharmacy Class of 2026", width: 854, height: 1280 },
      { id: "grad-3", src: "/graduates/grad-3.webp", alt: "Graduate in cap and gown wearing a custom pharmacy stole with his name embroidered", caption: "Embroidered to the letter", width: 828, height: 1235 },
      { id: "grad-4", src: "/graduates/grad-4.webp", alt: "Graduate in a purple gown holding a Doctor of Pharmacy 2026 sash", caption: "Doctor of Pharmacy 2026", width: 854, height: 1280 },
      { id: "grad-5", src: "/graduates/grad-5.webp", alt: "Close-up of a custom black sash with white embroidered name and red stripes", caption: "Your name, in bold thread", width: 720, height: 1080 },
      { id: "grad-6", src: "/graduates/grad-6.webp", alt: "Graduate in a grey suit beside his custom sash and graduation cap", caption: "Made for the big day", width: 990, height: 1280 },
      { id: "grad-7", src: "/graduates/grad-7.webp", alt: "Smiling graduate wearing a personalised pharmacy stole with Rx emblem and university crest", caption: "Wear it with pride", width: 854, height: 1280 },
      { id: "grad-8", src: "/graduates/grad-8.webp", alt: "Graduate in a brown suit with a custom name sash draped over his arm", caption: "Dressed to celebrate", width: 650, height: 1069 },
    ],
    groupPhotos: [
      { id: "group-pharmacy", src: "/graduates/group-pharmacy.webp", alt: "Three pharmacy graduates side by side in matching black and red pharmacy stoles with the Rx emblem", caption: "Doctor of Pharmacy · Class of 2026", width: 720, height: 746 },
      { id: "group-law", src: "/graduates/group-law.webp", alt: "Four law graduates in gowns wearing black and gold LLB sashes with the scales of justice", caption: "Bachelor of Laws · Class of 2026", width: 830, height: 760 },
    ],
  },
};

// Fills gaps in a saved copy (e.g. a field added after it was saved) with defaults.
export function withDefaults(saved: Partial<SiteSettings> | null | undefined): SiteSettings {
  const d = DEFAULT_SITE_SETTINGS;
  if (!saved) return d;
  return {
    siteContent: { ...d.siteContent, ...saved.siteContent },
    footerContent: { ...d.footerContent, ...saved.footerContent },
    footerLinks: Array.isArray(saved.footerLinks) ? saved.footerLinks : d.footerLinks,
    socialLinks: Array.isArray(saved.socialLinks) ? saved.socialLinks : d.socialLinks,
    pages: Array.isArray(saved.pages) ? saved.pages : d.pages,
    images: imagesWithDefaults(saved.images),
  };
}

// An empty or missing photo list falls back to the built-in photos: every
// section that shows photos needs at least one.
function imagesWithDefaults(saved: Partial<SiteImages> | undefined): SiteImages {
  const d = DEFAULT_SITE_SETTINGS.images;
  const list = (v: SitePhoto[] | undefined, fallback: SitePhoto[]) =>
    Array.isArray(v) && v.length > 0 ? v : fallback;
  return {
    logo: saved?.logo || d.logo,
    sashPhotos: list(saved?.sashPhotos, d.sashPhotos),
    graduatePhotos: list(saved?.graduatePhotos, d.graduatePhotos),
    groupPhotos: list(saved?.groupPhotos, d.groupPhotos),
  };
}

// Built-in photos are stored as paths on the storefront; uploaded ones as
// full links. This gives a link the dashboard can show.
export function photoUrl(src: string): string {
  return src.startsWith("/") ? `${STOREFRONT_URL}${src}` : src;
}

export function formatCopyright(text: string): string {
  return text.replace("{year}", String(new Date().getFullYear()));
}

// Splits a headline into lines and marks *highlighted* words. Same rules as
// the storefront's parseHeadline in joanweb/app/lib/site-settings.ts.
export function parseHeadline(
  text: string
): { text: string; highlight: boolean }[][] {
  return text.split("\n").map((line) =>
    line
      .split(/(\*[^*]+\*)/g)
      .filter(Boolean)
      .map((part) =>
        part.length > 2 && part.startsWith("*") && part.endsWith("*")
          ? { text: part.slice(1, -1), highlight: true }
          : { text: part, highlight: false }
      )
  );
}

// Custom pages are served on the storefront at /p/<slug>.
export const STOREFRONT_URL =
  process.env.NEXT_PUBLIC_STOREFRONT_URL || "https://joantee.com";
