import { CITIES } from './cities'

export type DestinationInfo = {
  id: string
  name: string
  en: string
  tagline: string
  days: number
  bestSeason: string
  climate: string
  photo: string[]
  specialties: [string, string][]
  snacks: [string, string][]
}

export const DESTINATIONS: Record<string, DestinationInfo> = {
  PEK: {
    id: 'PEK', name: '北京', en: 'BEIJING', tagline: '红墙、胡同与皇家园林，一座适合慢慢读的城。', days: 3, bestSeason: '4–5 月 / 9–10 月',
    climate: '12 月寒冷干燥，约 -6~4°C，羽绒服 + 防风帽；室内暖气足，穿脱方便。',
    photo: ['故宫红墙：上午 9–10 点侧光，人物靠墙站 1/3 处', '景山万春亭：日落前 1 小时俯拍中轴线', '胡同：下午 4 点后侧逆光，拍走路抓拍', '穿搭：米白/黑色大衣 + 一条亮色围巾'],
    specialties: [['稻香村点心', '认准“三禾”标志'], ['北京烤鸭', '真空装选老字号'], ['茯苓饼', '轻甜不腻'], ['兔儿爷', '手作伴手礼']],
    snacks: [['炸酱面', '老店手擀面更筋道'], ['豆汁焦圈', '第一次少量尝试'], ['卤煮火烧', '重口味慎点'], ['糖葫芦', '冬天街边来一串']],
  },
  SHA: {
    id: 'SHA', name: '上海', en: 'SHANGHAI', tagline: '梧桐区、老弄堂与陆家嘴，一天能走完古今。', days: 3, bestSeason: '3–5 月 / 9–11 月',
    climate: '12 月湿冷，约 3~10°C，体感比北方冷；带防风外套和舒服的鞋。',
    photo: ['外滩蓝调时刻（日落后 20–40 分钟）拍陆家嘴', '武康大楼：下午侧光 + 梧桐树影', '田子坊：窄弄堂纵深感，抬头找招牌', '穿搭：法式复古/纯色风衣，配咖啡杯或报纸'],
    specialties: [['蝴蝶酥', '国际饭店门口排队'], ['大白兔奶糖', '经典伴手礼'], ['梨膏糖', '老城隍庙老字号'], ['上海牌咖啡', '复古罐装']],
    snacks: [['生煎包', '底脆汁多，趁热吃'], ['小笼包', '南翔馒头店或本地老店'], ['葱油拌面', '早餐来一碗'], ['排骨年糕', '甜咸酱汁是灵魂']],
  },
  CTU: {
    id: 'CTU', name: '成都', en: 'CHENGDU', tagline: '茶馆、火锅与熊猫，成都的慢是正经事。', days: 3, bestSeason: '3–6 月 / 9–11 月',
    climate: '12 月阴冷潮湿，约 4~10°C，很少下雪；带防水外套和暖宝宝。',
    photo: ['武侯祠红墙竹影：早上 10 点前，光斑落在红墙上', '人民公园茶社：拍盖碗茶、铜壶与竹椅', '锦里夜景：灯笼亮起后，大光圈虚化人群', '穿搭：新中式/米色系，和红墙竹影最搭'],
    specialties: [['郫县豆瓣酱', '川菜灵魂，认准地理标志'], ['火锅底料', '牛油手工底料更香'], ['张飞牛肉', '真空装好带'], ['竹叶青茶', '成都茶馆同款']],
    snacks: [['钟水饺', '红油微甜'], ['龙抄手', '清汤/红汤都行'], ['担担面', '小碗才地道'], ['三大炮', '糯米甜品，现场制作'], ['兔头', '麻辣重口，慎点']],
  },
  XIY: {
    id: 'XIY', name: '西安', en: "XI'AN", tagline: '十三朝古都，城墙内外都是故事。', days: 3, bestSeason: '3–5 月 / 9–11 月',
    climate: '12 月干冷，约 -3~7°C，偶有风沙；羽绒服 + 润唇膏。',
    photo: ['大雁塔：傍晚在广场拍倒影与晚霞', '城墙：永宁门段日落，垛口做前景', '大唐不夜城：亮灯后拍灯笼长廊，避开正脸顶光', '穿搭：汉服/新中式或纯色大衣，红墙灰砖都衬'],
    specialties: [['德懋恭水晶饼', '老字号点心'], ['腊牛肉', '真空包装好带'], ['稠酒', '桂花甜酒'], ['皮影', '手作伴手礼']],
    snacks: [['肉夹馍', '腊汁肉肥瘦相间'], ['羊肉泡馍', '自己掰馍更有仪式感'], ['凉皮', '麻酱/油泼都好吃'], ['甑糕', '红枣糯米甜口'], ['biangbiang面', '宽面配油泼辣子']],
  },
  HGH: {
    id: 'HGH', name: '杭州', en: 'HANGZHOU', tagline: '半城山水半城湖，适合把步子放慢。', days: 2, bestSeason: '3–5 月 / 9–11 月',
    climate: '12 月湿冷，约 2~10°C；西湖边风大，围巾帽子比厚外套更实用。',
    photo: ['断桥：清晨 7 点前，湖面薄雾 + 逆光剪影', '雷峰塔顶：日落前 1 小时俯拍西湖全景', '龙井茶山：长焦压缩层层茶垄，穿白色最出片', '穿搭：浅色/棉麻/新中式，配一把油纸伞'],
    specialties: [['西湖龙井', '明前茶最好，认准产区'], ['藕粉', '西湖藕粉冲泡方便'], ['王星记扇子', '老字号手作'], ['西湖绸伞', '好看但偏装饰']],
    snacks: [['片儿川', '雪菜笋片肉丝面'], ['葱包桧', '压烤的薄饼，甜面酱'], ['定胜糕', '粉色米糕，寓意好'], ['猫耳朵', '形似猫耳的汤面'], ['东坡肉', '配饭很香，偏甜']],
  },
  TYO: {
    id: 'TYO', name: '东京', en: 'TOKYO', tagline: '霓虹与神社并行，干净、克制又好玩。', days: 4, bestSeason: '3–4 月 / 10–11 月',
    climate: '12 月干冷，约 3~12°C；东京室内暖气足，穿脱方便的大衣 + 围巾。',
    photo: ['浅草寺：早上 8 点前，雷门大灯笼 + 五重塔', '东京塔：芝公园仰拍，蓝调时刻亮灯', '涩谷：路口慢门拍人潮，或 Shibuya Sky 日落', '穿搭：日系简约/风衣/和服，素色在霓虹里更耐看'],
    specialties: [['白色恋人', '北海道伴手礼'], ['东京香蕉', '机场限定包装'], ['药妆', '松本清/大国药妆'], ['招财猫', '浅草手作']],
    snacks: [['章鱼烧', '银座/浅草老店'], ['鲷鱼烧', '现烤红豆馅'], ['拉面', '一兰/本地排队店'], ['寿司', '早市或回转寿司'], ['可丽饼', '原宿街头']],
  },
}

