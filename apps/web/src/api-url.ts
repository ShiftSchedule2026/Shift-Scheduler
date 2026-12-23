/** Where the API is. Next.js writes it into the browser's code at build time, so it is public. */
export const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';
