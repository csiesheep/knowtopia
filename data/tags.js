// 主標籤就是島，畫面上照這裡的順序排。每座島要有一張 data/isles/<slug>.svg。
// about 接在島名後面當網頁標題；intro 是那座島頁面上的一句話，有站的島才需要。
// 還沒有站的島，畫面上不會出現；有站上架就會自己出現在首頁和「換島」。細分標籤沒有插圖。slug 會出現在網址，上線後不改。
export const ISLES = [
  { slug: 'chinese', name: '中文', about: '學中文的站', intro: '認國字、練筆順、讀唐詩，在家也能一點一點學中文。', color: '#f7a896' },
  { slug: 'english', name: '英文', about: '學英文的站', intro: '聽發音、認母音，用小遊戲把英文變熟。', color: '#ffb976' },
  { slug: 'science', name: '科普', about: '看懂東西怎麼運作的站', intro: '東西為什麼會動、裡面長什麼樣子，轉一轉、拆開來就看得懂。', color: '#d6c9f7' },
  { slug: 'travel', name: '旅遊', about: '帶你到處看看的站', intro: '還沒出門，先到當地的地圖上走一走。', color: '#9bd884' },
  { slug: 'fortune', name: '算命', about: '看命盤、算運勢的站', intro: '八字、紫微斗數、星盤，輸入生日就能看。僅供娛樂參考。', color: '#f7c62f' },
  { slug: 'math', name: '數學', about: '算數學、玩圖形的站', intro: '看時鐘、算一算、動手玩，數學一步一步就會。', color: '#a3daf6' },
  { slug: 'history', name: '歷史', about: '回到以前看看的站', intro: '拉時間軸、看老地圖，回到以前看看發生過什麼事。', color: '#efd2a2' },
  { slug: 'geography', name: '地理', about: '看地圖、認識世界的站', intro: '風往哪裡吹、地震藏在多深，轉一轉地球就看得到。', color: '#92ddcf' },
  { slug: 'nature', name: '自然', about: '看動物、植物和大自然的站', intro: '細胞、動物、星星和潮汐，自己動手看大自然怎麼運作。', color: '#86d0a4' },
  { slug: 'music', name: '音樂', about: '聽音樂、學樂器的站', color: '#f9bdd3' },
  { slug: 'art', name: '美術', about: '畫畫、看畫的站', color: '#dcec9a' },
  { slug: 'code', name: '程式', about: '學寫程式的站', intro: '從認識電腦開始，用積木寫程式，做出自己的遊戲。', color: '#a8b3f8' },
  { slug: 'cooking', name: '料理', about: '學做菜的站', color: '#ffeabb' },
  { slug: 'health', name: '健康', about: '照顧身體的站', intro: '身體怎麼長大、怎麼照顧，自己先看懂一點。', color: '#c0efd9' },
  { slug: 'sports', name: '運動', about: '動一動、看比賽的站', intro: '動作怎麼做、練到哪裡，先看懂再動。', color: '#f8a58f' },
  { slug: 'money', name: '理財', about: '學存錢、看懂錢的站', color: '#cadcee' },
  { slug: 'taiwanese', name: '台語', about: '學台語的站', intro: '聽發音、練拼音、學聲調，把台語說出來也寫出來。', color: '#ffc99a' },
  { slug: 'japanese', name: '日文', about: '學日文的站', color: '#fcd2dd' },
  { slug: 'reading', name: '閱讀', about: '看書、讀故事的站', intro: '一頁一頁翻圖畫書，不想自己讀，也能按一下用聽的。', color: '#e2bd96' },
  { slug: 'puzzle', name: '益智', about: '動腦、解謎的站', color: '#f2bdef' },
  { slug: 'craft', name: '手作', about: '動手做東西的站', color: '#ebe4d8' },
];
export const SUBS = [
  { slug: 'us', name: '美國', intro: '想認識美國的風景和地方，從這裡開始。' },
  { slug: 'tang-poetry', name: '唐詩', intro: '一首一首讀唐詩、背唐詩，親子可以一起。' },
];
