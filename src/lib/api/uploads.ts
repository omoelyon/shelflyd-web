import apiClient from './client';

interface PresignedUpload {
  uploadUrl: string;
  publicUrl: string;
}

export const uploadsApi = {
  /** `size` is the file's exact size in bytes: the link only accepts that file (up to 10 MB). */
  getPresignedUrl: async (contentType: string, size: number): Promise<PresignedUpload> => {
    const res = await apiClient.post('/uploads/presign', { contentType, size });
    return res.data;
  },

  /**
   * Uploads a file directly to R2 via a presigned URL and returns its public URL.
   * Uses a plain fetch, not `apiClient` — this request goes to R2's origin, not ours,
   * and must not carry our Authorization header.
   */
  uploadFile: async (file: File): Promise<string> => {
    if (file.size > 10 * 1024 * 1024) {
      throw new Error('Images can be up to 10 MB');
    }
    const { uploadUrl, publicUrl } = await uploadsApi.getPresignedUrl(file.type, file.size);
    const res = await fetch(uploadUrl, {
      method: 'PUT',
      body: file,
      headers: { 'Content-Type': file.type },
      // A stalled upload fails after two minutes instead of spinning (and blocking the form) for ever.
      signal: AbortSignal.timeout(120_000),
    });
    if (!res.ok) {
      throw new Error('Failed to upload file');
    }
    return publicUrl;
  },
};
