

export const BACKEND_API_BASE_URL =  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export const BACKEND_AUTH_SERVICE_API = `${BACKEND_API_BASE_URL}/auth-service/api/v1`
export const BACKEND_CONTENT_SERVICE_API = `${BACKEND_API_BASE_URL}/content-service/api/v1`