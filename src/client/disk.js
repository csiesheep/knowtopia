// localStorage 可能被關掉（無痕、封鎖 cookie）；那時只留在記憶體裡，頁面照常。key 都加 knowtopia.，同網域還有別的站。
const memory = {};
export function get(key) {
  try { return localStorage.getItem('knowtopia.' + key); } catch { return memory[key] ?? null; }
}
export function put(key, value) {
  memory[key] = value;
  try { localStorage.setItem('knowtopia.' + key, value); } catch { /* 用記憶體的 */ }
}
