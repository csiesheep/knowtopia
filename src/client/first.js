// 畫面出來之前執行：放在 <head> 先照設定換樣子，放在島的後面先照順序排好，才不會先閃一下原本的。要保持很小。
import { apply } from './look.js';
import { sort } from './order.js';

apply(); sort();
