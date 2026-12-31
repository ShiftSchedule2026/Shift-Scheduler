import { z } from 'zod';
import { idSchema } from './common.js';
import messages from './resources/en.json' with { type: 'json' };

// Signing up, signing in and resetting a password (R0-09). The step between two calls, such as
// between asking for a code and typing it, is kept on the server behind a cookie of its own.

const text = messages.signIn;

/** An email address as typed. The API stores and compares it in lower case. */
const emailSchema = z.email(text.email).max(254, text.email);

/** A password being chosen. The API also refuses one found in a known breach. */
export const newPasswordSchema = z
  .string(text.passwordTooShort)
  .min(12, text.passwordTooShort)
  .max(128, text.passwordTooLong);

/** A password being checked: its rules may have changed since it was chosen. */
const passwordSchema = z.string(text.passwordMissing).min(1, text.passwordMissing).max(128);

/** Body of `POST /v1/auth/sign-up`. */
export const signUpRequestSchema = z.object({ email: emailSchema, password: newPasswordSchema });
export type SignUpRequest = z.infer<typeof signUpRequestSchema>;

/** Body of `POST /v1/auth/sign-in`. */
export const signInRequestSchema = z.object({ email: emailSchema, password: passwordSchema });
export type SignInRequest = z.infer<typeof signInRequestSchema>;

/**
 * Body of every call that takes an emailed code. After 5 wrong tries they all answer
 * `422 code_stopped`: only a new code, from `POST /v1/auth/code`, goes on from there.
 */
export const emailCodeRequestSchema = z.object({
  code: z.string(text.code).regex(/^\d{6}$/, text.code),
});
export type EmailCodeRequest = z.infer<typeof emailCodeRequestSchema>;

/** Body of `POST /v1/auth/password-reset`. */
export const passwordResetRequestSchema = z.object({ email: emailSchema });
export type PasswordResetRequest = z.infer<typeof passwordResetRequestSchema>;

/** Body of `POST /v1/auth/password-reset/password`. */
export const newPasswordRequestSchema = z.object({ password: newPasswordSchema });
export type NewPasswordRequest = z.infer<typeof newPasswordRequestSchema>;

/**
 * An emailed code comes next. It never says whether one was sent: the answer is the same for an
 * address that already has a login, or has none.
 */
export const codeNeededResponseSchema = z.object({
  status: z.literal('code_needed'),
  /** `sign_in` is a right password on a new device. A code for one is refused for the others. */
  codeFor: z.enum(['sign_in', 'sign_up', 'password_reset']),
});
export type CodeNeededResponse = z.infer<typeof codeNeededResponseSchema>;

/** The reset code was right: a new password can be chosen, for 30 minutes. */
export const choosePasswordResponseSchema = z.object({ status: z.literal('choose_password') });
export type ChoosePasswordResponse = z.infer<typeof choosePasswordResponseSchema>;

/**
 * Signed in: the answer has set the session cookie. A client without cookies takes the session's
 * token from the `set-auth-token` header, which no web page can read.
 */
export const signedInResponseSchema = z.object({
  status: z.literal('signed_in'),
  personId: idSchema,
  email: z.email(),
});
export type SignedInResponse = z.infer<typeof signedInResponseSchema>;

/** The answer to a right password: signed in, or an emailed code comes first. */
export const signInResponseSchema = z.discriminatedUnion('status', [
  signedInResponseSchema,
  codeNeededResponseSchema,
]);
export type SignInResponse = z.infer<typeof signInResponseSchema>;

/** The answer to `POST /v1/auth/sign-out`. */
export const signedOutResponseSchema = z.object({ status: z.literal('signed_out') });
export type SignedOutResponse = z.infer<typeof signedOutResponseSchema>;

/**
 * What `security_event` records. `sign_in` is the password, and `sign_in_code` the emailed code that
 * follows it on a new device. `access` is a call for a company or record out of the person's reach.
 */
export const securityEvents = [
  'sign_up',
  'sign_in',
  'sign_in_code',
  'password_reset',
  'sign_out',
  'access',
] as const;
export type SecurityEventName = (typeof securityEvents)[number];

/**
 * `refused` never got as far as the password: too many tries came before it. It is also the outcome of
 * every `access`. The database check is
 * made from this list, so a change here needs a migration.
 */
export const securityOutcomes = ['success', 'failure', 'refused'] as const;
export type SecurityOutcome = (typeof securityOutcomes)[number];
