import { supabase } from "@/lib/supabase";

// Same bucket as product photos (it is already public and writable from the
// dashboard), in its own folder.
const BUCKET = "products";
const FOLDER = "site";
const MAX_BYTES = 8 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

export interface UploadedImage {
  url: string;
  width: number;
  height: number;
}

function readSize(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`${file.name} isn't a picture this browser can open`));
    };
    img.src = url;
  });
}

// Uploads one picture for the website and returns its public link and size.
// Throws an Error with a message fit to show the admin.
export async function uploadSiteImage(file: File): Promise<UploadedImage> {
  if (!supabase) {
    throw new Error("Picture upload isn't set up (Supabase is not configured)");
  }
  if (!TYPES.includes(file.type)) {
    throw new Error(`${file.name}: use a JPG, PNG, WebP, GIF or AVIF picture`);
  }
  if (file.size > MAX_BYTES) {
    throw new Error(`${file.name} is over 8 MB; use a smaller picture`);
  }
  const { width, height } = await readSize(file);
  const ext = file.type.split("/")[1].replace("jpeg", "jpg");
  const path = `${FOLDER}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { contentType: file.type, cacheControl: "31536000" });
  if (error) throw new Error(`Couldn't upload ${file.name}: ${error.message}`);
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return { url: data.publicUrl, width, height };
}
