import { api } from "./client";
export const uploadApi = {
  image: async (file: File, onProgress?: (percent: number) => void) => {
    const body = new FormData();
    body.append("image", file);
    return (
      await api.post<{ url: string }>("/uploads", body, {
        onUploadProgress: (e) =>
          e.total && onProgress?.(Math.round((e.loaded / e.total) * 100)),
      })
    ).data.url;
  },
};
