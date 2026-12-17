import ApiError from '../utils/ApiError.js';

/**
 * Validates req[source] against a Zod schema.
 * On success the parsed (trimmed / coerced / defaulted) value is stored on req.validated[source]
 * so controllers only ever work with clean data.
 */
export default function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source] ?? {});
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || null,
        message: issue.message,
      }));
      return next(ApiError.badRequest('Validation failed', details));
    }
    req.validated = { ...req.validated, [source]: result.data };
    return next();
  };
}
