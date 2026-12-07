import tls from 'node:tls';

export interface TlsTarget {
  host: string;
  port: number;
  servername: string;
  ca?: string;
}

export function negotiatedGroup(target: TlsTarget, offer: string): Promise<string> {
  return new Promise((resolve) => {
    const socket = tls.connect({ ...target, ecdhCurve: offer, minVersion: 'TLSv1.3' });
    socket.once('secureConnect', () => {
      const key = socket.getEphemeralKeyInfo() as { name?: string } | null;
      socket.destroy();
      resolve(key?.name ?? 'an unnamed group');
    });
    socket.once('error', (error) => resolve(`error: ${error.message}`));
  });
}
