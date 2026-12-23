// Loaded into the test server, which has a made-up PostHog key: answers in PostHog's place, so an
// error on the server never leaves this machine (R0-25). Prints each call it kept.
const realFetch = globalThis.fetch;

globalThis.fetch = (input, init) => {
  const url = String(input instanceof Request ? input.url : input);
  if (!URL.parse(url)?.hostname.endsWith('posthog.com')) return realFetch(input, init);
  console.warn(`Kept from PostHog: ${url}`);
  return Promise.resolve(Response.json({ status: 1 }));
};
