// 收錄的站，一個網址一筆。欄位的檢查在 src/shared/data.js。
// id 上線後不改（書籤靠它）。下架時加 off: true，資料留著。事實要打開網站確認過才寫。
// key 是別人會搜的說法，接在站名後面當網頁標題。more 是介紹頁的兩段話。start 是這個站裡面值得先看的頁：[名字, 網址]，網址從 url 算起。
// 改了介紹就寫 updated，搜尋引擎才知道要重看。
// crop 是封面在 1280×720 畫面上切哪一塊：[左, 上, 寬]，高由比例算。wide 16:10 給電腦，tall 4:5 給手機。要認得出是哪個站。
export const SITES = [
  {
    id: 'crispy-english', name: '單字與文法大冒險', url: 'https://vanessa01210.github.io/crispyyyyytutor/english/',
    line: '跟著小貓麻吉讀 36 集英文故事，學單字和文法。',
    can: ['點單字和句子，聽英文怎麼唸', '用拼字、造句的小遊戲收集星星', '忘記規則時，查每一課的文法重點'],
    key: '國小英文單字、文法和故事',
    more: [
      '小貓麻吉搬到脆餅街，認識了新朋友。故事分成兩冊，一共 36 集，每集先認識幾個單字，再讀一小篇故事，最後學一個文法重點。適合國小三到六年級。',
      '從 am、is、are 開始，一課學一點，每課有六種小遊戲可以練習。故事、插圖和題目都是酥酥老師自己做的。',
    ],
    start: [['第 1 課 脆餅街來了一隻貓', '#u1'], ['第二冊第 1 課', '#u101'], ['各課文法重點', '#focus']],
    tags: ['英文'], aliases: ['酥酥老師', 'crispyyyyytutor', '文法', '單字', '英文故事'], author: '酥酥老師', note: '每課的「會員練習區」要登入，只給老師的家教學生和會員用。故事和其他遊戲不用登入。',
    forms: ['互動'], langs: ['中文'], mobile: true, cost: '免費，不用登入', added: '2026-12-27',
    crop: { wide: [262, 90, 740], tall: [770, 190, 215] },
  },
  {
    id: 'strength-atlas', name: '運動科學教室', url: 'https://dheatlas.com/',
    line: '看懂重訓動作，用 3D 人體圖找到練的是哪塊肌肉。',
    can: ['用部位和器材找 187 個重訓動作，看示範動畫', '轉動 3D 人體圖，看 113 處肌肉連到哪裡', '套用現成的每週課表，記下練了多少'],
    key: '重訓動作示範和 3D 肌肉圖',
    more: [
      '收了 187 個重訓動作，啞鈴、槓鈴、器械和徒手的都有。選一個部位，就能看動作怎麼做、練到哪些肌肉。3D 人體圖可以轉著看，每塊肌肉從哪裡連到哪裡都標出來。',
      '不知道怎麼排，可以從新手 3 天或居家啞鈴 4 天的課表開始。練完還有各部位的放鬆和伸展步驟。',
    ],
    start: [['搜尋運動', '?view=finder'], ['3D 人體圖：胸大肌', '?view=anatomy&id=pectoralis_major'], ['每週課表', '?view=schedule'], ['放鬆恢復', '?view=recovery']],
    tags: ['運動'], aliases: ['Strength Atlas', 'dheatlas', '健身', '重訓', '肌肉', '解剖'], note: '網站裡的「不適排查」是自我觀察，不是看病。身體不舒服請找醫生。',
    forms: ['互動', '圖解'], langs: ['中文', '英文', '日文', '韓文'], mobile: true, cost: '免費，不用登入', added: '2026-12-27',
    crop: { wide: [206, 72, 470], tall: [308, 72, 270] },
  },
  {
    id: 'usanp', name: '走進美國國家公園', url: 'https://knowtopia.csiesheep.com/usanp/', oldUrls: ['https://usanp.csiesheep.com/'],
    line: '64 座國家公園的 3D 地圖，可以開車、騎車、健行。',
    can: ['沿著真實的公路和步道，走進優勝美地、黃石、大峽谷', '看 755 個景點與野生動物的介紹', '用公園、路線或景點名稱搜尋'],
    key: '64 座國家公園的 3D 地圖',
    more: [
      '美國的 64 座國家公園，每一座都有自己的 3D 地圖。山和峽谷照真實的地形和空照圖做成，可以順著真實的公路開車、騎車，也可以走步道。',
      '每座公園還有一頁介紹，寫著它怎麼來的、有哪些景點和動物。出發前先逛一次，或在家看看黃石和大峽谷都可以。',
    ],
    start: [['黃石', 'parks/yellowstone/'], ['優勝美地', 'parks/yosemite/'], ['大峽谷', 'parks/grand-canyon/'], ['錫安', 'parks/zion/'], ['冰河', 'parks/glacier/'], ['夏威夷火山', 'parks/hawaii-volcanoes/'], ['全部 64 座', 'parks/']],
    tags: ['旅遊', '美國'], aliases: ['usanp', 'national park', '地圖'], author: '小羊', mine: true,
    forms: ['互動'], langs: ['中文', '英文'], mobile: true, cost: '免費，不用登入', added: '2026-12-26', updated: '2026-12-27',
    crop: { wide: [216, 188, 836], tall: [236, 188, 420] }, // 量的是它的分享圖 img/og.jpg
  },
  {
    id: 'fortune', name: '四家合參', url: 'https://knowtopia.csiesheep.com/fortune/', oldUrls: ['https://games.csiesheep.com/fortune/'],
    line: '輸入一次生日，八字、紫微、一掌經、星盤合成一份命書。',
    can: ['看個性、工作、感情等十個面向，每段都附來源', '打開四張完整的命盤', '不知道出生時間也能看'],
    key: '免費的八字、紫微斗數、星盤、一掌經',
    more: [
      '填一次生日，就能同時看八字、紫微斗數、達摩一掌經和西洋星盤，不用一個一個網站去排。四張命盤的重點合成一份命書，每一段都寫著是從哪張命盤來的。',
      '國曆、農曆生日都可以填。不知道出生時間也能看，命書會寫明少了哪些部分。',
    ],
    tags: ['算命'], aliases: ['紫微斗數', '星座', '命理'], author: '小羊', mine: true, note: '僅供娛樂參考。生日不會傳出去。',
    forms: ['互動'], langs: ['中文'], mobile: true, cost: '免費，不用登入', added: '2026-12-26', updated: '2026-12-27',
    crop: { wide: [560, 30, 720], tall: [650, 60, 432] },
  },
  {
    id: '3dwiki', name: '知識百科', url: 'https://knowtopia.csiesheep.com/3dwiki/', oldUrls: ['https://3dwiki.csiesheep.com/'],
    line: '每一樣東西都有 3D 模型，可以剖開、拆解、動手操作。',
    can: ['轉動、剖開模型，看門鎖、引擎、心臟怎麼動', '逛 23 個展館，從元素、木榫到太空', '許願想看的東西，或上傳自己做的展品'],
    key: '可以拆開來看的 3D 科普模型',
    more: [
      '1000 件 3D 模型分在 23 個館，有交通工具、人體、太空、動物與植物、電子產品，也有台灣館。每一件都能轉動、打開，動手試試看會發生什麼事。',
      '踩油門，看活塞怎麼動；調心跳，看瓣膜開關；拖動月亮，看它為什麼有圓缺。旁邊有文字說明原理。',
    ],
    start: [['汽車引擎', 'car-engine'], ['心臟', 'heart'], ['月相', 'moon-phases'], ['火山', 'volcano'], ['暴龍', 'fossil-trex-bite'], ['彈子鎖', 'pin-tumbler-lock'], ['魔術方塊', 'toy-rubik-cube'], ['天燈', 'tw-sky-lantern']],
    tags: ['科普'], aliases: ['3dwiki', '3D 模型', '科學'], author: '小羊', mine: true,
    forms: ['互動'], langs: ['中文'], mobile: true, cost: '免費，不用登入', added: '2026-12-26', updated: '2026-12-27',
    crop: { wide: [600, 0, 616], tall: [840, 40, 340] },
  },
  {
    id: 'vowel-forest', name: '母音森林', url: 'https://vowel-forest-oscar.royalmatch64.chatgpt.site/?v=animation',
    oldUrls: ['https://vowel-forest-oscar.royalmatch64.chatgpt.site/'],
    line: '聽英文、補字母，用小遊戲複習母音。',
    can: ['聽聲音，找出對的母音', '練短母音、長母音，還有 oo、ar、oi 這些組合', '一次玩一小關，沒有倒數，也不扣分'],
    key: '英文母音和自然發音小遊戲',
    more: [
      '用聽的英文小遊戲：聽一聽單字，把少掉的母音補回去，幫森林裡的朋友找回聲音。',
      '分成短母音（a、e、i、o、u）、長母音（a_e、ee、igh）和母音組合（oo、ar、oi、or），另外有一區照課本第 30 到 35 頁複習。還有 24 格的動物圖鑑。',
    ],
    tags: ['英文'], aliases: ['vowel forest', '發音', '自然發音', 'phonics'],
    forms: ['互動'], langs: ['中文'], mobile: true, cost: '免費，不用登入', added: '2026-12-26', updated: '2026-12-27',
    crop: { wide: [350, 85, 580], tall: [745, 85, 152] },
  },
  {
    id: 'stroke-dino', name: '恐龍筆順闖關', url: 'https://vowel-forest-oscar.royalmatch64.chatgpt.site/chinese/strokes/?lesson=1',
    oldUrls: ['https://vowel-forest-oscar.royalmatch64.chatgpt.site/chinese/strokes/'],
    line: '課本第 1 到 6 課的 74 個生字，一筆一筆跟著寫。',
    can: ['沿著虛線寫，練起點和方向', '看筆順示範，或把路線藏起來自己寫', '選課次和生字，都附注音'],
    key: '小一國字筆順練習',
    more: [
      '照康軒小一上國語課本第 1 到 6 課排的生字，每個字都附注音。從橘色的點出發，沿著虛線一筆一筆寫。網站只看起點、方向和路線，不管寫得漂不漂亮。',
      '筆順是臺灣用的繁體中文。同一個網站還有「國字恐龍島」：找對國字，幫小恐龍孵蛋。',
    ],
    start: [['第 1 課 拍拍手', '?lesson=1'], ['第 2 課 這是誰的', '?lesson=2'], ['第 3 課 秋千', '?lesson=3'], ['第 4 課 大個子，小個子', '?lesson=4'], ['第 5 課 比一比', '?lesson=5'], ['第 6 課 小路', '?lesson=6'], ['國字恐龍島', '../']],
    tags: ['中文'], aliases: ['國字恐龍島', '寫字', '生字', '國語'],
    forms: ['互動'], langs: ['中文'], mobile: true, cost: '免費，不用登入', added: '2026-12-26', updated: '2026-12-27',
    crop: { wide: [388, 288, 505], tall: [499, 300, 234] }, // 按「看筆順」、寫到第三筆的畫面
  },
  {
    id: 'little-poet', name: '小詩人唐詩樂園', url: 'https://little-poet-family-garden.hanjun88.chatgpt.site/',
    line: '帶孩子讀唐詩，每個孩子記自己的進度。',
    can: ['從〈春曉〉、〈相思〉、〈靜夜思〉開始，一首一首讀', '顯示注音', '記下每個孩子背熟了哪些'],
    key: '有注音的唐詩，親子一起背',
    more: [
      '目錄有 100 項，從〈春曉〉、〈相思〉這樣的短詩開始，一級一級往上。每個孩子有自己的詩集，哪些背熟了，打開就看得到。',
      '可以打開注音，剛學認字的孩子也能自己讀。不知道從哪一首開始，就按「今日練習」。',
    ],
    tags: ['中文', '唐詩'], aliases: ['背詩', '詩詞', '親子'], note: '第一次打開要輸入孩子的名字。名字和進度存在那台裝置的瀏覽器裡。',
    forms: ['互動'], langs: ['中文'], mobile: true, cost: '免費，不用登入', added: '2026-12-26', updated: '2026-12-27',
    crop: { wide: [112, 8, 428], tall: [104, 10, 200] },
  },
];
