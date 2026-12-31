import { firebaseAuth } from "../firebase";
import { ALLOWED_ATTACHMENT_TYPES, MAX_ATTACHMENT_BYTES, MAX_AVATAR_BYTES } from "../../constants/app";
import { CLOUDINARY_CLOUD_NAME, CLOUDINARY_UPLOAD_PRESET } from "../../config/env";

export interface UploadedAttachment {
  name: string;
  type: string;
  sizeBytes: number;
  storagePath: string;
  downloadUrl: string;
}

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100);
}

async function uploadToCloudinary(file: File, folder: string): Promise<UploadedAttachment> {
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_UPLOAD_PRESET) {
    throw new Error(
      "Cloudinary storage is not configured. Add VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET."
    );
  }
  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
  formData.append("folder", folder);
  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(CLOUDINARY_CLOUD_NAME)}/auto/upload`,
    { method: "POST", body: formData }
  );
  const result = (await response.json()) as {
    secure_url?: string;
    public_id?: string;
    error?: { message?: string };
  };
  if (!response.ok || !result.secure_url) {
    throw new Error(result.error?.message || "Cloudinary upload failed.");
  }
  return {
    name: file.name,
    type: file.type || "application/octet-stream",
    sizeBytes: file.size,
    storagePath: result.public_id || `${folder}/${sanitizeFileName(file.name)}`,
    downloadUrl: result.secure_url,
  };
}

export const storageService = {
  async uploadVisitAttachment(visitId: string, file: File): Promise<UploadedAttachment> {
    const user = firebaseAuth.currentUser;
    if (!user) throw new Error("Authentication required to upload files.");
    if (file.size > MAX_ATTACHMENT_BYTES) {
      throw new Error(`"${file.name}" exceeds the 10 MB limit.`);
    }
    if (file.type && !ALLOWED_ATTACHMENT_TYPES.includes(file.type)) {
      throw new Error(`File type "${file.type}" is not supported.`);
    }

    return uploadToCloudinary(file, `field-visit/${user.uid}/${visitId}/attachments`);
  },

  async uploadAvatar(file: File): Promise<{ storagePath: string; downloadUrl: string }> {
    const user = firebaseAuth.currentUser;
    if (!user) throw new Error("Authentication required to upload avatar.");
    if (file.size > MAX_AVATAR_BYTES) {
      throw new Error("Profile image must be 5 MB or smaller.");
    }
    if (!file.type.startsWith("image/")) {
      throw new Error("Please select an image file.");
    }

    const uploaded = await uploadToCloudinary(file, `field-visit/${user.uid}/avatar`);
    return { storagePath: uploaded.storagePath, downloadUrl: uploaded.downloadUrl };
  },

  async deleteFile(storagePath?: string): Promise<void> {
    // Cloudinary deletion requires a signed server-side request.
    void storagePath;
  },
};
