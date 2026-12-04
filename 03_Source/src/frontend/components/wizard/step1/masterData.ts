/**
 * ตัวเลือก Dropdown สำหรับหน้าจอเปิดรายการ Client / Agent / Source
 *
 * หมายเหตุสำคัญ: ค่าทั้งหมดในไฟล์นี้เป็น "ข้อมูลตัวอย่างสำหรับ Demo"
 * ของจริงต้องดึงจาก Deves Master Management ผ่าน API
 * (ดู Open Issues ในเอกสาร docs/Intake_Step1_Client_Agent_Source.md)
 */

import { ClientType } from '../../../types/domain';

export interface Option {
  value: string;
  label: string;
}

const opt = (list: string[]): Option[] => list.map((v) => ({ value: v, label: v }));

// ---------------------------------------------------------------- ร่วมกัน

export const BRANCHES: Option[] = [
  { value: '000', label: '000 - สำนักงานใหญ่' },
  { value: '101', label: '101 - สาขากรุงเทพ (สุรวงศ์)' },
  { value: '201', label: '201 - สาขาเชียงใหม่' },
  { value: '301', label: '301 - สาขาขอนแก่น' },
  { value: '401', label: '401 - สาขาหาดใหญ่' },
  { value: '501', label: '501 - สาขาชลบุรี' },
];

export const DEPARTMENT_CODES: Option[] = [
  { value: 'D01', label: 'D01 - ฝ่ายธุรกิจสาขา' },
  { value: 'D02', label: 'D02 - ฝ่ายธุรกิจสำนักงานใหญ่' },
  { value: 'D03', label: 'D03 - ฝ่ายบริหารจัดการเบี้ยประกันภัย' },
  { value: 'D04', label: 'D04 - ฝ่ายการตลาดตัวแทน' },
  { value: 'D05', label: 'D05 - ฝ่ายธุรกิจนายหน้า' },
];

export const BANKS: Option[] = [
  { value: 'KBANK', label: 'KBANK - ธนาคารกสิกรไทย' },
  { value: 'SCB', label: 'SCB - ธนาคารไทยพาณิชย์' },
  { value: 'BBL', label: 'BBL - ธนาคารกรุงเทพ' },
  { value: 'KTB', label: 'KTB - ธนาคารกรุงไทย' },
  { value: 'BAY', label: 'BAY - ธนาคารกรุงศรีอยุธยา' },
  { value: 'TTB', label: 'TTB - ธนาคารทหารไทยธนชาต' },
];

export const YES_NO: Option[] = [
  { value: 'Y', label: 'Y - ใช่' },
  { value: 'N', label: 'N - ไม่ใช่' },
];

export const LANGUAGES: Option[] = [
  { value: 'Thai', label: 'Thai - ภาษาไทย' },
  { value: 'English', label: 'English - ภาษาอังกฤษ' },
];

export const COUNTRIES: Option[] = [
  { value: 'TH', label: 'TH - ไทย' },
  { value: 'SG', label: 'SG - สิงคโปร์' },
  { value: 'JP', label: 'JP - ญี่ปุ่น' },
  { value: 'US', label: 'US - สหรัฐอเมริกา' },
  { value: 'CN', label: 'CN - จีน' },
];

export const NATIONALITIES: Option[] = [
  { value: 'ไทย', label: 'ไทย' },
  { value: 'สิงคโปร์', label: 'สิงคโปร์' },
  { value: 'ญี่ปุ่น', label: 'ญี่ปุ่น' },
  { value: 'อื่น ๆ', label: 'อื่น ๆ' },
];

// ---------------------------------------------------------------- Client

export const CLIENT_STATUSES: Option[] = [
  { value: 'Active', label: 'Active - ใช้งาน' },
  { value: 'Deceased Confirmed', label: 'Deceased Confirmed - ยืนยันการเสียชีวิต' },
  { value: 'Death Notified', label: 'Death Notified - แจ้งการเสียชีวิต' },
  { value: 'บุคคลที่ถูกกำหนด', label: 'บุคคลที่ถูกกำหนด (ปปง.)' },
  { value: 'Cancel Client', label: 'Cancel Client - ยกเลิก Client' },
];

export const TITLES_PERSONAL: Option[] = opt(['นาย', 'นาง', 'นางสาว', 'ด.ช.', 'ด.ญ.']);

