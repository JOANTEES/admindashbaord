# Site Settings API

> **Status:** built in the backend at `src/routes/site-settings.js` (table created on first use; SQL in `database/migrations/2026-12-21-site-settings.sql`).

The admin dashboard's **Site Editor** now saves the website's editable content (homepage headline, footer, social links, custom pages, SEO) to the backend, and the storefront (joantee.com) reads it from there. Neither works until these two endpoints exist on `web.joantee.com`.

Both apps are already built against this contract:

- **Dashboard:** `lib/api.ts` (`getSiteSettings`, `updateSiteSettings`), page `app/site-editor/page.tsx`
- **Storefront:** `app/lib/site-settings.ts`, `app/lib/use-site-settings.ts`

Until the endpoints exist, the storefront shows its built-in content and the Site Editor says "Saving isn't connected yet". Nothing breaks in the meantime.

## Summary

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `GET` | `/api/site-settings` | None (public) | Storefront and dashboard read the current content |
| `PUT` | `/api/site-settings` | Admin JWT | Dashboard saves new content |

The backend stores the `settings` object **as-is** (one JSON document). It doesn't need to understand the fields beyond the validation below.

## Database

One row holding one JSON document:

```sql
CREATE TABLE IF NOT EXISTS site_settings (
  id          SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),  -- only ever one row
  settings    JSONB NOT NULL,
  updated_at  TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_by  INTEGER REFERENCES users(id)
);
```

There's no seed row: until the first save, `GET` returns `settings: null` and both apps use their built-in defaults.

## `GET /api/site-settings`

Public, so no auth middleware. The storefront calls it from visitors' browsers and from the server.

**200, when content has been saved:**

```json
{
  "success": true,
  "settings": { "siteContent": { … }, "footerContent": { … }, "footerLinks": [ … ], "socialLinks": [ … ], "pages": [ … ] },
  "updatedAt": "2026-12-08T14:03:11.000Z"
}
```

**200, when nothing has been saved yet:**

```json
{ "success": true, "settings": null, "updatedAt": null }
```

> **Important:** return `200` with `settings: null`, **not `404`**, when there's no row. The dashboard reads a 404 as "this endpoint doesn't exist yet" and disables saving.

Suggested header: `Cache-Control: public, max-age=60`.

## `PUT /api/site-settings`

Use the **same admin auth middleware as `PUT /api/admin/settings`**: a valid `Authorization: Bearer <token>` and `role === "admin"`.

**Auth errors:** respond the same way other admin routes do. In particular, an expired access token must return `401` with `"errorCode": "TOKEN_EXPIRED"`, which tells the dashboard to refresh the token and retry.

- `401` when the token is missing or invalid
- `403` when the user isn't an admin

**Request body:**

```json
{ "settings": { "siteContent": { … }, "footerContent": { … }, "footerLinks": [ … ], "socialLinks": [ … ], "pages": [ … ] } }
```

**Validation.** Reject with `400 { "success": false, "message": "<what's wrong>" }` when any of these fails:

- `settings` is an object.
- `settings.siteContent` and `settings.footerContent` are objects.
- `settings.footerLinks`, `settings.socialLinks` and `settings.pages` are arrays.
- Each page has a `slug` matching `^[a-z0-9]+(?:-[a-z0-9]+)*$`, and no two pages share a slug.
- The body is under **1 MB**. With Express, set `express.json({ limit: "1mb" })` on this route if the global limit is lower, since custom pages can hold a lot of text.

**Save:** upsert the single row and set `updated_at = NOW()` and `updated_by = <admin's user id>`.

**200 response.** Echo back what was stored, in the same shape as `GET`:

```json
{
  "success": true,
  "message": "Site settings saved",
  "settings": { … },
  "updatedAt": "2026-12-08T14:05:42.000Z"
}
```

## Example (Express + `pg`)

Adapt the names `requireAuth`, `requireAdmin` and `pool` to what the codebase actually uses.

