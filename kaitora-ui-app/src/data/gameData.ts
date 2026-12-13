export type ScreenId =
  | 'title'
  | 'loading'
  | 'creator'
  | 'character'
  | 'enhance'
  | 'skilltree'
  | 'mapselect'
  | 'combat'
  | 'settings';

export type FactionId = 'dragon' | 'deer' | 'spider';
export type ItemCategory = 'weapon' | 'accessory' | 'other';
export type ItemRarity = 'epic' | 'rare' | 'jade';

export interface HeroStats {
  str: number;
  strBonus: number;
  vit: number;
  vitBonus: number;
  int: number;
  intBonus: number;
  def: number;
  defBonus: number;
}

export interface HeroData {
  id: string;
  name: string;
  subtitle: string;
  titleRole: string;
  level: number;
  exp: number;
  maxExp: number;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  avatar: string;
  portrait: string;
  portraitScale?: number;
  portraitOffsetY?: number;
  faction: FactionId;
  stats: HeroStats;
  equippedItemIds: (string | null)[];
  skillGlyphs: string[];
  lore: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  typeLabel: string;
  category: ItemCategory;
  rarity: ItemRarity;
  level: number;
  maxLevel: number;
  icon: string;
  attack: number;
  critRate: number;
  attackSpeed: number;
  bonusStat: string;
  lore: string;
  enhanceCost: number;
  isMaterial?: boolean;
}

export interface SkillNode {
  id: string;
  name: string;
  type: 'Kỹ năng chủ động' | 'Kỹ năng bị động' | 'Tuyệt kỹ tối thượng';
  level: number;
  maxLevel: number;
  unlocked: boolean;
  glyph: string;
  orbColor: string;
  x: number; // relative to skill tree 1920x1080 canvas
  y: number;
  parentId?: string;
  description: string;
  damagePct: number;
  damageStep: number;
  manaCost: number;
  manaStep: number;
  cooldownSec: number;
}

export interface RealmData {
  id: FactionId;
  name: string;
  subtitle: string;
  bossName: string;
  bossTitle: string;
  recommendedLv: number;
  cardImg: string;
  victoryCrest: string;
  defeatCrest: string;
  arenaBg: string;
  worldPin: { x: number; y: number };
  lore: string;
  rewards: { gold: number; crystal: number; shard: number; exp: number };
}

