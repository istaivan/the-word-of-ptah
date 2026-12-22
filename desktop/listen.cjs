// Outbound "listen" links: only http(s) pages on the five streaming services.
const policy = require('./listen-policy.json');
function listenSafe(raw) {
  try {
    const u = new URL(String(raw));
    if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password) return null;
    if (!policy.hosts.includes(u.hostname)) return null;
    return u.href;
  } catch (_) { return null; }
}
module.exports = { listenSafe, policy };
