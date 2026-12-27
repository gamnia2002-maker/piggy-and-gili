export const stages = ['初始海灘餐車', '午後微醺', '夕陽酒吧', '星空招牌'] as const
function menu(
  id: string,
  name: string,
  stage: 1 | 2 | 3 | 4,
  category: 'drink' | 'food',
  price: number,
  prepSeconds: number,
  unlockCost: number,
  description: string,
  iconColor: string,
) {
  return {
    id,
    name,
    stage,
    category,
    station: category === 'drink' ? ('drink_station' as const) : ('grill_station' as const),
    price,
    ingredientCost: Math.round(price / 4),
    prepSeconds,
    unlockCost,
    description,
    iconColor,
  }
}
export const menus = [
  menu('lemon', '檸檬氣泡飲', 1, 'drink', 30, 4, 0, '現擠檸檬加上沁涼氣泡。', '#F8D659'),
  menu('orange', '柳橙汁', 1, 'drink', 35, 5, 0, '每一口都喝得到果肉。', '#FFA536'),
  menu('tea', '冰紅茶', 1, 'drink', 25, 3, 0, '紅茶慢慢冷泡，尾韻回甘。', '#A55634'),
  menu('toast', '奶油吐司', 1, 'food', 30, 5, 0, '厚片烤到邊角酥脆。', '#FFD495'),
  menu('hotdog', '烤熱狗', 1, 'food', 45, 8, 0, '麵包夾著多汁熱狗與酸黃瓜。', '#DB7041'),
  menu('fries', '薯條', 1, 'food', 40, 7, 0, '金黃薯條撒上海鹽。', '#E9B542'),
  menu('mojito', '莫希托', 2, 'drink', 65, 8, 300, '薄荷與萊姆輕輕搗出清香。', '#92CA89'),
  menu('pineapple', '鳳梨氣泡飲', 2, 'drink', 50, 6, 240, '熟成鳳梨遇上細緻氣泡。', '#FFCE50'),
  menu('shake', '草莓奶昔', 2, 'drink', 60, 7, 280, '鮮奶打入酸甜草莓。', '#F791AC'),
  menu('burger', '迷你漢堡', 2, 'food', 75, 10, 360, '小圓麵包夾入炙烤肉排。', '#BC7548'),
  menu('hawaii', '藍色夏威夷', 3, 'drink', 90, 9, 540, '藍柑橘酒染出海水的顏色。', '#52B5DD'),
  menu('sunrise', '日出特調', 3, 'drink', 95, 10, 600, '石榴糖漿在橙汁下映出晨曦。', '#FC8346'),
  menu('shrimp', '蒜香烤蝦', 3, 'food', 110, 12, 680, '海蝦裹上蒜香奶油炭烤。', '#FF826E'),
  menu('paw', '爪印特調', 4, 'drink', 125, 11, 900, '奶泡上留著可可小爪印。', '#DBAB8B'),
  menu('tide', '潮汐之夢', 4, 'drink', 145, 13, 1100, '蝶豆花與檸檬交織成紫藍漸層。', '#827ACE'),
  menu('platter', '雙人夕陽拼盤', 4, 'food', 180, 16, 1400, '烤蝦與小漢堡，剛好兩人分享。', '#F2995D'),
]
export type Menu = (typeof menus)[number]