export const INITIAL_HEROES: HeroData[] = [
  {
    id: 'akihiro',
    name: 'Akihiro',
    subtitle: 'Nihon no ryu',
    titleRole: 'Long Hồn Kiếm Sĩ',
    level: 36,
    exp: 7400,
    maxExp: 10000,
    hp: 4280,
    maxHp: 4800,
    mp: 1120,
    maxMp: 1400,
    avatar: '/assets/characters_maps/avatar_hero_akihiro.png',
    portrait: '/assets/characters_maps/char_akihiro_full.png',
    portraitScale: 1.0,
    portraitOffsetY: 36,
    faction: 'dragon',
    stats: {
      str: 128,
      strBonus: 32,
      vit: 201,
      vitBonus: 212,
      int: 191,
      intBonus: 54,
      def: 92,
      defBonus: 67,
    },
    equippedItemIds: ['crown_flame', 'necklace_jade', 'mikaela_blade', 'dragon_egg', null],
    skillGlyphs: [
      '/assets/icons/icon_skill_arrow.png',
      '/assets/icons/icon_skill_dice.png',
      '/assets/icons/icon_skill_lightning.png',
      '/assets/icons/icon_skill_wave.png',
      '/assets/icons/icon_skill_vortex.png',
    ],
    lore: 'Hậu duệ cuối cùng mang huyết mạch Thanh Long cổ đại, người gánh lời nguyền bảo vệ Vô Danh Cựu Cung khỏi Ảnh Giới.',
  },
  {
    id: 'ayame',
    name: 'Ayame',
    subtitle: 'Bán nhân người chim',
    titleRole: 'Nữ Quan Tách Ký Ức',
    level: 34,
    exp: 5200,
    maxExp: 9200,
    hp: 3650,
    maxHp: 3900,
    mp: 1650,
    maxMp: 1850,
    avatar: '/assets/characters_maps/avatar_hero_nv2.png',
    portrait: '/assets/characters_maps/char_nv2_portrait.png',
    portraitScale: 0.94,
    portraitOffsetY: 70,
    faction: 'dragon',
    stats: {
      str: 104,
      strBonus: 28,
      vit: 164,
      vitBonus: 140,
      int: 248,
      intBonus: 92,
      def: 84,
      defBonus: 49,
    },
    equippedItemIds: ['crown_flame', 'pipe_kiseru', 'spirit_staff', 'bound_scroll', null],
    skillGlyphs: [
      '/assets/icons/icon_skill_vortex.png',
      '/assets/icons/icon_skill_wave.png',
      '/assets/icons/icon_skill_lightning.png',
      '/assets/icons/icon_skill_arrow.png',
      '/assets/icons/icon_skill_dice.png',
    ],
    lore: 'Nữ quan sở hữu năng lực lột tách ký ức. Bị triều đình đe dọa và buộc phải chọn giữa trung thành hay sự thật.',
  },
  {
    id: 'yukina',
    name: 'Yukina',
    subtitle: 'Shinroku no Mori',
    titleRole: 'Linh Lộc Ảnh Bộ',
    level: 35,
    exp: 6100,
    maxExp: 9600,
    hp: 4100,
    maxHp: 4400,
    mp: 1320,
    maxMp: 1500,
    avatar: '/assets/characters_maps/avatar_hero_yukina.png',
    portrait: '/assets/characters_maps/char_yukina_bust.png',
    portraitScale: 0.96,
    portraitOffsetY: 44,
    faction: 'deer',
    stats: {
      str: 142,
      strBonus: 46,
      vit: 192,
      vitBonus: 175,
      int: 168,
      intBonus: 58,
      def: 112,
      defBonus: 74,
    },
    equippedItemIds: ['crown_flame', 'necklace_jade', 'spirit_bow', 'dragon_egg', null],
    skillGlyphs: [
      '/assets/icons/icon_skill_arrow.png',
      '/assets/icons/icon_skill_wave.png',
      '/assets/icons/icon_skill_vortex.png',
      '/assets/icons/icon_skill_dice.png',
      '/assets/icons/icon_skill_lightning.png',
    ],
    lore: 'Ẩn mình trong bóng tối, tạo phân thân đánh lạc hướng và dịch chuyển ngắn giữa những vùng bóng râm bằng Chiêu Ảnh Bộ.',
  },
  {
    id: 'jorogumo',
    name: 'Kagetsura',
    subtitle: 'Tang Ty Nu Vuong',
    titleRole: 'Chủ Nhân Tàng Ty Viện',
    level: 38,
    exp: 8900,
    maxExp: 11200,
    hp: 4950,
    maxHp: 5200,
    mp: 1790,
    maxMp: 1950,
    avatar: '/assets/characters_maps/avatar_hero_spider.png',
    portrait: '/assets/characters_maps/char_spider_queen.png',
    portraitScale: 0.92,
    portraitOffsetY: 96,
    faction: 'spider',
    stats: {
      str: 164,
      strBonus: 62,
      vit: 224,
      vitBonus: 190,
      int: 235,
      intBonus: 88,
      def: 118,
      defBonus: 82,
    },
    equippedItemIds: ['crown_flame', 'pipe_kiseru', 'spirit_staff', 'treasure_chest', null],
    skillGlyphs: [
      '/assets/icons/icon_skill_vortex.png',
      '/assets/icons/icon_skill_lightning.png',
      '/assets/icons/icon_skill_dice.png',
      '/assets/icons/icon_skill_arrow.png',
      '/assets/icons/icon_skill_wave.png',
    ],
    lore: 'Người dệt sợi ký ức bị lãng quên tại Tàng Ty Viện. Mỗi chiếc mặt nạ trên lưng là một linh hồn từng phản bội ánh sáng.',
  },
];

