// prisma/seed.ts
import { PrismaClient, Role, BranchStatus } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

const BRANCHES = [
  { code: 'B1',  name: 'สาขา B1 (สาขาหลัก)',     address: 'สำนักงานใหญ่' },
  { code: 'B3',  name: 'สาขา B3',                 address: '' },
  { code: 'B4',  name: 'สาขา B4',                 address: '' },
  { code: 'B5',  name: 'สาขา B5',                 address: '' },
  { code: 'B6',  name: 'สาขา B6',                 address: '' },
  { code: 'HM',  name: 'สาขา HM (ห้วยแม้ว)',      address: 'ห้วยแม้ว' },
  { code: 'FM',  name: 'สาขา FM (ฝั่งมิตร)',      address: 'ฝั่งมิตร' },
  { code: 'RY',  name: 'สาขา RY (ระยอง)',         address: 'ระยอง' },
  { code: 'CP',  name: 'สาขา CP (เซ็นทรัลพลาซา)', address: 'เซ็นทรัลพลาซา' },
  { code: 'IT',  name: 'สาขา IT (ไอทีสแควร์)',    address: 'ไอทีสแควร์' },
  { code: 'KK',  name: 'สาขา KK (ขอนแก่น)',       address: 'ขอนแก่น' },
  { code: 'LW',  name: 'สาขา LW',                 address: '' },
  { code: 'WK',  name: 'สาขา WK',                 address: '' },
  { code: 'JT1', name: 'สาขา JT1 (จันทบุรี 1)',   address: 'จันทบุรี' },
  { code: 'JT2', name: 'สาขา JT2 (จันทบุรี 2)',   address: 'จันทบุรี' },
  { code: 'JT3', name: 'สาขา JT3 (จันทบุรี 3)',   address: 'จันทบุรี' },
  { code: 'JT4', name: 'สาขา JT4 (จันทบุรี 4)',   address: 'จันทบุรี' },
  { code: 'JT5', name: 'สาขา JT5 (จันทบุรี 5)',   address: 'จันทบุรี' },
  { code: 'JT6', name: 'สาขา JT6 (จันทบุรี 6)',   address: 'จันทบุรี' },
  { code: 'JT7', name: 'สาขา JT7 (จันทบุรี 7)',   address: 'จันทบุรี' },
  { code: 'PP1', name: 'สาขา PP1 (พัทยา 1)',       address: 'พัทยา' },
  { code: 'PP2', name: 'สาขา PP2 (พัทยา 2)',       address: 'พัทยา' },
  { code: 'CB',  name: 'สาขา CB (ชลบุรี)',         address: 'ชลบุรี' },
  { code: 'MB',  name: 'สาขา MB',                  address: '' },
  { code: 'M',   name: 'สาขา M',                   address: '' },
  { code: 'FL',  name: 'สาขา FL',                  address: '' },
]

const STAFF_DATA = [
  { nick: 'ADMIN', name: 'ผู้ดูแลระบบ', role: Role.ADMIN,   branch: 'B1', password: 'admin1234' },
  { nick: 'TU',    name: '',            role: Role.MANAGER, branch: 'B1', password: 'tu' },
  { nick: 'KOH',   name: '',            role: Role.MANAGER, branch: 'B3', password: 'koh' },
  { nick: 'MINNY', name: '',            role: Role.MANAGER, branch: 'B4', password: 'minny' },
  { nick: 'YAI',   name: '',            role: Role.MANAGER, branch: 'B5', password: 'yai' },
  { nick: 'PUI',   name: '',            role: Role.MANAGER, branch: 'B6', password: 'pui' },
  { nick: 'LOM',   name: '',            role: Role.MANAGER, branch: 'HM', password: 'lom' },
  { nick: 'BELL',  name: '',            role: Role.MANAGER, branch: 'FM', password: 'bell' },
  { nick: 'JOE2',  name: '',            role: Role.MANAGER, branch: 'RY', password: 'joe2' },
  { nick: 'TUM',   name: '',            role: Role.STAFF,   branch: 'CP', password: 'tum' },
  { nick: 'PLE',   name: '',            role: Role.STAFF,   branch: 'IT', password: 'ple' },
  { nick: 'KID',   name: '',            role: Role.MANAGER, branch: 'KK', password: 'kid' },
  { nick: 'FAI',   name: '',            role: Role.MANAGER, branch: 'JT2', password: 'fai' },
  { nick: 'MAY',   name: '',            role: Role.MANAGER, branch: 'PP1', password: 'may' },
  { nick: 'NOTT',  name: '',            role: Role.MANAGER, branch: 'CB',  password: 'nott' },
  { nick: 'JANE',  name: '',            role: Role.STAFF,   branch: 'B1',  password: 'jane' },
  { nick: 'BELL2', name: '',            role: Role.STAFF,   branch: 'B1',  password: 'bell2' },
]

