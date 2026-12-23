/**
 * The page's route as the code names it: `/people/[id]` for `/people/42`. What a person or a link
 * put in the address, such as an id or an invite, is left out.
 */
export function routeOf(
  pathname: string,
  params: Readonly<Record<string, string | string[] | undefined>>,
): string {
  const names = new Map(
    Object.entries(params).flatMap(([name, value]) =>
      [value ?? []].flat().map((part) => [decode(part), `[${name}]`]),
    ),
  );
  return pathname
    .split('/')
    .map((part) => names.get(decode(part)) ?? part)
    .join('/');
}

function decode(part: string): string {
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
}
