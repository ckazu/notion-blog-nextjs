// Google Tag Manager。本番の ckazu.dev でだけ動かし、確認用の URL の表示は数えない
const id = 'GTM-TG4HG4D';

export const gtmHead = `<script>
if (/(^|\\.)ckazu\\.dev$/.test(location.hostname)) {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  document.head.append(Object.assign(document.createElement('script'), { async: true, src: 'https://www.googletagmanager.com/gtm.js?id=${id}' }));
}
</script>`;

export const gtmBody = `<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${id}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>`;
