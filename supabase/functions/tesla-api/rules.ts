export function validBudget(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 5 && value <= 2000 && Math.abs(value * 100 - Math.round(value * 100)) < 0.000001;
}
export function ownedAccount(id: string, accounts: { account_id: string; currency?: string | null }[]) {
  return accounts.find(a => a.account_id.replace(/^act_/, '') === id.replace(/^act_/, ''));
}
export function publicWebhookUrl(value: string): URL {
  const url = new URL(value);
  // Domain names only, resolved and checked again on delivery. No redirects allowed.
  if (url.protocol !== 'https:' || url.username || url.password || url.port || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(url.hostname) || /(^|\.)(localhost|local|internal|test|invalid)$/.test(url.hostname)) throw new Error('Use uma URL HTTPS pública.');
  return url;
}
export function privateIp(ip: string): boolean {
  if (ip.includes(':')) return true; // fail closed for IPv6
  const [a,b] = ip.split('.').map(Number);
  return a === 0 || a === 10 || a === 127 || a >= 224 || (a===169 && b===254) || (a===172 && b>=16 && b<=31) || (a===192 && (b===168 || b===0)) || (a===100 && b>=64 && b<=127) || (a===198 && (b===18 || b===19));
}