const CURRENCIES_DATA = [
  { code: 'USD',  flag: '🇺🇸', name: 'ดอลลาร์สหรัฐ',          group: 'major', buy: 35.25, sell: 35.75 },
  { code: 'USDm', flag: '🇺🇸', name: 'ดอลลาร์สหรัฐ (กลาง)',   group: 'major', tier: 'm', parent: 'USD', buy: 35.15, sell: 35.65 },
  { code: 'USDs', flag: '🇺🇸', name: 'ดอลลาร์สหรัฐ (เล็ก)',   group: 'major', tier: 's', parent: 'USD', buy: 34.90, sell: 35.40 },
  { code: 'EUR',  flag: '🇪🇺', name: 'ยูโร',                   group: 'major', buy: 38.50, sell: 39.20 },
  { code: 'GBP',  flag: '🇬🇧', name: 'ปอนด์อังกฤษ',           group: 'major', buy: 44.10, sell: 45.00 },
  { code: 'AUD',  flag: '🇦🇺', name: 'ดอลลาร์ออสเตรเลีย',     group: 'major', buy: 22.40, sell: 22.95 },
  { code: 'JPY',  flag: '🇯🇵', name: 'เยนญี่ปุ่น',             group: 'major', buy: 0.237, sell: 0.244 },
  { code: 'SGD',  flag: '🇸🇬', name: 'ดอลลาร์สิงคโปร์',       group: 'asia',  buy: 26.30, sell: 26.80 },
  { code: 'CHF',  flag: '🇨🇭', name: 'ฟรังก์สวิส',             group: 'major', buy: 39.80, sell: 40.50 },
  { code: 'HKD',  flag: '🇭🇰', name: 'ดอลลาร์ฮ่องกง',         group: 'asia',  buy: 4.51,  sell: 4.60 },
  { code: 'NZD',  flag: '🇳🇿', name: 'ดอลลาร์นิวซีแลนด์',     group: 'major', buy: 21.10, sell: 21.60 },
  { code: 'CAD',  flag: '🇨🇦', name: 'ดอลลาร์แคนาดา',         group: 'major', buy: 25.80, sell: 26.30 },
  { code: 'DKK',  flag: '🇩🇰', name: 'โครนเดนมาร์ก',           group: 'major', buy: 5.10,  sell: 5.25 },
  { code: 'NOK',  flag: '🇳🇴', name: 'โครนนอร์เวย์',           group: 'major', buy: 3.30,  sell: 3.42 },
  { code: 'SEK',  flag: '🇸🇪', name: 'โครนสวีเดน',             group: 'major', buy: 3.20,  sell: 3.32 },
  { code: 'CNY',  flag: '🇨🇳', name: 'หยวนจีน',               group: 'asia',  buy: 4.83,  sell: 4.96 },
  { code: 'CNYm', flag: '🇨🇳', name: 'หยวนจีน (กลาง)',        group: 'asia',  tier: 'm', parent: 'CNY', buy: 4.78, sell: 4.91 },
  { code: 'CNYs', flag: '🇨🇳', name: 'หยวนจีน (เล็ก)',        group: 'asia',  tier: 's', parent: 'CNY', buy: 4.70, sell: 4.83 },
  { code: 'MYR',  flag: '🇲🇾', name: 'ริงกิตมาเลเซีย',         group: 'asia',  buy: 7.52,  sell: 7.72 },
  { code: 'TWD',  flag: '🇹🇼', name: 'ดอลลาร์ไต้หวัน',        group: 'asia',  buy: 1.09,  sell: 1.12 },
  { code: 'KRW',  flag: '🇰🇷', name: 'วอนเกาหลี',             group: 'asia',  buy: 0.0265, sell: 0.0272 },
  { code: 'INR',  flag: '🇮🇳', name: 'รูปีอินเดีย',            group: 'asia',  buy: 0.421,  sell: 0.435 },
  { code: 'AED',  flag: '🇦🇪', name: 'เดอร์แฮมยูเออี',         group: 'mid',   buy: 9.55,  sell: 9.75 },
  { code: 'SAR',  flag: '🇸🇦', name: 'ริยาลซาอุดีอาระเบีย',   group: 'mid',   buy: 9.30,  sell: 9.50 },
  { code: 'KWD',  flag: '🇰🇼', name: 'ดีนาร์คูเวต',            group: 'mid',   buy: 113.00, sell: 115.50 },
  { code: 'IDR',  flag: '🇮🇩', name: 'รูเปียห์อินโดนีเซีย',   group: 'asia',  buy: 0.0022, sell: 0.0024 },
  { code: 'VND',  flag: '🇻🇳', name: 'ดองเวียดนาม',            group: 'asia',  buy: 0.00141, sell: 0.00148 },
  { code: 'PHP',  flag: '🇵🇭', name: 'เปโซฟิลิปปินส์',         group: 'asia',  buy: 0.618,  sell: 0.635 },
  { code: 'MMK',  flag: '🇲🇲', name: 'จ๊าดเมียนมา',            group: 'asia',  buy: 0.0165, sell: 0.0175 },
  { code: 'MOP',  flag: '🇲🇴', name: 'ปาตากามาเก๊า',           group: 'asia',  buy: 4.35,  sell: 4.48 },
]

