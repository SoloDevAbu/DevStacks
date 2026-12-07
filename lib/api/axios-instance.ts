import axios from "axios"

export class ApiError extends Error {
  status?: number
  code?: string
  data?: Record<string, unknown>

  constructor(
    message: string,
    options?: {
      status?: number
      code?: string
      data?: Record<string, unknown>
    }
  ) {
    super(message)
    this.name = "ApiError"
    this.status = options?.status
    this.code = options?.code
    this.data = options?.data
  }
}

export const apiClient = axios.create({
  baseURL: "/api",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
})

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const payload =
      error.response?.data && typeof error.response.data === "object"
        ? (error.response.data as Record<string, unknown>)
        : undefined
    const message =
      (typeof payload?.error === "string" && payload.error) ||
      error.message ||
      "An unexpected error occurred"

    return Promise.reject(
      new ApiError(message, {
        status: error.response?.status,
        code: typeof payload?.code === "string" ? payload.code : undefined,
        data: payload,
      })
    )
  }
)
