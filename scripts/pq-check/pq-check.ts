export const HYBRID_TLS_GROUP = 'X25519MLKEM768';
export const CLASSICAL_TLS_GROUP = 'X25519';
export const HYBRID_SSH_KEX = 'mlkem768x25519-sha256';

const SSH_MSG_KEXINIT = 20;
const PACKET_TYPE_OFFSET = 5;
const NAME_LIST_LENGTH_OFFSET = 22;
const NAME_LIST_OFFSET = 26;

export interface SshGreeting {
  banner: string;
  rest: Buffer;
}

export interface Observation {
  tlsGroup: string;
  sshBanner: string;
  sshKexAlgorithms: readonly string[];
}

export function splitBanner(received: Buffer): SshGreeting | undefined {
  const lineEnd = received.indexOf('\n');
  if (lineEnd === -1) return undefined;
  return { banner: received.subarray(0, lineEnd).toString('ascii').trim(), rest: received.subarray(lineEnd + 1) };
}

export function kexAlgorithms(packet: Buffer): string[] | undefined {
  if (packet.length < NAME_LIST_OFFSET) return undefined;
  if (packet[PACKET_TYPE_OFFSET] !== SSH_MSG_KEXINIT) return [];
  const end = NAME_LIST_OFFSET + packet.readUInt32BE(NAME_LIST_LENGTH_OFFSET);
  if (packet.length < end) return undefined;
  return packet.subarray(NAME_LIST_OFFSET, end).toString('ascii').split(',');
}

export function pqFailures(host: string, seen: Observation): string[] {
  const failures: string[] = [];
  if (seen.tlsGroup !== HYBRID_TLS_GROUP) {
    failures.push(`HTTPS on ${host}: a client offering ${HYBRID_TLS_GROUP} first negotiated ${seen.tlsGroup}`);
  }
  if (!seen.sshKexAlgorithms.includes(HYBRID_SSH_KEX)) {
    const offered = seen.sshKexAlgorithms.join(', ') || 'nothing readable';
    failures.push(`SSH on ${host} (${seen.sshBanner || 'no banner'}) does not offer ${HYBRID_SSH_KEX}; it offers ${offered}`);
  }
  return failures;
}
