// 存在資料庫裡的代號，和畫面上的說法。
export const WHYS = { broken: '打不開', wrong: '內容有錯', gate: '要登入或付費', unfit: '內容不適合', author: '我是作者，想修改或下架', other: '其他' };
export const REASONS = {
  login: '要登入才看得到內容', paid: '要付費才看得到內容', course: '主要是在賣課', farm: '內容農場', source: '醫療或投資內容沒寫來源',
  dead: '打不開', topic: '不是知識網站', owner: '作者不同意', other: '不適合收在這裡',
};
export const NOTE_MAX = 140, COMMENT_MAX = 100;
export const TAG_MAX = 12, SUBS_MAX = 4;
/** 瀏覽器程式會用標題字型寫出來的字。字型只打包用得到的字，少了會變成別的字型。 */
export const SPOKEN = ['找到 0123456789 個站', '沒有「」的站', '加進', '沒有新的站', '檢舉刪掉這則留言？'];
