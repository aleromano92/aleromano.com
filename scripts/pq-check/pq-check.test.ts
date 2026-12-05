import { describe, it, expect } from 'vitest';
import { kexAlgorithms, type Observation, pqFailures, splitBanner } from './pq-check.ts';

const SSH_MSG_KEXINIT = 20;
const SSH_MSG_DISCONNECT = 1;

function packet(type: number, nameList: string, bytesToSend = Number.POSITIVE_INFINITY): Buffer {
  const names = Buffer.from(nameList, 'ascii');
  const length = Buffer.alloc(4);
  length.writeUInt32BE(names.length);
  const full = Buffer.concat([Buffer.alloc(4), Buffer.from([4, type]), Buffer.alloc(16, 7), length, names, Buffer.from('trailing-lists')]);
  return full.subarray(0, Math.min(full.length, bytesToSend));
}

const healthy: Observation = {
  tlsGroup: 'X25519MLKEM768',
  sshBanner: 'SSH-2.0-OpenSSH_10.2p1 Ubuntu-2ubuntu3.8',
  sshKexAlgorithms: ['mlkem768x25519-sha256', 'sntrup761x25519-sha512', 'curve25519-sha256'],
};

describe('splitBanner', () => {
  it('separates the identification line from the binary packet that follows', () => {
    const greeting = splitBanner(Buffer.concat([Buffer.from('SSH-2.0-OpenSSH_10.2p1 Ubuntu-2ubuntu3.8\r\n'), Buffer.from([0, 1, 2])]));
    expect(greeting?.banner).toBe('SSH-2.0-OpenSSH_10.2p1 Ubuntu-2ubuntu3.8');
    expect([...(greeting?.rest ?? [])]).toEqual([0, 1, 2]);
  });

  it('waits for a complete line', () => {
    expect(splitBanner(Buffer.from('SSH-2.0-Open'))).toBeUndefined();
  });
});

describe('kexAlgorithms', () => {
  it('reads the key exchange name-list of a KEXINIT packet', () => {
    expect(kexAlgorithms(packet(SSH_MSG_KEXINIT, 'mlkem768x25519-sha256,curve25519-sha256'))).toEqual([
      'mlkem768x25519-sha256',
      'curve25519-sha256',
    ]);
  });

  it('waits when the packet header has not fully arrived', () => {
    expect(kexAlgorithms(packet(SSH_MSG_KEXINIT, 'curve25519-sha256', 20))).toBeUndefined();
  });

  it('waits when the name-list is cut short', () => {
    expect(kexAlgorithms(packet(SSH_MSG_KEXINIT, 'mlkem768x25519-sha256,curve25519-sha256', 40))).toBeUndefined();
  });

  it('reads no algorithms from a packet that is not a KEXINIT', () => {
    expect(kexAlgorithms(packet(SSH_MSG_DISCONNECT, 'curve25519-sha256'))).toEqual([]);
  });
});

describe('pqFailures', () => {
  it('passes when HTTPS negotiates the hybrid and SSH offers it', () => {
    expect(pqFailures('aleromano.com', healthy)).toEqual([]);
  });

  it('fails when HTTPS falls back to a classical group', () => {
    expect(pqFailures('aleromano.com', { ...healthy, tlsGroup: 'X25519' })).toEqual([
      'HTTPS on aleromano.com: a client offering X25519MLKEM768 first negotiated X25519',
    ]);
  });

  it('fails when SSH offers only classical and non-NIST exchanges, and lists them', () => {
    const sshKexAlgorithms = ['sntrup761x25519-sha512@openssh.com', 'curve25519-sha256'];
    expect(pqFailures('aleromano.com', { ...healthy, sshBanner: 'SSH-2.0-OpenSSH_9.6p1', sshKexAlgorithms })).toEqual([
      'SSH on aleromano.com (SSH-2.0-OpenSSH_9.6p1) does not offer mlkem768x25519-sha256; it offers sntrup761x25519-sha512@openssh.com, curve25519-sha256',
    ]);
  });

  it('fails clearly when SSH could not be read at all', () => {
    expect(pqFailures('aleromano.com', { ...healthy, sshBanner: '', sshKexAlgorithms: [] })).toEqual([
      'SSH on aleromano.com (no banner) does not offer mlkem768x25519-sha256; it offers nothing readable',
    ]);
  });
});
