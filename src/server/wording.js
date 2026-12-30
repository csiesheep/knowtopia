// 留言送出就公開，所以先擋掉不該出現的：聯絡方式（網址、email、電話、帳號）和難聽的話。小朋友會看也會寫。
// 擋不完，擋不到的靠檢舉。寧可放過也不要誤擋：「樹幹」「三小時」「最靠北邊」「圓周率 3.14159265」都是學習網站常見的話，例子在 tests/comments.test.js。

const TLD = 'com|net|org|tw|cc|io|app|dev|me|gg|ly|xyz|site|top|info|edu|gov|cn|jp|hk|link|shop|online|club|vip|live|tv|page|ai';
const CONTACT = [
  /https?:|www\./i, new RegExp(`[a-zA-Z0-9-]{2,}\\.(${TLD})(?![a-zA-Z])`), /[a-z0-9-]{2,}\s?\.\s?com(?![a-z])/i, /(點|dot)\s*(com|net|tw)(?![a-z])/i, /(?<![a-z])[mt]\.me(?![a-z])/i,
  /\S@\S|@[a-z0-9_.]{3,}/i, /(?<![\d.])(\+?886|0)[2-9]\d{7,}/, /零九[零〇一二三四五六七八九]{8}/,
  /(加|我的|私訊|搜尋?)\s*(我的?|你的?)?\s*(line|ig|微信|wechat|discord|dc|抖音|telegram)(?![a-z])/i, /(加|我的)(我的?|你的?)?賴(?!床|皮)/, /(?<![a-z])(line|ig|dc|wechat|discord)\s*(id|帳號|[:是])/i,
];
// 空白和 . * _ - ~ 這類拿來躲的符號先拿掉再看
const RUDE = [
  /(?<![樹能骨主枝軀才若精])幹[你妳他她恁拎您爆死]/, /[操肏草][你妳他尼泥]([媽妈馬马]|全家)/, /你[媽妈]的|他[媽妈]的(?!手|話|书|書)|(^|[,。!、?])[媽妈]的/, /[雞鷄鸡機][掰巴](?!士)/, /靠北(?!邊|边|方|部|側|極|海|京|回|歐|美|投|車|半|岸|近|緯|走|的|,)/, /靠腰/, /衝三小|[啥殺]小(?=$|[,。!?啦喔])/,
  /白[痴癡]|智障|腦殘|脑残|弱智|低能兒|傻[逼屄]|煞笔|[臥卧]槽|草泥[馬马]|尼[瑪玛]的/, /(?<!過)去死(?!亡)/, /(?<!貴)賤[人貨種]|贱[人货]|婊子|妓女|王八蛋/, /做愛|色情|[打約约]炮|援交|裸照|口交|巨乳|女優/, /ㄍㄋㄋ|ㄐㄅ/,
];
const RUDE_EN = /\b(f+u+c+k+\w*|motherf\w*|shit+y?|bullshit|bitch\w*|ass+holes?|cunts?|dickheads?|puss(y|ies)|porno?|nigg\w+|fag+ots?|cnm|nmsl|wtf|stfu)\b/i;

/** 有不能公開的東西就說是哪一種：contact 聯絡方式、rude 難聽的話；沒有是 null。 */
export function problem(text) {
  const t = text.normalize('NFKC'), joined = t.replace(/(\d)[\s()-]+(?=\d)/g, '$1'); // 02 (1234) 5678 → 0212345678
  if (CONTACT.some((r) => r.test(t) || r.test(joined))) return 'contact';
  const tight = t.replace(/[\s.*_~|/+=-]/g, '');
  return RUDE.some((r) => r.test(tight)) || RUDE_EN.test(t) ? 'rude' : null;
}

/** 整理成一段：看不見的空白字、疊太多的符號都拿掉。 */
export const tidy = (s) => s.replace(/[\u115f\u1160\u2800\u3164\uffa0]/g, '').replace(/(\p{M}{2})\p{M}+/gu, '$1').replace(/\s+/g, ' ').trim();
