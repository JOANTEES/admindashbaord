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

export interface SiteSettings {
  siteContent: SiteContent;
  footerContent: FooterContent;
  footerLinks: FooterLink[];
  socialLinks: SocialLink[];
  pages: PageContent[];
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
  };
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