export const INITIAL_INVENTORY: InventoryItem[] = [
  {
    id: 'mikaela_blade',
    name: 'Đại Đao Mikaela',
    typeLabel: 'Vũ khí · Trường Thương',
    category: 'weapon',
    rarity: 'epic',
    level: 8,
    maxLevel: 15,
    icon: '/assets/icons/item_weapon_mikaela.png',
    attack: 50,
    critRate: 16,
    attackSpeed: 207,
    bonusStat: '+18% Sát thương Lôi',
    lore: 'Rèn từ vảy băng Long Thần trên đỉnh Vô Danh, lưỡi đao cắt xuyên ảo ảnh và tích tụ lôi điện sau mỗi nhịp chém.',
    enhanceCost: 10000,
  },
  {
    id: 'treasure_chest',
    name: 'Rương Cổ Hoàng Gia',
    typeLabel: 'Vật phẩm · Cổ Vật',
    category: 'other',
    rarity: 'epic',
    level: 5,
    maxLevel: 10,
    icon: '/assets/icons/item_treasure_chest.png',
    attack: 18,
    critRate: 8,
    attackSpeed: 120,
    bonusStat: '+12% Vàng rơi sau trận',
    lore: 'Chiếc rương phong ấn cổ vật triều đại cũ, tỏa ra linh khí bảo hộ chủ nhân trước những đòn chí mạng.',
    enhanceCost: 7500,
    isMaterial: true,
  },
  {
    id: 'dragon_egg',
    name: 'Trứng Rồng Kim Quang',
    typeLabel: 'Nguyên liệu · Thánh Vật',
    category: 'other',
    rarity: 'rare',
    level: 6,
    maxLevel: 15,
    icon: '/assets/icons/item_dragon_egg.png',
    attack: 24,
    critRate: 11,
    attackSpeed: 145,
    bonusStat: '+20% Tỉ lệ cường hóa',
    lore: 'Tinh thể chứa nhịp tim sơ khai của Long Mạch. Dùng làm xúc tác cường hóa hoặc hồi phục toàn bộ sinh lực trong giao tranh.',
    enhanceCost: 6000,
    isMaterial: true,
  },
  {
    id: 'necklace_jade',
    name: 'Chuỗi Ngọc Bích Thanh Long',
    typeLabel: 'Trang sức · Hộ Phù',
    category: 'accessory',
    rarity: 'rare',
    level: 7,
    maxLevel: 15,
    icon: '/assets/icons/item_jade_necklace.png',
    attack: 31,
    critRate: 12,
    attackSpeed: 168,
    bonusStat: '+212 Thể chất',
    lore: 'Mười hai hạt phỉ thúy kết thành vòng niệm, điều hòa nội lực và đẩy lùi tà khí Ảnh Giới.',
    enhanceCost: 8500,
  },
  {
    id: 'bound_scroll',
    name: 'Cuộn Phong Ấn Cổ',
    typeLabel: 'Vật phẩm · Bí Kíp',
    category: 'other',
    rarity: 'rare',
    level: 4,
    maxLevel: 12,
    icon: '/assets/icons/item_bound_scroll.png',
    attack: 22,
    critRate: 9,
    attackSpeed: 152,
    bonusStat: '-8% Hồi chiêu kỹ năng',
    lore: 'Ghi chép cấm thuật truyền lại bởi các nữ quan tách ký ức, buộc chặt bằng dây đỏ trấn hồn.',
    enhanceCost: 5500,
    isMaterial: true,
  },
  {
    id: 'spirit_bow',
    name: 'Cung Linh Phong',
    typeLabel: 'Vũ khí · Trường Cung',
    category: 'weapon',
    rarity: 'jade',
    level: 6,
    maxLevel: 15,
    icon: '/assets/icons/item_weapon_bow.png',
    attack: 44,
    critRate: 21,
    attackSpeed: 234,
    bonusStat: '+15% Tốc độ mũi tên',
    lore: 'Chế tác từ cành gỗ linh rừng sâu Vực Vô Diện, mỗi dây cung kéo vang tiếng gió gọi hồn.',
    enhanceCost: 8000,
  },
  {
    id: 'spirit_staff',
    name: 'Trượng Tế Thần',
    typeLabel: 'Vũ khí · Pháp Trượng',
    category: 'weapon',
    rarity: 'epic',
    level: 7,
    maxLevel: 15,
    icon: '/assets/icons/item_weapon_staff.png',
    attack: 48,
    critRate: 14,
    attackSpeed: 186,
    bonusStat: '+64 Trí tuệ',
    lore: 'Pháp trượng dẫn linh quang của Đền Vô Danh, khuếch đại sát thương phép thuật lên gấp bội.',
    enhanceCost: 9200,
  },
  {
    id: 'pipe_kiseru',
    name: 'Tẩu Ngọc Đế Đô',
    typeLabel: 'Trang sức · Tín Vật',
    category: 'accessory',
    rarity: 'jade',
    level: 5,
    maxLevel: 15,
    icon: '/assets/icons/item_pipe_kiseru.png',
    attack: 29,
    critRate: 15,
    attackSpeed: 175,
    bonusStat: '+14% Bạo kích kỹ năng',
    lore: 'Tẩu thuốc khảm ngọc anh đào của tầng lớp quý tộc cổ, tỏa làn khói làm mờ tầm nhìn kẻ địch.',
    enhanceCost: 6800,
  },
  {
    id: 'crown_flame',
    name: 'Vương Miện Hỏa Ngọc',
    typeLabel: 'Trang sức · Quan Miện',
    category: 'accessory',
    rarity: 'epic',
    level: 9,
    maxLevel: 15,
    icon: '/assets/icons/item_flame_crown.png',
    attack: 36,
    critRate: 13,
    attackSpeed: 162,
    bonusStat: '+67 Phòng thủ & Miễn khống chế',
    lore: 'Chiếc kim quan biểu trưng cho người kế thừa ngọn lửa thiên giới, bất hoại trước ngọn giáo hắc ám.',
    enhanceCost: 11500,
  },
];

