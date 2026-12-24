import axios from "axios"
import { STORAGE_CONFIG } from "@/constants/storage"
import { apiClient } from "@/lib/api/axios-instance"

export type UploadKind = "logo" | "screenshot"

export interface PresignResponse {
  uploadUrl: string
  publicUrl: string
  key: string
}

export interface UploadOptions {
  onProgress?: (progress: number) => void
}

export const requestPresignedUrl = async (
  kind: UploadKind,
  file: File
): Promise<PresignResponse> => {
  const { data } = await apiClient.post<PresignResponse>("/upload/presign", {
    kind,
    contentType: file.type,
    fileSize: file.size,
    fileName: file.name,
  })
  return data
}

export const uploadFileToStorage = async (
  kind: UploadKind,
  file: File,
  options?: UploadOptions
): Promise<string> => {
  const { uploadUrl, publicUrl } = await requestPresignedUrl(kind, file)

  try {
    await axios.put(uploadUrl, file, {
      headers: {
        "Content-Type": file.type,
        "Cache-Control": STORAGE_CONFIG.UPLOAD_CACHE_CONTROL,
      },
      onUploadProgress: (progressEvent) => {
        if (options?.onProgress && progressEvent.total) {
          const percent = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          )
          options.onProgress(percent)
        }
      },
    })
  } catch (error: unknown) {
    if (axios.isAxiosError(error)) {
      const errorMsg =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message
      throw new Error(`Upload to storage failed: ${errorMsg}`)
    }
    throw error
  }

  return publicUrl
}

export const deleteFileFromStorage = async (
  urlOrKey: string
): Promise<{ success: boolean; key: string }> => {
  const { data } = await apiClient.post<{ success: boolean; key: string }>(
    "/upload/delete",
    { url: urlOrKey }
  )
  return data
}
