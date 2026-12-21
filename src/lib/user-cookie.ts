/**
 * Valor de la cookie `user`: solo los datos que la app lee de ella (usuario y rol activo). Los tokens ya viajan en
 * sus propias cookies y el estado de licencia se consulta aparte; repetirlos aqui hacia que la cabecera Set-Cookie
 * superara el limite de nginx y el login respondiera 502.
 */
export function serializeUserCookie(data: object): string {
  const { user, activeRole } = data as { user?: unknown; activeRole?: unknown };
  return JSON.stringify({ user, activeRole });
}
