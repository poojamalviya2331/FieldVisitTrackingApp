import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytes,
} from "firebase/storage";
import { firebaseAuth, firebaseStorage } from "../firebase";
import { ALLOWED_ATTACHMENT_TYPES, MAX_ATTACHMENT_BYTES, MAX_AVATAR_BYTES } from "../../constants/app";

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

    const safeName = `${Date.now()}_${sanitizeFileName(file.name)}`;
    const storagePath = `visits/${user.uid}/${visitId}/attachments/${safeName}`;
    const fileRef = ref(firebaseStorage, storagePath);

    await uploadBytes(fileRef, file, {
      contentType: file.type || "application/octet-stream",
      customMetadata: {
        originalName: file.name,
        uploadedBy: user.uid,
      },
    });
    const downloadUrl = await getDownloadURL(fileRef);

    return {
      name: file.name,
      type: file.type || "application/octet-stream",
      sizeBytes: file.size,
      storagePath,
      downloadUrl,
    };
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

    const safeName = `${Date.now()}_${sanitizeFileName(file.name)}`;
    const storagePath = `users/${user.uid}/avatar/${safeName}`;
    const fileRef = ref(firebaseStorage, storagePath);
    await uploadBytes(fileRef, file, { contentType: file.type });
    const downloadUrl = await getDownloadURL(fileRef);
    return { storagePath, downloadUrl };
  },

  async deleteFile(storagePath?: string): Promise<void> {
    if (!storagePath) return;
    try {
      await deleteObject(ref(firebaseStorage, storagePath));
    } catch {
      // Ignore missing objects when cleaning up
    }
  },
};
