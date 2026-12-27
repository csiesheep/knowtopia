// localStorage 可能被關掉（無痕、封鎖 cookie）或滿了；那時只留在記憶體裡，頁面照常。key 都加 knowtopia.，同網域還有別的站。
const memory = {}, stuck = new Set(); // stuck：寫不進去的 key，改讀記憶體的
export function get(key) {
  if (stuck.has(key)) return memory[key];
  try { return localStorage.getItem('knowtopia.' + key); } catch { return memory[key] ?? null; }
}
export function put(key, value) {
  memory[key] = value;
  try { localStorage.setItem('knowtopia.' + key, value); stuck.delete(key); } catch { stuck.add(key); }
}
