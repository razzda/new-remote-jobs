// Which of these websites run on Shopify? Run: node is-it-shopify.mjs shop-one.com shop-two.com
for (const site of process.argv.slice(2)) {
  try {
    const answer = await fetch(site.startsWith('http') ? site : `https://${site}`, { signal: AbortSignal.timeout(15000) });
    const page = await answer.text();
    const shopify = /cdn\.shopify\.com|\/cdn\/shop\//i.test(page);
    console.log(site, answer.ok ? (shopify ? 'Shopify' : 'something else') : `HTTP ${answer.status}`);
  } catch (error) {
    console.log(site, 'did not answer');
  }
}