export const TITLES_CORPORATE: Option[] = [
  { value: 'บจก.', label: 'บจก. - บริษัทจำกัด' },
  { value: 'บมจ.', label: 'บมจ. - บริษัทมหาชนจำกัด' },
  { value: 'หจก.', label: 'หจก. - ห้างหุ้นส่วนจำกัด' },
  { value: 'หสน.', label: 'หสน. - ห้างหุ้นส่วนสามัญนิติบุคคล' },
  { value: 'มูลนิธิ', label: 'มูลนิธิ' },
  { value: 'สมาคม', label: 'สมาคม' },
];

export const GENDERS: Option[] = opt(['ชาย', 'หญิง']);

export const MARITAL_STATUSES: Option[] = opt(['โสด', 'สมรส', 'หย่า', 'หม้าย', 'แยกกันอยู่']);

/** ตาม Deves Master */
export const NAME_FORMATS: Option[] = [
  { value: 'SGN', label: 'in surname then given name fm' },
  { value: 'GNS', label: 'in given name then surname fm' },
  { value: 'SGA', label: 'surname + given name + salutation' },
];

// ---------------------------------------------------------------- ที่อยู่

interface SubDistrict {
  name: string;
  postalCode: string;
}

/** จังหวัด -> อำเภอ/เขต -> ตำบล/แขวง + รหัสไปรษณีย์ (ตัวอย่างสำหรับ Demo) */
export const ADDRESS_TREE: Record<string, Record<string, SubDistrict[]>> = {
  กรุงเทพมหานคร: {
    'เขตปทุมวัน': [
      { name: 'แขวงลุมพินี', postalCode: '10330' },
      { name: 'แขวงรองเมือง', postalCode: '10330' },
      { name: 'แขวงวังใหม่', postalCode: '10330' },
    ],
    'เขตจตุจักร': [
      { name: 'แขวงลาดยาว', postalCode: '10900' },
      { name: 'แขวงจอมพล', postalCode: '10900' },
      { name: 'แขวงจันทรเกษม', postalCode: '10900' },
    ],
    'เขตสาทร': [
      { name: 'แขวงทุ่งมหาเมฆ', postalCode: '10120' },
      { name: 'แขวงยานนาวา', postalCode: '10120' },
    ],
  },
  นนทบุรี: {
    'อำเภอเมืองนนทบุรี': [
      { name: 'ตำบลบางกระสอ', postalCode: '11000' },
      { name: 'ตำบลท่าทราย', postalCode: '11000' },
    ],
    'อำเภอปากเกร็ด': [
      { name: 'ตำบลปากเกร็ด', postalCode: '11120' },
      { name: 'ตำบลบางตลาด', postalCode: '11120' },
    ],
  },
  เชียงใหม่: {
    'อำเภอเมืองเชียงใหม่': [
      { name: 'ตำบลศรีภูมิ', postalCode: '50200' },
      { name: 'ตำบลสุเทพ', postalCode: '50200' },
    ],
    'อำเภอหางดง': [{ name: 'ตำบลหางดง', postalCode: '50230' }],
  },
  ชลบุรี: {
    'อำเภอเมืองชลบุรี': [
      { name: 'ตำบลบางปลาสร้อย', postalCode: '20000' },
      { name: 'ตำบลเสม็ด', postalCode: '20000' },
    ],
    'อำเภอบางละมุง': [{ name: 'ตำบลหนองปรือ', postalCode: '20150' }],
  },
};

export const PROVINCES: Option[] = Object.keys(ADDRESS_TREE).map((p) => ({ value: p, label: p }));

export const getDistricts = (province?: string): Option[] =>
  province && ADDRESS_TREE[province]
    ? Object.keys(ADDRESS_TREE[province]).map((d) => ({ value: d, label: d }))
    : [];

export const getSubDistricts = (province?: string, district?: string): Option[] =>
  province && district && ADDRESS_TREE[province]?.[district]
    ? ADDRESS_TREE[province][district].map((s) => ({ value: s.name, label: s.name }))
    : [];

export const lookupPostalCode = (
  province?: string,
  district?: string,
  subDistrict?: string
): string => {
  if (!province || !district || !subDistrict) return '';
  const found = ADDRESS_TREE[province]?.[district]?.find((s) => s.name === subDistrict);
  return found ? found.postalCode : '';
};

// ---------------------------------------------------------------- Agent

export const AGENT_ACCOUNT_TYPES: Option[] = [
  { value: 'AG', label: 'AG - ตัวแทนประกันวินาศภัย' },
  { value: 'BR', label: 'BR - นายหน้าประกันวินาศภัย' },
  { value: 'BA', label: 'BA - ธนาคาร (Bancassurance)' },
  { value: 'EM', label: 'EM - พนักงานบริษัท' },
  { value: 'LE', label: 'LE - ตัวแทนนิติบุคคล' },
];

