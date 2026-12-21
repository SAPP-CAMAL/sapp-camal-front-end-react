
import ky, { Options, type KyInstance } from 'ky'
import { getStoredRefreshToken, isAuthEndpoint, isTokenExpiring, refreshAccessToken } from './token-refresh'
import { SESSION_EXPIRED_LOGIN_URL } from './session-expired'
import { LICENSE_EXPIRED_CODE, LICENSE_EXPIRED_URL } from '@/features/license/utils/license-owner'

function normalizeApiBase(raw: string | undefined) {
    const base = (raw ?? "").trim()
    const withoutTrailingSlash = base.endsWith("/") ? base.slice(0, -1) : base
    return withoutTrailingSlash
}

function readConfiguredApiBase(): string | undefined {
    if (typeof window !== "undefined") {
        const runtime = normalizeApiBase((window as any).__NEXT_PUBLIC_API_URL__)
        if (runtime) return runtime
    }

    const fromEnv = normalizeApiBase(process.env.NEXT_PUBLIC_API_URL)
    if (fromEnv) return fromEnv

    return undefined
}

function getClientApiBases(): string[] {
    const bases: string[] = []

    const configured = readConfiguredApiBase()
    if (configured) {
        bases.push(configured)
    }

    // Fallback por proxy interno de Next para no bloquear llamadas del cliente.
    if (!bases.includes("/api/proxy")) {
        bases.push("/api/proxy")
    }

    return bases
}

function readCookie(name: string): string | undefined {
    if (typeof document === "undefined") return undefined
    const cookies = document.cookie ? document.cookie.split(";") : []
    for (const part of cookies) {
        const [rawKey, ...rest] = part.trim().split("=")
        if (rawKey === name) return decodeURIComponent(rest.join("="))
    }
    return undefined
}

async function getAccessToken(): Promise<string | undefined> {
    try {
        const w = (typeof window !== "undefined") ? (window as any) : undefined
        const cookieStore = w?.cookieStore
        if (cookieStore?.get) {
            const cookie = await cookieStore.get("accessToken")
            return cookie?.value
        }
    } catch {
        // ignore
    }
    const fromCookie = readCookie("accessToken")
    if (fromCookie) return fromCookie
    try {
        if (typeof window !== "undefined") {
            return window.localStorage.getItem("accessToken") ?? undefined
        }
    } catch {
        // ignore
    }
    return undefined
}

/**
 * Borra todos los datos de autenticación del cliente (cookies y localStorage)
 */
function clearAuthData() {
    if (typeof window === "undefined") return

    try {
        // Borrar localStorage
        window.localStorage.removeItem("accessToken")
        window.localStorage.removeItem("refreshToken")
        window.localStorage.removeItem("user")
        window.localStorage.removeItem("activeRoleId")
        window.localStorage.removeItem("activeRoleName")

        // Borrar cookies (intento con múltiples paths por seguridad)
        const cookiesToClear = ["accessToken", "refreshToken", "user"]
        const paths = ["/", "/dashboard"]

        cookiesToClear.forEach(name => {
            paths.forEach(path => {
                document.cookie = `${name}=; path=${path}; expires=Thu, 01 Jan 1970 00:00:00 UTC; SameSite=Lax`
            })
        })

        // Borrar usando la Cookie Store API si está disponible
        const cookieStore = (window as any).cookieStore
        if (cookieStore?.delete) {
            cookiesToClear.forEach(name => {
                cookieStore.delete({ name, path: '/' })
            })
        }
    } catch (error) {
        console.error("[Auth] Error clearing auth data:", error)
    }
}

function isNetworkFailure(error: unknown): boolean {
    if (error instanceof TypeError) return true
    const message = (error as any)?.message
    return typeof message === "string" && (
        message.toLowerCase().includes("fetch failed") ||
        message.toLowerCase().includes("network") ||
        message.toLowerCase().includes("failed to fetch")
    )
}

function looksLikePermissionError(status: number, bodyText: string): boolean {
    if (status !== 401) return false

    const normalized = bodyText.toLowerCase()
    return (
        normalized.includes("forbidden") ||
        normalized.includes("permission") ||
        normalized.includes("permiso") ||
        normalized.includes("rol") ||
        normalized.includes("role")
    )
}

function looksLikeSessionExpired(status: number, bodyText: string): boolean {
    if (status !== 401) return false

    const normalized = bodyText.toLowerCase()
    return (
        normalized.includes("token") ||
        normalized.includes("expired") ||
        normalized.includes("expirado") ||
        normalized.includes("invalid") ||
        normalized.includes("invalido") ||
        normalized.includes("inválido") ||
        normalized.includes("jwt") ||
        normalized.includes("session") ||
        normalized.includes("sesion") ||
        normalized.includes("sesión") ||
        normalized.includes("unauthorized")
    )
}

// IMPORTANTE: No evaluamos API_BASES al cargar el módulo porque la variable global
// puede no estar disponible aún. En su lugar, se obtiene dinámicamente en cada petición.

