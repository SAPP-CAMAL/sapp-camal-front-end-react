/**
 * Valor de la cookie `user`: la respuesta del login sin el estado de la licencia. Ese estado se consulta aparte
 * (`/license/status`) y, dentro de la cookie, hacia que la cabecera Set-Cookie superara el limite de nginx (502).
 */
export function serializeUserCookie(data: object): string {
  return JSON.stringify(Object.fromEntries(Object.entries(data).filter(([key]) => key !== "license")));
}