/** Agent ข้อ 18: Agent Type กำหนดอัตโนมัติจาก Account Type (ข้อ 2) */
export const AGENT_TYPE_BY_ACCOUNT_TYPE: Record<string, string> = {
  AG: 'Agent - ตัวแทน',
  BR: 'Broker - นายหน้า',
  BA: 'Bank - ธนาคาร',
  EM: 'Staff - พนักงาน',
  LE: 'Corporate Agent - ตัวแทนนิติบุคคล',
};

export const AGENT_GROUPS: Option[] = [
  { value: 'G1', label: 'G1 - ตัวแทนรายบุคคล' },
  { value: 'G2', label: 'G2 - ตัวแทนนิติบุคคล' },
  { value: 'G3', label: 'G3 - นายหน้ารายย่อย' },
  { value: 'G4', label: 'G4 - นายหน้าองค์กร' },
];

export const DAYS_CREDIT: Option[] = [
  { value: '15', label: '15 วัน' },
  { value: '30', label: '30 วัน' },
  { value: '45', label: '45 วัน' },
  { value: '60', label: '60 วัน' },
];

export const DISTRIBUTION_CHANNELS: Option[] = [
  { value: 'AG', label: 'AG - ตัวแทน' },
  { value: 'BR', label: 'BR - นายหน้า' },
  { value: 'BA', label: 'BA - ธนาคาร' },
  { value: 'DM', label: 'DM - ขายตรง' },
  { value: 'OL', label: 'OL - ออนไลน์' },
];

export const SETTLEMENT_BASES: Option[] = [
  { value: 'Gross', label: 'Gross - หักค่าบำเหน็จภายหลัง' },
  { value: 'Net', label: 'Net - หักค่าบำเหน็จทันที' },
];

export const AGENT_STATUSES: Option[] = [
  { value: 'Active', label: 'Active - ใช้งาน' },
  { value: 'Suspended', label: 'Suspended - ระงับการใช้งาน' },
  { value: 'Inactive', label: 'Inactive - ไม่ใช้งาน' },
];

export const REPORTING_LEVELS: Option[] = [
  { value: 'L1', label: 'L1 - ระดับสาขา' },
  { value: 'L2', label: 'L2 - ระดับภาค' },
  { value: 'L3', label: 'L3 - ระดับสำนักงานใหญ่' },
];

export const AREAS: Option[] = [
  { value: 'BKK', label: 'BKK - กรุงเทพและปริมณฑล' },
  { value: 'NTH', label: 'NTH - ภาคเหนือ' },
  { value: 'NE', label: 'NE - ภาคตะวันออกเฉียงเหนือ' },
  { value: 'CTR', label: 'CTR - ภาคกลาง' },
  { value: 'STH', label: 'STH - ภาคใต้' },
  { value: 'EST', label: 'EST - ภาคตะวันออก' },
];

export const SOURCE_OF_BUSINESS: Option[] = [
  { value: 'DIRECT', label: 'DIRECT - ธุรกิจตรง' },
  { value: 'AGENT', label: 'AGENT - ผ่านตัวแทน' },
  { value: 'BROKER', label: 'BROKER - ผ่านนายหน้า' },
  { value: 'BANC', label: 'BANC - ผ่านธนาคาร' },
];

export const STATEMENT_OS_OPTIONS: Option[] = [
  { value: 'Y', label: 'Y - แสดงยอดค้างชำระ' },
  { value: 'N', label: 'N - ไม่แสดงยอดค้างชำระ' },
];

// ---------------------------------------------------------------- Source

export const SOURCE_GROUPS: Option[] = [
  { value: 'S1', label: 'S1 - กลุ่มตัวแทน' },
  { value: 'S2', label: 'S2 - กลุ่มนายหน้า' },
  { value: 'S3', label: 'S3 - กลุ่มพนักงาน' },
  { value: 'S4', label: 'S4 - กลุ่มพันธมิตรธุรกิจ' },
];

export const SOURCE_TYPES: Option[] = [
  { value: 'AG', label: 'AG - ตัวแทน' },
  { value: 'BR', label: 'BR - นายหน้า' },
  { value: 'EM', label: 'EM - พนักงานเทเวศ' },
  { value: 'PT', label: 'PT - พันธมิตร' },
];

export const SOURCE_DATA_STATUSES: Option[] = [
  { value: 'Active', label: 'Active - ใช้งาน' },
  { value: 'Pending', label: 'Pending - รอดำเนินการ' },
  { value: 'Inactive', label: 'Inactive - ไม่ใช้งาน' },
];

