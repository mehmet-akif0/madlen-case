/** Sunucu yalnızca bu kodları döner; kullanıcıya görünen metin lib/i18n.tsx içindedir. */
export const ERROR_CODES = [
  "bad_input",
  "unclear_topic",
  "unsuitable_topic",
  "not_essay",
  "rate_limit",
  "not_configured",
  "no_credit",
  "timeout",
  "busy",
  "bad_output",
  "network",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

export class AppError extends Error {
  constructor(
    public code: ErrorCode,
    public status = 500,
  ) {
    super(code);
  }
}
