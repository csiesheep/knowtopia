// 測試用：自己當 Access，簽登入證明。
const RSA = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
const b64 = (b) => Buffer.from(b).toString('base64url');
export const AUD = 'aud-1', TEAM = 'https://team.example', EMAIL = 'owner@example.com';
export async function signer(kid = 'k1') {
  const pair = await crypto.subtle.generateKey({ ...RSA, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) }, true, ['sign', 'verify']);
  const jwk = { ...(await crypto.subtle.exportKey('jwk', pair.publicKey)), kid };
  const sign = async (claims = {}, head = {}) => {
    const s = Math.floor(Date.now() / 1000);
    const body = `${b64(JSON.stringify({ alg: 'RS256', kid, ...head }))}.${b64(JSON.stringify({ aud: [AUD], iss: TEAM, email: EMAIL, exp: s + 600, nbf: s - 10, ...claims }))}`;
    return `${body}.${b64(await crypto.subtle.sign(RSA, pair.privateKey, new TextEncoder().encode(body)))}`;
  };
  return { jwk, sign };
}
