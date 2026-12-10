const LONGEST_ADDRESS = 96;
const CONTROL_CHARACTERS = /\p{Cc}/gu;

function decoded(pathname: string): string {
  try {
    return decodeURIComponent(pathname);
  } catch {
    return pathname;
  }
}

export function requestedAddress(url: string | URL): string {
  const pathname = decoded(new URL(url).pathname).replace(CONTROL_CHARACTERS, '');
  const characters = [...pathname];
  if (characters.length <= LONGEST_ADDRESS) return pathname;
  return `${characters.slice(0, LONGEST_ADDRESS - 1).join('')}…`;
}
