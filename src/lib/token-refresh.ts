import ky from "ky"
import type { ResponseRefreshTokenService } from "@/features/security/domain"

const REFRESH_PATH = "v1/1.0.0/security/refresh-token"
const AUTH_PATH_PATTERN = /security\/(login|refresh-token)/
const EXPIRY_SKEW_SECONDS = 60

let inFlight: Promise<string | undefined> | undefined

export function isAuthEndpoint(url: string): boolean {
    return AUTH_PATH_PATTERN.test(url)
}

function readCookie(name: string): string | undefined {
    if (typeof document === "undefined") return undefined
    for (const part of document.cookie ? document.cookie.split(";") : []) {
        const [rawKey, ...rest] = part.trim().split("=")
        if (rawKey === name) return decodeURIComponent(rest.join("="))
    }
    return undefined
}

export function getStoredRefreshToken(): string | undefined {
    const fromCookie = readCookie("refreshToken")
    if (fromCookie) return fromCookie
    try {
        return window.localStorage.getItem("refreshToken") ?? undefined
    } catch {
        return undefined
    }
}

function decodeTokenExpiry(token: string): number | undefined {
    try {
        const payload = token.split(".")[1]
        if (!payload) return undefined
        const normalized = payload.replace(/-/g, "+").replace(/_/g, "/")
        const json = decodeURIComponent(
            atob(normalized)
                .split("")
                .map(c => "%" + c.charCodeAt(0).toString(16).padStart(2, "0"))
                .join("")
        )
        const exp = (JSON.parse(json) as { exp?: number }).exp
        return typeof exp === "number" ? exp : undefined
    } catch {
        return undefined
    }
}

export function isTokenExpiring(token: string): boolean {
    const exp = decodeTokenExpiry(token)
    if (exp === undefined) return false
    return exp - Date.now() / 1000 <= EXPIRY_SKEW_SECONDS
}

function persistAccessToken(token: string) {
    const isProduction = !window.location.hostname.includes("localhost")
    const secure = isProduction ? "; Secure" : ""
    document.cookie = `accessToken=${encodeURIComponent(token)}; path=/; SameSite=Lax${secure}`
    try {
        window.localStorage.setItem("accessToken", token)
    } catch {
        // ignore
    }
}

export function refreshAccessToken(prefixUrl: string): Promise<string | undefined> {
    if (inFlight) return inFlight

    const refreshToken = getStoredRefreshToken()
    if (!refreshToken) return Promise.resolve(undefined)

    inFlight = ky
        .post(`${prefixUrl}/${REFRESH_PATH}`, {
            json: { refreshToken },
            credentials: "include",
            retry: 0,
            timeout: 20000,
        })
        .json<ResponseRefreshTokenService>()
        .then(response => {
            const token = response.data?.accessToken
            if (!token) return undefined
            persistAccessToken(token)
            return token
        })
        .catch(() => undefined)
        .finally(() => {
            inFlight = undefined
        })

    return inFlight
}
