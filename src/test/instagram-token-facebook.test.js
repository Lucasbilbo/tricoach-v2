import { it, expect } from 'vitest';
import { createRequire } from 'module';
const ig = createRequire(import.meta.url)('../../netlify/functions/instagram-publicar.js');
const resp = (ok, status, data) => ({ ok, status, json: async () => data });
it('token de Facebook: encuentra la cuenta vía me/accounts', async () => {
  const f = async (url) => {
    const u = String(url);
    if (u.includes('graph.instagram.com')) return resp(false, 400, { error: { message: 'Cannot parse access token' } });
    if (u.includes('/me/accounts')) return resp(true, 200, { data: [{ id: 'p1' }, { id: 'p2', instagram_business_account: { id: '1784', username: 'getricoach' } }] });
    return resp(true, 200, { id: '9', name: 'x' });
  };
  const c = await ig.descubrirCuenta(f, 't', {});
  expect(c).toEqual({ host: 'https://graph.facebook.com', userId: '1784', username: 'getricoach' });
});
