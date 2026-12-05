import { describe, it, expect } from 'vitest';
import drift from './drift.js';

const { countUpgradable, driftFindings, dueFindings, newReleaseName } = drift;

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.parse('2026-12-06T12:00:00Z');

const healthy = {
  rebootRequiredSince: null,
  packageListsRefreshedAt: NOW - 3 * 60 * 60 * 1000,
  upgradablePackages: 0,
  certificateExpiresAt: NOW + 51 * DAY,
  newRelease: null,
};

function keys(findings: { key: string }[]): string[] {
  return findings.map(({ key }) => key);
}

describe('countUpgradable', () => {
  it('counts the packages a simulated upgrade would install', () => {
    const output = [
      'Reading package lists...',
      'The following packages will be upgraded:',
      '  nftables qemu-guest-agent',
      'Inst nftables [1.0.9-1build1] (1.0.9-1ubuntu0.2 Ubuntu:26.04/resolute-updates [amd64])',
      'Inst qemu-guest-agent [1:8.2.2] (1:8.2.3 Ubuntu:26.04/resolute-updates [amd64])',
      'Conf nftables (1.0.9-1ubuntu0.2 Ubuntu:26.04/resolute-updates [amd64])',
    ].join('\n');
    expect(countUpgradable(output)).toBe(2);
  });

  it('counts nothing when everything is current or the command printed nothing', () => {
    expect(countUpgradable('Reading package lists...\n0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.\n')).toBe(0);
    expect(countUpgradable('')).toBe(0);
  });
});

describe('newReleaseName', () => {
  it('reads the release the upgrader offers', () => {
    expect(newReleaseName("Checking for a new Ubuntu release\nNew release '28.04.1 LTS' available.\nRun 'do-release-upgrade' to upgrade to it.\n")).toBe('28.04.1 LTS');
  });

  it('reads nothing when no release is offered', () => {
    expect(newReleaseName('Checking for a new Ubuntu release\nThere is no development version of an LTS available.\n')).toBeNull();
  });
});

describe('driftFindings', () => {
  it('finds nothing on a server that keeps itself current', () => {
    expect(driftFindings(healthy, NOW)).toEqual([]);
  });

  it('gives the nightly reboot three days before calling a pending reboot drift', () => {
    expect(driftFindings({ ...healthy, rebootRequiredSince: NOW - 2 * DAY }, NOW)).toEqual([]);
    expect(driftFindings({ ...healthy, rebootRequiredSince: NOW - 3 * DAY }, NOW)).toEqual([
      { key: 'reboot', message: 'A reboot has been pending for 3 days. The automatic 03:30 reboot is not happening.' },
    ]);
  });

  it('reports package lists that stopped refreshing, or never did', () => {
    expect(keys(driftFindings({ ...healthy, packageListsRefreshedAt: NOW - 2 * DAY }, NOW))).toEqual([]);
    expect(driftFindings({ ...healthy, packageListsRefreshedAt: NOW - 5 * DAY }, NOW)[0].message).toBe(
      'The package lists were last refreshed 5 days ago. Automatic updates are not running.',
    );
    expect(keys(driftFindings({ ...healthy, packageListsRefreshedAt: null }, NOW))).toEqual(['package-lists']);
  });

  it('reports upgrades once thirty of them pile up', () => {
    expect(driftFindings({ ...healthy, upgradablePackages: 29 }, NOW)).toEqual([]);
    expect(driftFindings({ ...healthy, upgradablePackages: 83 }, NOW)).toEqual([
      { key: 'upgradable', message: '83 packages are waiting to be upgraded.' },
    ]);
  });

  it('reports a certificate with under two weeks left, and one already expired', () => {
    expect(driftFindings({ ...healthy, certificateExpiresAt: NOW + 14 * DAY }, NOW)).toEqual([]);
    expect(driftFindings({ ...healthy, certificateExpiresAt: NOW + 13 * DAY + 60_000 }, NOW)[0].message).toBe(
      'The TLS certificate expires in 13 days. Renewal is not working.',
    );
    expect(driftFindings({ ...healthy, certificateExpiresAt: NOW - 2 * DAY }, NOW)[0].message).toBe(
      'The TLS certificate expired 2 days ago. Renewal is not working.',
    );
  });

  it('says nothing about a certificate it could not read', () => {
    expect(driftFindings({ ...healthy, certificateExpiresAt: null }, NOW)).toEqual([]);
  });

  it('reports a new Ubuntu release', () => {
    expect(driftFindings({ ...healthy, newRelease: '28.04.1 LTS' }, NOW)).toEqual([
      { key: 'release', message: 'Ubuntu 28.04.1 LTS is available. The release upgrade is a manual step.' },
    ]);
  });

  it('reports everything that drifted, in one list', () => {
    const neglected = {
      rebootRequiredSince: NOW - 410 * DAY,
      packageListsRefreshedAt: NOW - 9 * DAY,
      upgradablePackages: 83,
      certificateExpiresAt: NOW + 3 * DAY,
      newRelease: '26.04.1 LTS',
    };
    expect(keys(driftFindings(neglected, NOW))).toEqual(['reboot', 'package-lists', 'upgradable', 'certificate', 'release']);
  });
});

describe('dueFindings', () => {
  const findings = [
    { key: 'reboot', message: 'reboot' },
    { key: 'upgradable', message: 'upgradable' },
    { key: 'release', message: 'release' },
  ];

  it('lets every finding through the first time', () => {
    expect(keys(dueFindings(findings, new Map(), NOW))).toEqual(['reboot', 'upgradable', 'release']);
  });

  it('repeats urgent findings daily, piled-up upgrades weekly and a new release monthly', () => {
    const allSentTwoDaysAgo = new Map(findings.map(({ key }) => [key, NOW - 2 * DAY]));
    expect(keys(dueFindings(findings, allSentTwoDaysAgo, NOW))).toEqual(['reboot']);

    const allSentEightDaysAgo = new Map(findings.map(({ key }) => [key, NOW - 8 * DAY]));
    expect(keys(dueFindings(findings, allSentEightDaysAgo, NOW))).toEqual(['reboot', 'upgradable']);

    const allSentLastMonth = new Map(findings.map(({ key }) => [key, NOW - 31 * DAY]));
    expect(keys(dueFindings(findings, allSentLastMonth, NOW))).toEqual(['reboot', 'upgradable', 'release']);
  });

  it('holds back a finding reported earlier today', () => {
    expect(dueFindings(findings, new Map(findings.map(({ key }) => [key, NOW - 60_000])), NOW)).toEqual([]);
  });
});