export const DEST_ORDER = ['PEK', 'SHA', 'CTU', 'XIY', 'HGH', 'TYO']

/** Curated content for the six featured cities; a FlyAI-backed generic profile for every other airport city. */
export function getDestinationInfo(id: string): DestinationInfo {
  if (DESTINATIONS[id]) return DESTINATIONS[id]
  const c = CITIES[id]
  if (!c) return DESTINATIONS.PEK
  return {
    id, name: c.name, en: c.en || id,
    tagline: `${c.name}，${c.region} · 用 FlyAI 实时景点排一条顺路的行程。`,
    days: 3, bestSeason: '四季皆宜（以实时天气为准）',
    climate: `${c.name}的实时天气请通过本地服务查看；离线时显示这段通用参考，出发前请以官方预报为准。`,
    photo: ['老城与地标：清晨或傍晚柔光，拍建筑轮廓与街景', '本地市场：拍烟火气，先询问再拍人像', '城市天际线：蓝调时刻找高点或水边', '穿搭：纯色 / 大地色系，和街景更协调'],
    specialties: [['当地特产', '到老字号或本地市场挑选'], ['手作伴手礼', '认准产地与保质期']],
    snacks: [['本地早餐', '从本地人排队的店开始'], ['街头小吃', '少量多样，趁热吃'], ['地方名菜', '参考本地口碑榜']],
  }
}

export function poiDuration(poi: { category?: string }): number {
  const c = poi.category || ''
  if (/主题乐园|动物园|海洋|水族|游乐/.test(c)) return 3
  if (/博物馆|纪念馆|美术馆/.test(c)) return 2.5
  if (/园林|花园|名胜|古迹|寺庙|寺|古城|古镇|历史/.test(c)) return 2
  if (/街区|步行街|市场|购物/.test(c)) return 1.5
  if (/自然|山|湖|岛|海滩|森林|草原/.test(c)) return 2.5
  return 2
}

export function poiPhotoTip(poi: { category?: string; name?: string }): string {
  const c = poi.category || ''
  if (/主题乐园|动物园|海洋|水族|游乐/.test(c)) return '穿亮色，地标前用广角仰拍；烟花/巡游提前占位。'
  if (/博物馆|纪念馆|美术馆/.test(c)) return '室内别开闪光灯，用展柜光线拍细节；门口建筑适合人像。'
  if (/园林|花园|名胜|古迹|寺庙|寺|古城|古镇|历史/.test(c)) return '清晨或傍晚柔光，用门洞、花窗做前景；穿素色更衬古建。'
  if (/自然|山|湖|岛|海滩|森林|草原/.test(c)) return '清晨薄雾或日落逆光最出片，广角带环境、长焦压层次。'
  return '上午/傍晚顺光更立体；拍街景时找纵深，穿纯色更耐看。'
}

export function poiTip(poi: { description?: string; freeStatus?: string; ticketInfo?: string }): string {
  const d = (poi.description || '').replace(/\s+/g, ' ').trim()
  if (d) return d.length > 82 ? d.slice(0, 82) + '…' : d
  if (poi.ticketInfo) return poi.ticketInfo
  return '开放时间与预约要求以官方为准，建议出发前确认。'
}
