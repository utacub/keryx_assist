/** iPad o iPhone. L'iPad es presenta com un Mac, però amb pantalla tàctil. */
export const esApple = (): boolean => /iPhone|iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
