(() => {
  const link = document.querySelector('[data-account]');
  if (!link) return;
  const t = (zh, en) => document.documentElement.lang === 'en' ? en : zh;
  function update() {
    let connected = false;
    try {
      connected = !!localStorage.getItem('babuchan:access') &&
        Number(localStorage.getItem('babuchan:expires')) > Date.now();
    } catch {}
    const note = document.querySelector('[data-days]');
    if (note) {
      note.dataset.default ||= note.textContent;
      note.textContent = note.dataset.default;
      try {
        const today = new Date(Date.now() + 28800000).toISOString().slice(0, 10);
        const list = JSON.parse(localStorage.getItem('babuchan:guest-days:v1') || '[]');
        const used = new Set(list.filter(d => typeof d === 'string' && d.slice(0,7) === today.slice(0,7)));
        if (used.size && !connected) {
          const remaining = Math.max(0, 3 - used.size);
          note.textContent = used.has(today)
            ? remaining ? t(`今天不限次数，本月另有 ${remaining} 天免费。`, `Unlimited today. ${remaining} more free days this month.`)
            : t('今天是本月最后一个免费使用日，今天不限次数。','Today is your last free day this month. Use it as often as you like.')
            : remaining ? t(`本月还可免费用 ${remaining} 天，当天不限次数。`, `${remaining} free days left this month.`)
            : t('本月免费使用日已用完，下月恢复。', 'Free days renew next month.');
        }
      } catch {}
    }
    link.textContent = connected ? t('会员中心', 'Account') : t('登录','Sign in');
    link.href = connected ? 'https://babuchan-members.allangkang92.workers.dev/' :
      '/member/?start=1&back=' + encodeURIComponent(location.pathname + location.search + location.hash);
  }
  window.addEventListener('pageshow', update);
  window.addEventListener('storage', update);
  update();
})();
