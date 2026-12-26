// 主標籤就是島，畫面上照這裡的順序排。每座島要有一張 data/isles/<slug>.svg。
// 還沒有站的島只出現在「全部的島」那一頁；有站上架就會自己出現在首頁。細分標籤沒有插圖。slug 會出現在網址，上線後不改。
export const ISLES = [
  { slug: 'chinese', name: '中文', about: '學中文的站', color: '#f7a896' },
  { slug: 'english', name: '英文', about: '學英文的站', color: '#ffb976' },
  { slug: 'science', name: '科普', about: '看懂東西怎麼運作的站', color: '#d6c9f7' },
  { slug: 'travel', name: '旅遊', about: '帶你到處看看的站', color: '#9bd884' },
  { slug: 'fortune', name: '算命', about: '看命盤、算運勢的站', color: '#f7c62f' },
  { slug: 'math', name: '數學', about: '算數學、玩圖形的站', color: '#a3daf6' },
  { slug: 'history', name: '歷史', about: '回到以前看看的站', color: '#efd2a2' },
  { slug: 'geography', name: '地理', about: '看地圖、認識世界的站', color: '#92ddcf' },
  { slug: 'nature', name: '自然', about: '看動物、植物和大自然的站', color: '#86d0a4' },
  { slug: 'music', name: '音樂', about: '聽音樂、學樂器的站', color: '#f9bdd3' },
  { slug: 'art', name: '美術', about: '畫畫、看畫的站', color: '#dcec9a' },
  { slug: 'code', name: '程式', about: '學寫程式的站', color: '#a8b3f8' },
  { slug: 'cooking', name: '料理', about: '學做菜的站', color: '#ffeabb' },
  { slug: 'health', name: '健康', about: '照顧身體的站', color: '#c0efd9' },
  { slug: 'sports', name: '運動', about: '動一動、看比賽的站', color: '#f8a58f' },
  { slug: 'money', name: '理財', about: '學存錢、看懂錢的站', color: '#cadcee' },
  { slug: 'japanese', name: '日文', about: '學日文的站', color: '#fcd2dd' },
  { slug: 'reading', name: '閱讀', about: '看書、讀故事的站', color: '#e2bd96' },
  { slug: 'puzzle', name: '益智', about: '動腦、解謎的站', color: '#f2bdef' },
  { slug: 'craft', name: '手作', about: '動手做東西的站', color: '#ebe4d8' },
];
export const SUBS = [
  { slug: 'us', name: '美國' },
  { slug: 'tang-poetry', name: '唐詩' },
];