```js
const express = require("express");
const router = express.Router();

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

router.get("/", async (req, res) => {
  try {
    const { rows } = await pool.query(
      "SELECT settings, updated_at FROM site_settings WHERE id = 1"
    );
    res.set("Cache-Control", "public, max-age=60");
    res.json({
      success: true,
      settings: rows[0]?.settings ?? null,
      updatedAt: rows[0]?.updated_at ?? null,
    });
  } catch (err) {
    console.error("GET /site-settings failed", err);
    res.status(500).json({ success: false, message: "Failed to load site settings" });
  }
});

router.put("/", express.json({ limit: "1mb" }), requireAuth, requireAdmin, async (req, res) => {
  const s = req.body?.settings;
  if (!isObj(s) || !isObj(s.siteContent) || !isObj(s.footerContent) ||
      !Array.isArray(s.footerLinks) || !Array.isArray(s.socialLinks) || !Array.isArray(s.pages)) {
    return res.status(400).json({ success: false, message: "Invalid settings format" });
  }
  const slugs = s.pages.map((p) => p?.slug);
  if (slugs.some((slug) => typeof slug !== "string" || !SLUG.test(slug))) {
    return res.status(400).json({ success: false, message: "Every page needs a valid URL slug" });
  }
  if (new Set(slugs).size !== slugs.length) {
    return res.status(400).json({ success: false, message: "Page URL slugs must be unique" });
  }

  try {
    const { rows } = await pool.query(
      `INSERT INTO site_settings (id, settings, updated_at, updated_by)
       VALUES (1, $1, NOW(), $2)
       ON CONFLICT (id) DO UPDATE
         SET settings = EXCLUDED.settings, updated_at = NOW(), updated_by = EXCLUDED.updated_by
       RETURNING settings, updated_at`,
      [JSON.stringify(s), req.user.id]
    );
    res.json({
      success: true,
      message: "Site settings saved",
      settings: rows[0].settings,
      updatedAt: rows[0].updated_at,
    });
  } catch (err) {
    console.error("PUT /site-settings failed", err);
    res.status(500).json({ success: false, message: "Failed to save site settings" });
  }
});

module.exports = router;
// in the app: app.use("/api/site-settings", siteSettingsRouter);
```

## The `settings` object

For reference only: the backend stores it without interpreting it. The TypeScript definition is in the dashboard at `lib/types/site-settings.ts`.

```jsonc
{
  "siteContent": {
    "headline": "Wear your *heritage.*\nOwn your moment.", // *word* = gold highlight
    "subheadline": "Custom graduation sashes and stoles…",
    "metaTitle": "Sashup with JoanTee — Premium Custom Sash",
    "metaDescription": "…",
    "keywords": "",
    "ogImage": "https://joantee.com/logo.png",
    "primaryColor": "#facc15" // …plus other design fields, saved but not used yet
  },
  "footerContent": {
    "companyName": "Sashup with JoanTee",
    "description": "Premium custom Sash with fast delivery.",
    "address": "", "phone": "", "email": "",
    "copyright": "© {year} Sashup with JoanTee. All rights reserved."
  },
  "footerLinks": [{ "id": "privacy", "title": "Privacy Policy", "url": "/privacy-policy", "target": "_self" }],
  "socialLinks": [{ "id": "instagram", "platform": "Instagram", "url": "https://www.instagram.com/…", "icon": "instagram" }],
  "pages": [{
    "id": "1733660000000", "title": "About Us", "slug": "about-us",
    "content": "<p>HTML…</p>", "metaTitle": "…", "metaDescription": "…", "isPublished": true
  }]
}
```

## Photos (`settings.images`)

Added with the Site Editor's **Photos** tab. Pictures are uploaded from the dashboard straight to Supabase Storage (`products` bucket, `site/` folder); only their links are stored here.

```jsonc
"images": {
  "logo": "https://….supabase.co/storage/v1/object/public/products/site/….png", // or "/logo.png" (built in)
  "sashPhotos":     [{ "id": "…", "src": "https://…", "alt": "…", "caption": "…", "width": 900, "height": 1200 }],
  "graduatePhotos": [ … ],
  "groupPhotos":    [ /* exactly two: wide photo, arch photo */ ]
}
```

`images` is optional. When present the backend checks it is an object, that `logo` is empty, an `https://` link or a `/path`, and that every photo has such a `src`. Both apps fall back to the built-in photos for a missing or empty list.

## Testing it

```bash
# Public read: should be 200 with settings: null before the first save
curl -s https://web.joantee.com/api/site-settings

# Save as admin (TOKEN from POST /api/auth/login)
curl -s -X PUT https://web.joantee.com/api/site-settings \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"settings":{"siteContent":{},"footerContent":{},"footerLinks":[],"socialLinks":[],"pages":[]}}'

# Without a token: must be 401
curl -s -o /dev/null -w "%{http_code}\n" -X PUT https://web.joantee.com/api/site-settings \
  -H "Content-Type: application/json" -d '{"settings":{}}'
```

After deploying, open **Site Editor** in the dashboard: the yellow "Saving isn't connected yet" notice should be gone. Click **Save Changes** and the change should appear on joantee.com within about 5 minutes.
