export function listenForSignal() {
  const status = document.querySelector('[data-away-status]');
  const fuse = document.querySelector('[data-away-fuse]');
  const retrySeconds = Number(document.documentElement.getAttribute('data-retry-seconds')) || 5;
  let left = retrySeconds;
  let listening = false;

  function showWaiting() {
    if (status) status.textContent = (status.getAttribute('data-waiting') ?? '').replace('{s}', String(left));
  }

  function showListening() {
    if (status) status.textContent = status.getAttribute('data-listening') ?? '';
  }

  function rewindFuse() {
    for (const animation of fuse?.getAnimations?.() ?? []) animation.currentTime = 0;
  }

  async function listen() {
    if (listening) return;
    listening = true;
    showListening();
    const answered = await fetch(location.href, { method: 'HEAD', cache: 'no-store' }).then(
      (reply) => reply.status < 500,
      () => false,
    );
    if (answered) {
      location.reload();
      return;
    }
    listening = false;
    left = retrySeconds;
    rewindFuse();
    showWaiting();
  }

  setInterval(() => {
    if (listening) return;
    left -= 1;
    if (left <= 0) void listen();
    else showWaiting();
  }, 1000);
  document.querySelector('[data-away-now]')?.addEventListener('click', () => void listen());
  showWaiting();
}
