import { RealmDefinition, RealmId } from '../types/game';

export const REALMS: RealmDefinition[] = [
  {
    id: 'valley',
    order: 1,
    title: 'หุบเขาเศษส่วนพื้นฐาน',
    subtitle: 'ดินแดนที่ 1 · เศษส่วนสู่ทศนิยม',
    npcName: 'ผู้พิทักษ์เศษส่วน',
    npcRole: 'ผู้เฝ้าประตูศิลาตัวเลข',
    npcKey: 'guardian',
    gemName: 'อัญมณีมรกตแห่งตัวส่วน',
    accentHex: '#10b981',
    badgeColorClass: 'text-emerald-300',
    description:
      'ดินแดนทุ่งหญ้าคริสตัลและลำธารเรืองแสง ที่ซึ่งเศษส่วนถูกแปลงร่างเป็นทศนิยมด้วยพลังแห่งฐาน 10, 100 และ 1000',
    learningFocus: 'เปลี่ยนเศษส่วนที่มีตัวส่วนเป็นตัวประกอบของ 10, 100, 1000 ให้เป็นทศนิยม',
    position: { x: -24, y: 0, z: 12 },
    questionCount: 6,
  },
  {
    id: 'bridge',
    order: 2,
    title: 'สะพานเวทมนตร์ทศนิยม',
    subtitle: 'ดินแดนที่ 2 · ทศนิยมสู่เศษส่วนอย่างต่ำ',
    npcName: 'นักเวททศนิยม',
    npcRole: 'จอมเวทแห่งจุดทศนิยม',
    npcKey: 'mage',
    gemName: 'อัญมณีไพลินแห่งความเที่ยงตรง',
    accentHex: '#38bdf8',
    badgeColorClass: 'text-sky-300',
    description:
      'สะพานสายรุ้งเหนือแม่น้ำดวงดาว ที่ต้องใช้เวทมนตร์แปลงทศนิยม 1–3 ตำแหน่งกลับเป็นเศษส่วนอย่างต่ำเพื่อซ่อมทางข้าม',
    learningFocus: 'เปลี่ยนทศนิยม 1–3 ตำแหน่งเป็นเศษส่วนอย่างต่ำและจำนวนคละ',
    position: { x: 0, y: 1.4, z: 2 },
    questionCount: 6,
  },
  {
    id: 'island',
    order: 3,
    title: 'เกาะลอยฟ้ามังกรปริศนา',
    subtitle: 'ดินแดนที่ 3 · เศษส่วนเกินและจำนวนคละ',
    npcName: 'มังกรปริศนา',
    npcRole: 'ผู้พิทักษ์เกาะลอยฟ้า',
    npcKey: 'dragon',
    gemName: 'อัญมณีอเมทิสต์แห่งสมดุล',
    accentHex: '#c084fc',
    badgeColorClass: 'text-purple-300',
    description:
      'เกาะลอยฟ้าท่ามกลางหมู่เมฆสีชมพูม่วง มังกรปริศนาจะทดสอบความคล่องแคล่วในการแปลงเศษส่วนเกินและจำนวนคละ',
    learningFocus: 'เปลี่ยนเศษส่วนเกิน จำนวนคละ และทศนิยมมากกว่า 1 กลับไปมาอย่างแม่นยำ',
    position: { x: 24, y: 3.2, z: -8 },
    questionCount: 6,
  },
  {
    id: 'citadel',
    order: 4,
    title: 'ปราสาทราชาปีศาจแห่งความผิดพลาด',
    subtitle: 'ดินแดนที่ 4 · ศึกชี้ชะตาบอสใหญ่',
    npcName: 'ราชาปีศาจแห่งความผิดพลาด',
    npcRole: 'จ้าวแห่งความสับสนทางตัวเลข',
    npcKey: 'boss',
    gemName: 'มงกุฎทองแห่งอาณาจักรคณิตศาสตร์',
    accentHex: '#f59e0b',
    badgeColorClass: 'text-amber-300',
    description:
      'ป้อมปราการยอดปราสาททองคำทมิฬ รวมพลังอัญมณีทั้ง 3 เพื่อปราบราชาปีศาจด้วยโจทย์ผสมและโจทย์ปัญหา ป.6',
    learningFocus: 'พิชิตโจทย์ผสมแปลงเศษส่วน-ทศนิยม และโจทย์ปัญหาประยุกต์ในชีวิตประจำวัน',
    position: { x: 0, y: 5.0, z: -28 },
    questionCount: 8,
    isBoss: true,
  },
];

export const REALM_MAP: Record<RealmId, RealmDefinition> = REALMS.reduce(
  (acc, realm) => {
    acc[realm.id] = realm;
    return acc;
  },
  {} as Record<RealmId, RealmDefinition>,
);