export const INITIAL_SKILLS: SkillNode[] = [
  {
    id: 'kiem_hanh_quyet',
    name: 'KIẾM HÀNH QUYẾT',
    type: 'Kỹ năng chủ động',
    level: 8,
    maxLevel: 12,
    unlocked: true,
    glyph: '/assets/icons/icon_skill_lightning.png',
    orbColor: '#98312B',
    x: 668,
    y: 526,
    description:
      'Nắm kiếm bằng hai tay, chém hất lên để gây sát thương và hất tung mục tiêu. Nhấn lần nữa để dồn sức, xoay kiếm chém mạnh xuống, ghim mục tiêu xuống đất.',
    damagePct: 875,
    damageStep: 25,
    manaCost: 440,
    manaStep: -20,
    cooldownSec: 18,
  },
  {
    id: 'loi_anh_tien',
    name: 'XUYÊN VÂN TIỄN',
    type: 'Kỹ năng chủ động',
    level: 6,
    maxLevel: 10,
    unlocked: true,
    glyph: '/assets/icons/icon_skill_arrow.png',
    orbColor: '#48683C',
    x: 958,
    y: 242,
    description:
      'Phóng luồng kiếm khí xuyên thấu theo đường thẳng, phá vỡ 30% giáp của mọi kẻ địch trúng đòn và để lại dấu ấn Long Hồn trong 6 giây.',
    damagePct: 540,
    damageStep: 30,
    manaCost: 260,
    manaStep: -10,
    cooldownSec: 10,
  },
  {
    id: 'thuy_trieu_pha',
    name: 'THỦY TRIỀU PHÁ',
    type: 'Kỹ năng chủ động',
    level: 7,
    maxLevel: 10,
    unlocked: true,
    glyph: '/assets/icons/icon_skill_wave.png',
    orbColor: '#256B8A',
    x: 958,
    y: 816,
    description:
      'Lướt tới trước hóa thân thành làn sóng kiếm hình trăng khuyết, gây sát thương diện rộng và đẩy lùi toàn bộ mục tiêu xung quanh.',
    damagePct: 620,
    damageStep: 28,
    manaCost: 310,
    manaStep: -15,
    cooldownSec: 12,
  },
  {
    id: 'tam_dao_xoay',
    name: 'TAM ĐAO LUÂN HỒI',
    type: 'Kỹ năng chủ động',
    level: 5,
    maxLevel: 10,
    unlocked: true,
    glyph: '/assets/icons/icon_skill_vortex.png',
    orbColor: '#7B3249',
    x: 442,
    y: 526,
    parentId: 'kiem_hanh_quyet',
    description:
      'Triệu hồi ba lưỡi phi đao xoay quanh bản thân trong 5 giây, liên tục chém kẻ địch áp sát và hồi lại 4% nội lực mỗi lần chí mạng.',
    damagePct: 480,
    damageStep: 25,
    manaCost: 290,
    manaStep: -10,
    cooldownSec: 14,
  },
  {
    id: 'dinh_menh_xuc_xac',
    name: 'ĐỊNH MỆNH XÚC XẮC',
    type: 'Tuyệt kỹ tối thượng',
    level: 4,
    maxLevel: 10,
    unlocked: true,
    glyph: '/assets/icons/icon_skill_dice.png',
    orbColor: '#7A5434',
    x: 1244,
    y: 526,
    description:
      'Gieo khối cổ ngữ định mệnh kích hoạt ngẫu nhiên bùa chú Long Uy: tăng 40% chí mạng, nhân đôi tốc đánh hoặc làm mới toàn bộ hồi chiêu.',
    damagePct: 710,
    damageStep: 35,
    manaCost: 380,
    manaStep: -15,
    cooldownSec: 22,
  },
  {
    id: 'long_hon_thuc_tinh',
    name: 'LONG HỒN THỨC TỈNH',
    type: 'Kỹ năng bị động',
    level: 0,
    maxLevel: 5,
    unlocked: false,
    glyph: '/assets/icons/icon_skill_lightning.png',
    orbColor: '#8B692E',
    x: 306,
    y: 222,
    parentId: 'tam_dao_xoay',
    description:
      'Khi sinh lực giảm dưới 35%, kích hoạt hộ thuẫn Long Hồn hấp thụ sát thương bằng 25% Sinh lực tối đa và tăng 20% Tấn công.',
    damagePct: 200,
    damageStep: 40,
    manaCost: 0,
    manaStep: 0,
    cooldownSec: 45,
  },
  {
    id: 'anh_bo_vo_hinh',
    name: 'ẢNH BỘ VÔ HÌNH',
    type: 'Kỹ năng bị động',
    level: 0,
    maxLevel: 5,
    unlocked: false,
    glyph: '/assets/icons/icon_skill_wave.png',
    orbColor: '#36687A',
    x: 244,
    y: 526,
    parentId: 'tam_dao_xoay',
    description:
      'Né tránh thành công lập tức để lại ảo ảnh phát nổ, làm chậm kẻ địch trong vùng ảnh hưởng 45% trong 3 giây.',
    damagePct: 260,
    damageStep: 35,
    manaCost: 0,
    manaStep: 0,
    cooldownSec: 15,
  },
  {
    id: 'huyet_nguyet_tram',
    name: 'HUYẾT NGUYỆT TRẢM',
    type: 'Tuyệt kỹ tối thượng',
    level: 0,
    maxLevel: 5,
    unlocked: false,
    glyph: '/assets/icons/icon_skill_vortex.png',
    orbColor: '#8F2942',
    x: 306,
    y: 834,
    parentId: 'tam_dao_xoay',
    description:
      'Kết liễu mục tiêu dưới 20% máu bằng một nhát chém xuyên không gian, hồi lập tức 15% sinh lực và giảm nửa hồi chiêu.',
    damagePct: 1150,
    damageStep: 60,
    manaCost: 520,
    manaStep: -20,
    cooldownSec: 30,
  },
];