export const SOURCE_TITLE_CATEGORIES: Option[] = [
  { value: 'Corporate', label: 'นิติบุคคล' },
  { value: 'Personal', label: 'บุคคล' },
  { value: 'DevesStaff', label: 'พนักงานเทเวศ' },
];

export const OIC_CHANNELS: Option[] = [
  { value: 'OIC-AG', label: 'ตัวแทนประกันวินาศภัย' },
  { value: 'OIC-BR', label: 'นายหน้าประกันวินาศภัย' },
  { value: 'OIC-BA', label: 'ธนาคาร' },
  { value: 'OIC-DM', label: 'การตลาดแบบตรง (Direct Marketing)' },
  { value: 'OIC-OL', label: 'ช่องทางอิเล็กทรอนิกส์' },
  { value: 'OIC-WI', label: 'ช่องทางอื่น (Walk-in)' },
];

export const COMPANY_CHANNELS: Option[] = [
  { value: 'C-AG', label: 'ช่องทางตัวแทน' },
  { value: 'C-BR', label: 'ช่องทางนายหน้า' },
  { value: 'C-BANC', label: 'ช่องทางธนาคาร' },
  { value: 'C-CORP', label: 'ช่องทางลูกค้าองค์กร' },
  { value: 'C-ONL', label: 'ช่องทางออนไลน์' },
];

export const BROKER_TYPES: Option[] = [
  { value: 'B-IND', label: 'นายหน้าบุคคลธรรมดา' },
  { value: 'B-CORP', label: 'นายหน้านิติบุคคล' },
];

export const CREDIT_TERMS: Option[] = [
  { value: '15', label: '15 วัน' },
  { value: '30', label: '30 วัน' },
  { value: '31', label: '31 วัน' },
  { value: '45', label: '45 วัน' },
  { value: '60', label: '60 วัน' },
];

export const HANDLE_CODES: Option[] = [
  { value: 'H01', label: 'H01 - สาขากรุงเทพ' },
  { value: 'H02', label: 'H02 - สาขาภูมิภาค' },
  { value: 'H03', label: 'H03 - สำนักงานใหญ่' },
];

// ---------------------------------------------------------------- Demo lookup

export interface DemoClientRecord {
  clientNo: string;
  clientType: ClientType;
  displayName: string;
  branchCode: string;
  taxId: string;
  phone: string;
  titleTh: string;
  firstName: string;
  lastName: string;
}

/** ทะเบียน Client ตัวอย่างสำหรับทดสอบปุ่ม "ค้นหา" ในโหมดระบุเลข Client */
export const DEMO_CLIENT_DIRECTORY: DemoClientRecord[] = [
  {
    clientNo: 'CL-0001234',
    clientType: 'Personal',
    displayName: 'นาย สมชาย ใจดี',
    branchCode: '101',
    taxId: '1100400012345',
    phone: '0812345678',
    titleTh: 'นาย',
    firstName: 'สมชาย',
    lastName: 'ใจดี',
  },
  {
    clientNo: 'CL-0005678',
    clientType: 'Corporate',
    displayName: 'บจก. สยามอินชัวร์ โบรกเกอร์',
    branchCode: '000',
    taxId: '0105540012345',
    phone: '021234567',
    titleTh: 'บจก.',
    firstName: 'สยามอินชัวร์ โบรกเกอร์',
    lastName: '',
  },
  {
    clientNo: 'CL-0009012',
    clientType: 'Personal',
    displayName: 'นางสาว วิภา รักเรียน',
    branchCode: '201',
    taxId: '3509900123456',
    phone: '0898765432',
    titleTh: 'นางสาว',
    firstName: 'วิภา',
    lastName: 'รักเรียน',
  },
];

export interface DemoAgentRecord {
  agentNo: string;
  displayName: string;
  accountType: string;
  branchCode: string;
  taxId: string;
}

/** ทะเบียน Agent ตัวอย่างสำหรับทดสอบปุ่ม "ค้นหา" ในโหมดระบุเลข Agent */
export const DEMO_AGENT_DIRECTORY: DemoAgentRecord[] = [
  {
    agentNo: 'AG-100045',
    displayName: 'นาย สมชาย ใจดี',
    accountType: 'AG',
    branchCode: '101',
    taxId: '1100400012345',
  },
  {
    agentNo: 'BR-200088',
    displayName: 'บจก. สยามอินชัวร์ โบรกเกอร์',
    accountType: 'BR',
    branchCode: '000',
    taxId: '0105540012345',
  },
  {
    agentNo: 'AG-100777',
    displayName: 'นางสาว วิภา รักเรียน',
    accountType: 'AG',
    branchCode: '201',
    taxId: '3509900123456',
  },
];
