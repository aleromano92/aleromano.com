import net from 'node:net';
import { negotiatedGroup } from '../tls/negotiated-group.ts';
import { CLASSICAL_TLS_GROUP, HYBRID_SSH_KEX, HYBRID_TLS_GROUP, kexAlgorithms, type Observation, pqFailures, splitBanner } from './pq-check.ts';

const HOST = process.env.PQ_CHECK_HOST ?? 'aleromano.com';
const SSH_TIMEOUT_MS = 15_000;
const CLIENT_BANNER = 'SSH-2.0-aleromano_pq_check\r\n';

interface SshOffer {
  banner: string;
  algorithms: string[];
}

function sshOffer(host: string): Promise<SshOffer> {
  return new Promise((resolve) => {
    const socket = net.connect({ host, port: 22, timeout: SSH_TIMEOUT_MS });
    let received = Buffer.alloc(0);
    let greeted = false;
    const finish = (offer: SshOffer) => {
      socket.destroy();
      resolve(offer);
    };
    socket.on('data', (chunk: Buffer) => {
      received = Buffer.concat([received, chunk]);
      const greeting = splitBanner(received);
      if (greeting === undefined) return;
      if (!greeted) {
        greeted = true;
        socket.write(CLIENT_BANNER);
      }
      const algorithms = kexAlgorithms(greeting.rest);
      if (algorithms !== undefined) finish({ banner: greeting.banner, algorithms });
    });
    socket.once('timeout', () => finish({ banner: 'timeout', algorithms: [] }));
    socket.once('error', (error) => finish({ banner: `error: ${error.message}`, algorithms: [] }));
  });
}

async function observe(host: string): Promise<Observation> {
  const ssh = await sshOffer(host);
  return {
    tlsGroup: await negotiatedGroup({ host, port: 443, servername: host }, `${HYBRID_TLS_GROUP}:${CLASSICAL_TLS_GROUP}`),
    sshBanner: ssh.banner,
    sshKexAlgorithms: ssh.algorithms,
  };
}

const seen = await observe(HOST);
const failures = pqFailures(HOST, seen);
if (failures.length > 0) {
  console.error(`Post-quantum check failed:\n${failures.map((failure) => `  ${failure}`).join('\n')}`);
  process.exit(1);
}
console.log(`Post-quantum check passed: HTTPS on ${HOST} negotiates ${seen.tlsGroup}, and SSH (${seen.sshBanner}) offers ${HYBRID_SSH_KEX}.`);
