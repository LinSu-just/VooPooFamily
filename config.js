/* Только публичные параметры. Никогда не помещайте сюда токен бота или ключи API. */
window.VPF_CONFIG = Object.freeze({
  apiBase: location.pathname.startsWith('/hub/') ? '/hub' : '', // optional HTTPS preview API, without trailing slash
  profileApi: 'https://bot-voporsaa.onrender.com/hub', // isolated, read-only snapshot API
  authEnabled: true, // only signed Telegram initData; server restricts access to two testers
  sheetId: '1MudKA6z5i5FjVs3tUEpEoR8tv4zz_M9yv4LMLkIQ6RA', // опубликованный ID из старого сайта
  sheetEnabled: true,
  sheetGid: 0, // LinSu: опубликованная сводка
  refreshMs: 2 * 60 * 1000, // проверка публикации при активной вкладке
  channelUrl: 'https://t.me/VooPooRUS_BS',
  botUrl: 'https://t.me/VooPooRUS_bot',
  oldAssets: 'https://linsu-just.github.io/VooPooRUS/assets/vpf/',
  brawlerCatalog: 'https://api.brawlapi.com/v1/brawlers', // released roster, automatically updated
  brawlerCdn: 'https://cdn.brawlify.com/brawlers/',
  clubCount: 10,
  demoEnabled: false // реальные кошельки и кодовые слова требуют авторизации; тренировочные игры остаются
});
