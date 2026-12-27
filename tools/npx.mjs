// 執行 npx 的指令和開頭的參數。Windows 的 npx 是 .cmd，execFile / spawn 叫不動；直接用 node 跑它的 js，參數也不用另外加引號。
import path from 'node:path';

export const NPX = process.platform === 'win32' ? [process.execPath, path.join(path.dirname(process.execPath), 'node_modules/npm/bin/npx-cli.js')] : ['npx'];
