// 收錄的站，一個網址一筆。欄位的意思在 docs/superpowers/specs/2026-12-26-knowtopia-hub-design.md。
// id 上線後不改（書籤靠它）。下架時加 off: true，資料留著。事實要打開網站確認過才寫。
// crop 是封面在 1280×720 畫面上切哪一塊：[左, 上, 寬]，高由比例算。wide 16:10 給電腦，tall 4:5 給手機。要認得出是哪個站。
export const SITES = [
  {
    id: 'usanp', name: '走進美國國家公園', url: 'https://knowtopia.csiesheep.com/usanp/', oldUrls: ['https://usanp.csiesheep.com/'],
    line: '64 座國家公園的 3D 地圖，可以開車、騎車、健行。',
    can: ['沿著真實的公路和步道，走進優勝美地、黃石、大峽谷', '看 755 個景點與野生動物的介紹', '用公園、路線或景點名稱搜尋'],
    tags: ['旅遊', '美國'], aliases: ['usanp', 'national park', '地圖'], author: '小羊', mine: true,
    forms: ['互動'], langs: ['中文', '英文'], mobile: true, cost: '免費，不用登入', added: '2026-12-26',
    crop: { wide: [216, 188, 836], tall: [236, 188, 420] }, // 量的是它的分享圖 img/og.jpg
  },
  {
    id: 'fortune', name: '四家合參', url: 'https://knowtopia.csiesheep.com/fortune/', oldUrls: ['https://games.csiesheep.com/fortune/'],
    line: '輸入一次生日，八字、紫微、一掌經、星盤合成一份命書。',
    can: ['看個性、工作、感情等十個面向，每段都附來源', '打開四張完整的命盤', '不知道出生時間也能看'],
    tags: ['算命'], aliases: ['紫微斗數', '星座', '命理'], author: '小羊', mine: true, note: '僅供娛樂參考。生日不會傳出去。',
    forms: ['互動'], langs: ['中文'], mobile: true, cost: '免費，不用登入', added: '2026-12-26',
    crop: { wide: [560, 30, 720], tall: [650, 60, 432] },
  },
  {
    id: '3dwiki', name: '知識百科', url: 'https://knowtopia.csiesheep.com/3dwiki/', oldUrls: ['https://3dwiki.csiesheep.com/'],
    line: '每一樣東西都有 3D 模型，可以剖開、拆解、動手操作。',
    can: ['轉動、剖開模型，看門鎖、引擎、心臟怎麼動', '逛 23 個展館，從元素、木榫到太空', '許願想看的東西，或上傳自己做的展品'],
    tags: ['科普'], aliases: ['3dwiki', '3D 模型', '科學'], author: '小羊', mine: true,
    forms: ['互動'], langs: ['中文'], mobile: true, cost: '免費，不用登入', added: '2026-12-26',
    crop: { wide: [600, 0, 616], tall: [840, 40, 340] },
  },
  {
    id: 'vowel-forest', name: '母音森林', url: 'https://vowel-forest-oscar.royalmatch64.chatgpt.site/?v=animation',
    oldUrls: ['https://vowel-forest-oscar.royalmatch64.chatgpt.site/'],
    line: '聽英文、補字母，用小遊戲複習母音。',
    can: ['聽聲音，找出對的母音', '練短母音、長母音，還有 oo、ar、oi 這些組合', '一次玩一小關，沒有倒數，也不扣分'],
    tags: ['英文'], aliases: ['vowel forest', '發音', '自然發音', 'phonics'],
    forms: ['互動'], langs: ['中文'], mobile: true, cost: '免費，不用登入', added: '2026-12-26',
    crop: { wide: [350, 85, 580], tall: [745, 85, 152] },
  },
  {
    id: 'stroke-dino', name: '恐龍筆順闖關', url: 'https://vowel-forest-oscar.royalmatch64.chatgpt.site/chinese/strokes/?lesson=1',
    oldUrls: ['https://vowel-forest-oscar.royalmatch64.chatgpt.site/chinese/strokes/'],
    line: '課本第 1 到 6 課的 74 個生字，一筆一筆跟著寫。',
    can: ['沿著虛線寫，練起點和方向', '看筆順示範，或把路線藏起來自己寫', '選課次和生字，都附注音'],
    tags: ['中文'], aliases: ['國字恐龍島', '寫字', '生字', '國語'],
    forms: ['互動'], langs: ['中文'], mobile: true, cost: '免費，不用登入', added: '2026-12-26',
    crop: { wide: [388, 288, 505], tall: [499, 300, 234] }, // 按「看筆順」、寫到第三筆的畫面
  },
  {
    id: 'little-poet', name: '小詩人唐詩樂園', url: 'https://little-poet-family-garden.hanjun88.chatgpt.site/',
    line: '帶孩子讀唐詩，每個孩子記自己的進度。',
    can: ['從〈春曉〉、〈相思〉、〈靜夜思〉開始，一首一首讀', '顯示注音', '記下每個孩子背熟了哪些'],
    tags: ['中文', '唐詩'], aliases: ['背詩', '詩詞', '親子'], note: '第一次打開要輸入孩子的名字。名字和進度存在那台裝置的瀏覽器裡。',
    forms: ['互動'], langs: ['中文'], mobile: true, cost: '免費，不用登入', added: '2026-12-26',
    crop: { wide: [112, 8, 428], tall: [104, 10, 200] },
  },
];
