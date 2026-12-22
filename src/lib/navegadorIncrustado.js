// Navegadores dentro de otra app (Instagram, Facebook, TikTok…): Google bloquea ahí su login (disallowed_useragent).
// Pura. Se usa para ofrecer primero la entrada con email.
export function esNavegadorIncrustado(ua = '') {
  return /Instagram|FBAN|FBAV|FB_IAB|musical_ly|BytedanceWebview|TikTok|Line\/|LinkedInApp|Snapchat|Pinterest\/|; wv\)/i.test(ua)
}