export const REALMS: RealmData[] = [
  {
    id: 'deer',
    name: 'VỰC VÔ DIỆN',
    subtitle: 'MIẾU DẪN HỒN TRONG KHU LỄ HỘI PHÍA NAM',
    bossName: 'Linh Lộc Hộ Pháp · Shinroku',
    bossTitle: 'Thủ Hộ Giả Đền Lễ Hội',
    recommendedLv: 32,
    cardImg: '/assets/characters_maps/map_card_vuc_vo_dien.png',
    victoryCrest: '/assets/branding/crest_deer_victory.png',
    defeatCrest: '/assets/branding/crest_deer_defeat.png',
    arenaBg: '/assets/characters_maps/bg_loading_valley.png',
    worldPin: { x: 375, y: 365 },
    lore: 'Ngôi đền bậc thang giữa vách đá xanh ngọc, nơi các linh hồn lạc lối chờ nghi lễ dẫn độ dưới bóng hoa thu.',
    rewards: { gold: 18500, crystal: 4200, shard: 180, exp: 3200 },
  },
  {
    id: 'dragon',
    name: 'VÔ DANH CỰU CUNG',
    subtitle: 'CUNG ĐIỆN CHÌM TRONG ẢNH GIỚI',
    bossName: 'Hỏa Long Ấn Sư · Akatsuki',
    bossTitle: 'Đế Vương Tàn Dư Cựu Cung',
    recommendedLv: 36,
    cardImg: '/assets/characters_maps/map_card_vo_danh_cuu_cung.png',
    victoryCrest: '/assets/branding/crest_dragon_victory.png',
    defeatCrest: '/assets/branding/crest_dragon_defeat.png',
    arenaBg: '/assets/characters_maps/bg_map_select_shrine.png',
    worldPin: { x: 960, y: 175 },
    lore: 'Tòa bảo tháp năm tầng lơ lửng giữa biển mây anh đào, mang vòng ấn cổ ngữ trấn giữ cổng vào Ảnh Giới.',
    rewards: { gold: 26000, crystal: 6800, shard: 320, exp: 4800 },
  },
  {
    id: 'spider',
    name: 'TÀNG TY VIỆN',
    subtitle: 'DINH THỰ CỦA NHỮNG SỢI KÝ ỨC',
    bossName: 'Nữ Hoàng Nhện · Kagetsura',
    bossTitle: 'Kẻ Dệt Tơ Ký Ức',
    recommendedLv: 40,
    cardImg: '/assets/characters_maps/map_card_tang_ty_vien.png',
    victoryCrest: '/assets/branding/crest_spider_victory.png',
    defeatCrest: '/assets/branding/crest_spider_defeat.png',
    arenaBg: '/assets/characters_maps/bg_combat_arena.png',
    worldPin: { x: 1555, y: 395 },
    lore: 'Pháo đài đỏ thẫm dựng trên hòn đảo nham thạch vỡ, nơi mạng nhện ký ức giam cầm mọi bí mật bị triều đình che giấu.',
    rewards: { gold: 34500, crystal: 9500, shard: 480, exp: 6500 },
  },
];

export const EYE_COLOR_SWATCHES = [
  '#9E362A',
  '#C95A2D',
  '#D69A32',
  '#99B83C',
  '#4EA860',
  '#2E946E',
  '#30A3A8',
  '#3A7FC2',
  '#4959A8',
  '#81429E',
  '#BD4A7A',
  '#8C939A',
];

export const LOADING_TIPS = [
  'Mẹo chiến đấu: Kết hợp Chiêu Ảnh Bộ ngay sau Kiếm Hành Quyết để hủy động tác dư và né đòn phản công của Boss.',
  'Mẹo cường hóa: Đặt thêm Trứng Rồng Kim Quang vào ô nguyên liệu phụ giúp tăng thêm 20% tỉ lệ cường hóa thành công.',
  'Truyền thuyết: Ba hòn đảo bay của KAITORA từng nối liền nhau trước đêm Ảnh Giới xé toạc bầu trời.',
  'Mẹo kỹ năng: Tăng cấp nhân vật trên bảng Nhân Vật sẽ cộng thêm 1 Điểm Kỹ Năng để mở nhánh bị động ở Cây Kỹ Năng.',
];
