import { RealmDefinition, RealmId } from '../types/game';

export const REALMS: RealmDefinition[] = [
  {
    id: 'valley',
    order: 1,
    title: 'ผจญภัยเริ่มต้น',
    subtitle: 'ด่านที่ 1 · ระดับง่าย (5 ข้อ)',
    npcName: 'ผู้พิทักษ์เศษส่วน',
    npcRole: 'ผู้เฝ้าประตูศิลาตัวเลข',
    npcKey: 'guardian',
    gemName: 'อัญมณีมรกตแห่งจุดเริ่มต้น',
    accentHex: '#10b981',
    badgeColorClass: 'text-emerald-300',
    description:
      'ดินแดนทุ่งหญ้าคริสตัลและลำธารเรืองแสง เริ่มต้นฝึกแปลงเศษส่วนพื้นฐานและทศนิยมอย่างง่าย (ตัวส่วน 2, 4, 5, 10)',
    learningFocus: 'แปลงเศษส่วนและทศนิยมพื้นฐานระดับง่าย (5 ข้อ)',
    position: { x: -24, y: 0, z: 12 },
    questionCount: 5,
  },
  {
    id: 'bridge',
    order: 2,
    title: 'พิชิตความท้าทาย',
    subtitle: 'ด่านที่ 2 · ระดับปานกลาง (5 ข้อ)',
    npcName: 'นักเวททศนิยม',
    npcRole: 'จอมเวทแห่งจุดทศนิยม',
    npcKey: 'mage',
    gemName: 'อัญมณีไพลินแห่งความเที่ยงตรง',
    accentHex: '#38bdf8',
    badgeColorClass: 'text-sky-300',
    description:
      'สะพานสายรุ้งเหนือแม่น้ำดวงดาว ท้าทายด้วยทศนิยม 2–3 ตำแหน่ง การทอนเป็นเศษส่วนอย่างต่ำ และจำนวนคละระดับปานกลาง',
    learningFocus: 'แปลงเศษส่วน-ทศนิยม 2–3 ตำแหน่งและเศษส่วนอย่างต่ำระดับปานกลาง (5 ข้อ)',
    position: { x: 0, y: 1.4, z: 2 },
    questionCount: 5,
  },
  {
    id: 'citadel',
    order: 3,
    title: 'ดินแดนสุดท้าย',
    subtitle: 'ด่านที่ 3 · ระดับท้าทายสูงสุด (5 ข้อ)',
    npcName: 'ราชาปีศาจแห่งความผิดพลาด',
    npcRole: 'จ้าวแห่งปราสาทตัวเลข',
    npcKey: 'boss',
    gemName: 'มงกุฎทองแห่งอาณาจักรคณิตศาสตร์',
    accentHex: '#f59e0b',
    badgeColorClass: 'text-amber-300',
    description:
      'ป้อมปราการยอดปราสาททองคำทมิฬ ศึกชี้ชะตาด้วยเศษส่วนเกิน จำนวนคละ ทศนิยม 3 ตำแหน่ง และโจทย์ปัญหาประยุกต์ ป.6',
    learningFocus: 'พิชิตเศษส่วนเกิน จำนวนคละ และโจทย์ปัญหาประยุกต์ระดับยาก (5 ข้อ)',
    position: { x: 0, y: 5.0, z: -28 },
    questionCount: 5,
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
