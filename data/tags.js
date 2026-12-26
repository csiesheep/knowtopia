// 主標籤就是島，畫面上照這裡的順序排。每座島要有一張 data/isles/<slug>.svg。細分標籤沒有插圖。slug 會出現在網址，上線後不改。
export const ISLES = [
  { slug: 'chinese', name: '中文', about: '學中文的站', color: '#f7a896' },
  { slug: 'english', name: '英文', about: '學英文的站', color: '#ffb976' },
  { slug: 'science', name: '科普', about: '看懂東西怎麼運作的站', color: '#d6c9f7' },
  { slug: 'travel', name: '旅遊', about: '帶你到處看看的站', color: '#9bd884' },
  { slug: 'fortune', name: '算命', about: '看命盤、算運勢的站', color: '#f7c62f' },
];
export const SUBS = [
  { slug: 'us', name: '美國' },
  { slug: 'tang-poetry', name: '唐詩' },
];
