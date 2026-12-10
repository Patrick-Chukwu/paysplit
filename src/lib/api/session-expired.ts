/**
 * Response header the proxy sets when a request needed the session and the
 * session is missing or the API rejected it. The browser client signs the user
 * out only on this header, because the API also answers 401 for ordinary
 * failures such as a wrong verification code.
 */
export const SESSION_EXPIRED_HEADER = "x-session-expired";
