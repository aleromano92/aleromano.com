const DAY_MS = 24 * 60 * 60 * 1000;

const LIMITS = {
    rebootPendingDays: 3,
    packageListsStaleDays: 3,
    upgradablePackages: 30,
    certificateDaysLeft: 14,
};

const REPEAT_DAYS = {
    reboot: 1,
    'package-lists': 1,
    upgradable: 7,
    certificate: 1,
    release: 30,
};

const wholeDays = (milliseconds) => Math.floor(milliseconds / DAY_MS);

function countUpgradable(simulatedUpgrade) {
    return simulatedUpgrade.split('\n').filter((line) => line.startsWith('Inst ')).length;
}

function newReleaseName(releaseCheck) {
    const match = /New release '([^']+)' available/.exec(releaseCheck);
    return match ? match[1] : null;
}

function rebootFinding({ rebootRequiredSince }, now) {
    if (rebootRequiredSince === null) return [];
    const days = wholeDays(now - rebootRequiredSince);
    if (days < LIMITS.rebootPendingDays) return [];
    return [{ key: 'reboot', message: `A reboot has been pending for ${days} days. The automatic 03:30 reboot is not happening.` }];
}

function packageListsFinding({ packageListsRefreshedAt }, now) {
    if (packageListsRefreshedAt === null) {
        return [{ key: 'package-lists', message: 'apt has no record of refreshing its package lists. Automatic updates are not running.' }];
    }
    const days = wholeDays(now - packageListsRefreshedAt);
    if (days < LIMITS.packageListsStaleDays) return [];
    return [{ key: 'package-lists', message: `The package lists were last refreshed ${days} days ago. Automatic updates are not running.` }];
}

function upgradableFinding({ upgradablePackages }) {
    if (upgradablePackages < LIMITS.upgradablePackages) return [];
    return [{ key: 'upgradable', message: `${upgradablePackages} packages are waiting to be upgraded.` }];
}

function certificateFinding({ certificateExpiresAt }, now) {
    if (certificateExpiresAt === null) return [];
    const days = wholeDays(certificateExpiresAt - now);
    if (days >= LIMITS.certificateDaysLeft) return [];
    const when = days < 0 ? `expired ${-days} days ago` : `expires in ${days} days`;
    return [{ key: 'certificate', message: `The TLS certificate ${when}. Renewal is not working.` }];
}

function releaseFinding({ newRelease }) {
    if (newRelease === null) return [];
    return [{ key: 'release', message: `Ubuntu ${newRelease} is available. The release upgrade is a manual step.` }];
}

function driftFindings(facts, now) {
    return [
        ...rebootFinding(facts, now),
        ...packageListsFinding(facts, now),
        ...upgradableFinding(facts),
        ...certificateFinding(facts, now),
        ...releaseFinding(facts),
    ];
}

function dueFindings(findings, lastAlertAt, now) {
    return findings.filter(({ key }) => {
        const last = lastAlertAt.get(key);
        return last === undefined || now - last >= REPEAT_DAYS[key] * DAY_MS;
    });
}

module.exports = { countUpgradable, newReleaseName, driftFindings, dueFindings };