async function main() {
  console.log('🌱 Seeding database...')

  // 1. Branches
  console.log('📍 Creating branches...')
  const branchMap: Record<string, string> = {}
  for (const b of BRANCHES) {
    const branch = await prisma.branch.upsert({
      where: { code: b.code },
      update: { name: b.name, address: b.address },
      create: { code: b.code, name: b.name, address: b.address },
    })
    branchMap[b.code] = branch.id
  }
  console.log(`  ✓ ${BRANCHES.length} branches`)

  // 2. Currencies
  console.log('💱 Creating currencies...')
  const currencyMap: Record<string, string> = {}
  for (let i = 0; i < CURRENCIES_DATA.length; i++) {
    const c = CURRENCIES_DATA[i] as any
    const cur = await prisma.currency.upsert({
      where: { code: c.code },
      update: { flag: c.flag, name: c.name, group: c.group, tier: c.tier ?? '', parent: c.parent ?? '', sortOrder: i },
      create: { code: c.code, flag: c.flag, name: c.name, group: c.group, tier: c.tier ?? '', parent: c.parent ?? '', sortOrder: i },
    })
    currencyMap[c.code] = cur.id

    // Create initial rate
    await prisma.rate.create({
      data: {
        currencyId: cur.id,
        buyRate: c.buy,
        sellRate: c.sell,
        createdBy: 'seed',
      }
    })
  }
  console.log(`  ✓ ${CURRENCIES_DATA.length} currencies with initial rates`)

  // 3. Staff
  console.log('👥 Creating staff...')
  for (const s of STAFF_DATA) {
    const hash = await bcrypt.hash(s.password, 12)
    const branchId = branchMap[s.branch]
    if (!branchId) continue
    await prisma.staff.upsert({
      where: { nick: s.nick },
      update: { role: s.role, branchId },
      create: {
        nick: s.nick, name: s.name, email: `${s.nick.toLowerCase()}@ttcurrency.com`,
        passwordHash: hash, role: s.role, branchId,
      },
    })
  }
  console.log(`  ✓ ${STAFF_DATA.length} staff members`)

  console.log('\n✅ Seed complete!')
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  console.log('Login credentials:')
  console.log('  Admin:   ADMIN   / admin1234')
  console.log('  Manager: TU      / tu')
  console.log('  Staff:   JANE    / jane')
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
}

main()
  .catch(e => { console.error(e); process.exit(1) })
  .finally(async () => { await prisma.$disconnect() })
