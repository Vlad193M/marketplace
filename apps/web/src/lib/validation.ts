export type FieldErrors = Record<string, string>;

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; errors: FieldErrors };

/**
 * Minimal structural view of a Zod schema's `safeParse`, so this helper can
 * accept the shared schemas without `apps/web` taking a direct dependency on
 * zod. `T` is inferred from the schema's parsed output type.
 */
interface SafeParser<T> {
  safeParse(
    data: unknown,
  ):
    | { success: true; data: T }
    | { success: false; error: { issues: { path: PropertyKey[]; message: string }[] } };
}

/** Validates `data` against a shared Zod schema, returning either the parsed
 * value or a flat field -> message map suitable for rendering under inputs. */
export function validate<T>(schema: SafeParser<T>, data: unknown): ValidationResult<T> {
  const result = schema.safeParse(data);
  if (result.success) {
    return { ok: true, data: result.data };
  }
  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const key = issue.path[0];
    if (typeof key === 'string' && !errors[key]) {
      errors[key] = issue.message;
    }
  }
  return { ok: false, errors };
}