function createKyClient(prefixUrl: string): KyInstance {
    return ky.create({
        prefixUrl,
        credentials: "include",
        retry: 0,
        timeout: 20000,
        hooks: {
            beforeRequest: [
                async request => {
                    let token = await getAccessToken()
                    if (!token) return

                    if (!isAuthEndpoint(request.url) && isTokenExpiring(token) && getStoredRefreshToken()) {
                        token = (await refreshAccessToken(prefixUrl)) ?? token
                    }

                    try {
                        request.headers.set("Authorization", `Bearer ${token}`)
                    } catch {
                        // If some environment provides an unexpected immutable headers object,
                        // skip setting the header rather than crashing the app.
                    }
                }
            ],
            afterResponse: [
                async (request, options, response) => {
                    const method = (options as any)?.method ?? "GET"
                    const url = (() => {
                        try {
                            return request.url
                        } catch {
                            return "<unknown>"
                        }
                    })()

                    let bodyText = ""
                    try {
                        bodyText = await response.clone().text()
                    } catch {
                        // ignore
                    }

                    if (!response.ok) {
                        // No loguear errores esperados
                        const isExpectedEmptyResponse = response.status === 400
                        const isSlaughterhouseInfoNotFound = url.includes("environment-variables/find-camal-info") && response.status === 404

                        if (!isExpectedEmptyResponse && !isSlaughterhouseInfoNotFound) {
                            const debug: Record<string, unknown> = {
                                method,
                                url,
                                status: response.status,
                                statusText: response.statusText,
                            }

                            try {
                                debug["contentType"] = response.headers.get("content-type")
                            } catch {
                                // ignore
                            }

                            debug["body"] = bodyText

                            // Logging deshabilitado para evitar mensajes en consola
                            // console.error("[HTTP] Request failed", debug)
                        }
                    }

                    if (response.status === 403 && bodyText.includes(LICENSE_EXPIRED_CODE) && !isAuthEndpoint(request.url)) {
                        clearAuthData()
                        window.location.href = LICENSE_EXPIRED_URL
                        return response
                    }

                    if (response.status === 401) {
                        const permissionError = looksLikePermissionError(response.status, bodyText)
                        const sessionExpired = looksLikeSessionExpired(response.status, bodyText)

                        if (permissionError) {
                            console.warn("[HTTP] 401 detected for permission-like response. Session preserved.", {
                                method,
                                url,
                                status: response.status,
                            })
                            return response
                        }

                        if (!sessionExpired) {
                            console.warn("[HTTP] 401 without clear session-expired signal. Session preserved.", {
                                method,
                                url,
                                status: response.status,
                            })
                            return response
                        }

                        if (!isAuthEndpoint(request.url) && getStoredRefreshToken()) {
                            const renewed = await refreshAccessToken(prefixUrl)
                            if (renewed) {
                                request.headers.set("Authorization", `Bearer ${renewed}`)
                                const retried = await ky(request, { retry: 0, throwHttpErrors: false })
                                if (retried.status !== 401) return retried
                            }
                        }

                        // Limpiar datos de sesión antes de redirigir para evitar bucles infinitos
                        console.warn("[HTTP] 401 Unauthorized detected. Clearing session...", {
                            method,
                            url,
                            status: response.status,
                        })
                        clearAuthData()
                        window.location.href = SESSION_EXPIRED_LOGIN_URL
                    }
                    return response
                }
            ]
        }
    })
}

// Cliente principal con fallback automático
async function requestWithFallback<T>(
    method: "get" | "post" | "put" | "patch" | "delete",
    url: string,
    options?: any,
): Promise<T> {
    const apiBases = getClientApiBases()
    let lastError: unknown

    for (let i = 0; i < apiBases.length; i++) {
        const base = apiBases[i]
        const client = createKyClient(base)

        try {
            const response = await (client as any)[method](url, options)
            return await response.json() as T
        } catch (error) {
            lastError = error
            // Si es un fallo de red y aún quedan bases por intentar, reintentar con el siguiente
            if (isNetworkFailure(error) && i < apiBases.length - 1) {
                console.warn(`[HTTP] Fallo de conexión con ${base}, intentando fallback...`)
                continue
            }
            throw error
        }
    }

    throw lastError
}

// Exportar funciones con fallback para uso directo
export const httpWithFallback = {
    get: <T = unknown>(url: string, options?: any) => requestWithFallback<T>("get", url, options),
    post: <T = unknown>(url: string, options?: any) => requestWithFallback<T>("post", url, options),
    put: <T = unknown>(url: string, options?: any) => requestWithFallback<T>("put", url, options),
    patch: <T = unknown>(url: string, options?: any) => requestWithFallback<T>("patch", url, options),
    delete: <T = unknown>(url: string, options?: any) => requestWithFallback<T>("delete", url, options),
}

// Función helper para crear el cliente HTTP dinámicamente
function getHttpClient(): KyInstance {
    const bases = getClientApiBases()
    return createKyClient(bases[0])
}

// Cliente ky tradicional - NOTA: Este cliente se crea dinámicamente para evitar
// problemas de race condition con la variable global
export const http = {
    get: (url: string, options?: Options) => getHttpClient().get(url, options),
    post: (url: string, options?: Options) => getHttpClient().post(url, options),
    put: (url: string, options?: Options) => getHttpClient().put(url, options),
    patch: (url: string, options?: Options) => getHttpClient().patch(url, options),
    delete: (url: string, options?: Options) => getHttpClient().delete(url, options),
}


// Función para obtener las URLs base de la API (útil para fetch directo con fallback)
export function getApiBases(): string[] {
    return getClientApiBases()
}

// Fetch con fallback automático (para descargas de archivos, etc.)
export async function fetchWithFallback(
    path: string,
    options?: RequestInit
): Promise<Response> {
    const bases = getApiBases()
    let lastError: unknown

    for (let i = 0; i < bases.length; i++) {
        const base = bases[i]
        const url = `${base}${path.startsWith('/') ? path : '/' + path}`

        try {
            const response = await fetch(url, options)
            // Si la respuesta es exitosa o es un error del servidor (no de red), retornar
            return response
        } catch (error) {
            lastError = error
            // Si es un fallo de red y aún quedan bases por intentar, reintentar
            if (isNetworkFailure(error) && i < bases.length - 1) {
                console.warn(`[HTTP] Fallo de conexión con ${base}, intentando fallback...`)
                continue
            }
            throw error
        }
    }

    throw lastError
}
