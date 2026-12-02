// Turns Supabase / Postgres / Auth errors into Spanish messages the owner can act on.
// The original error is logged on the server; the person only ever sees what to do next.
// Pure module: no imports, safe for server actions and for `node --test`.

export const MSG_CONNECTION = "Revisa tu conexión e inténtalo de nuevo.";
export const MSG_FALLBACK = "No se pudo guardar. Inténtalo de nuevo; si sigue, escríbenos.";
export const MSG_EMAIL_TAKEN =
  "Ese correo ya tiene una cuenta. Usa otro o pídele a la persona que recupere su contraseña.";

interface ErrorShape {
  code?: unknown;
  message?: unknown;
  details?: unknown;
  hint?: unknown;
  name?: unknown;
  status?: unknown;
  cause?: unknown;
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

/** "Key (organization_id, code)=(…, GE-001) already exists." → { code: "GE-001" } */
function duplicatedKey(details: string): Record<string, string> {
  const match = details.match(/Key \((.+?)\)=\((.*)\) already exists/i);
  if (!match) return {};
  const columns = match[1].split(",").map((c) => c.trim());
  const values = match[2].split(", ");
  if (columns.length !== values.length) return {};
  return Object.fromEntries(columns.map((c, i) => [c, values[i]]));
}

function uniqueViolation(message: string, details: string): string {
  const haystack = `${message} ${details}`.toLowerCase();
  const key = duplicatedKey(details);
  if (/\bcode\b|_code_|sku/.test(haystack)) {
    return key.code
      ? `Ya tienes un producto con el código ${key.code}. Usa otro código o edita ese producto.`
      : "Ya tienes un producto con ese código. Usa otro código o edita ese producto.";
  }
  if (haystack.includes("email")) return "Ese correo ya está registrado. Usa otro.";
  if (haystack.includes("slug")) return "Ese enlace ya lo usa otro negocio. Elige otro nombre.";
  if (haystack.includes("sale_number")) return "Dos ventas se guardaron al mismo tiempo. Inténtalo de nuevo.";
  return "Ya existe un registro con esos datos. Revisa que no esté repetido.";
}

function isNetworkFailure(e: ErrorShape, message: string): boolean {
  const name = text(e.name);
  if (name === "AuthRetryableFetchError" || name === "FetchError" || name === "AbortError") return true;
  if (/fetch failed|failed to fetch|networkerror|network request failed|load failed|econnreset|econnrefused|etimedout|enotfound|socket hang up/i.test(message)) {
    return true;
  }
  const cause = e.cause as ErrorShape | undefined;
  return !!cause && typeof cause === "object" && /econn|etimedout|enotfound|socket/i.test(text(cause.code) + text(cause.message));
}

/** Spanish, actionable message for a database or auth error. Never returns the raw technical text. */
export function describeDbError(error: unknown): string {
  if (!error) return MSG_FALLBACK;
  const e: ErrorShape = typeof error === "object" ? (error as ErrorShape) : { message: String(error) };
  const code = text(e.code);
  const message = text(e.message);
  const details = text(e.details);

  if (isNetworkFailure(e, message)) return MSG_CONNECTION;

  // Supabase Auth
  if (code === "email_exists" || code === "user_already_exists" || /already (been )?registered/i.test(message)) {
    return MSG_EMAIL_TAKEN;
  }
  if (code === "weak_password" || /password should (be|contain)/i.test(message)) {
    return "La contraseña es muy débil. Usa al menos 8 caracteres y mezcla letras y números.";
  }
  if (code === "email_address_invalid" || /invalid.*email|email.*invalid/i.test(message)) {
    return "Ese correo no es válido. Revísalo e inténtalo de nuevo.";
  }

  // Postgres
  switch (code) {
    case "23505":
      return uniqueViolation(message, details);
    case "23503":
      return /still referenced/i.test(`${message} ${details}`)
        ? "No se puede borrar porque tiene ventas registradas; desactívalo en lugar de borrarlo."
        : "Algo de lo que elegiste ya no existe. Recarga la página e inténtalo de nuevo.";
    case "23514":
    case "22P02":
    case "22023":
      return "Hay un dato con un valor que no es válido. Revisa montos y cantidades e inténtalo de nuevo.";
    case "22003":
      return "Hay un número demasiado grande. Revisa montos y cantidades.";
    case "23502":
      return "Falta un dato obligatorio. Completa el formulario e inténtalo de nuevo.";
    case "42501":
    case "PGRST301":
      return "No tienes permiso para hacer esto. Si crees que es un error, escríbenos.";
    case "P0001":
      // Our own RPCs raise their reasons in Spanish (docs/db): those are safe to show as they are.
      if (message && !/[{}<>]|\b(null|undefined|error)\b/i.test(message)) return message;
      return MSG_FALLBACK;
  }
  if (/row-level security/i.test(message)) {
    return "No tienes permiso para hacer esto. Si crees que es un error, escríbenos.";
  }
  return MSG_FALLBACK;
}

/**
 * Logs the original error on the server (with a short context such as "crear producto")
 * and returns the message to show to the owner.
 */
export function friendlyDbError(error: unknown, context?: string): string {
  console.error(`[db] ${context ?? "operación"}:`, error);
  return describeDbError(error);
}
