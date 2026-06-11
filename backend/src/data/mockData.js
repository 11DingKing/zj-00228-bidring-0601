const { v4: uuidv4 } = require('uuid');

const projects = [
  {
    id: 'proj-001',
    name: '市第一人民医院2024年度药品集中采购项目',
    projectNo: 'YDCG-2024-001',
    budget: 5800000,
    publishDate: '2024-03-15',
    bidDeadline: '2024-04-05',
    status: 'bidding',
    purchaser: '市第一人民医院',
    purchaseContent: '抗生素、心血管药物、消化系统药物等',
    bidCount: 8
  },
  {
    id: 'proj-002',
    name: '市中心医院医疗设备采购项目',
    projectNo: 'YDCG-2024-002',
    budget: 12500000,
    publishDate: '2024-03-20',
    bidDeadline: '2024-04-10',
    status: 'bidding',
    purchaser: '市中心医院',
    purchaseContent: 'CT设备、MRI设备、超声诊断仪等',
    bidCount: 6
  },
  {
    id: 'proj-003',
    name: '市中医院中药材及饮片采购项目',
    projectNo: 'YDCG-2024-003',
    budget: 3200000,
    publishDate: '2024-03-25',
    bidDeadline: '2024-04-15',
    status: 'bidding',
    purchaser: '市中医院',
    purchaseContent: '中药材、中药饮片、中药配方颗粒等',
    bidCount: 7
  },
  {
    id: 'proj-004',
    name: '市妇幼保健院医用耗材采购项目',
    projectNo: 'YDCG-2024-004',
    budget: 2100000,
    publishDate: '2024-04-01',
    bidDeadline: '2024-04-20',
    status: 'bidding',
    purchaser: '市妇幼保健院',
    purchaseContent: '一次性耗材、输液器具、手术器械等',
    bidCount: 9
  }
];

const companies = [
  {
    id: 'comp-001',
    name: '康泰医药有限公司',
    unifiedSocialCode: '91310000MA1K3XXXXX',
    legalPerson: '张伟',
    legalPersonIdCard: '310101198001011234',
    shareholders: [
      { name: '张伟', shareRatio: 60 },
      { name: '李娜', shareRatio: 40 }
    ],
    address: '上海市浦东新区张江路100号医药大厦A座1501',
    phone: '021-58881234',
    contact: '王经理',
    contactPhone: '13812345678',
    bankAccount: '6222021234567890123',
    bankName: '中国工商银行上海市张江支行',
    bidProjects: ['proj-001', 'proj-002', 'proj-004'],
    bidAmounts: {
      'proj-001': 5680000,
      'proj-002': 12350000,
      'proj-004': 2050000
    }
  },
  {
    id: 'comp-002',
    name: '华仁药业股份有限公司',
    unifiedSocialCode: '91310000MA1K3YYYYY',
    legalPerson: '李娜',
    legalPersonIdCard: '310102198203152345',
    shareholders: [
      { name: '李娜', shareRatio: 55 },
      { name: '陈明', shareRatio: 45 }
    ],
    address: '上海市浦东新区张江路100号医药大厦B座1203',
    phone: '021-58885678',
    contact: '刘总',
    contactPhone: '13987654321',
    bankAccount: '6222021234567890456',
    bankName: '中国工商银行上海市张江支行',
    bidProjects: ['proj-001', 'proj-003'],
    bidAmounts: {
      'proj-001': 5695000,
      'proj-003': 3150000
    }
  },
  {
    id: 'comp-003',
    name: '盛康医疗科技有限公司',
    unifiedSocialCode: '91310000MA1K3ZZZZZ',
    legalPerson: '陈明',
    legalPersonIdCard: '310103197812203456',
    shareholders: [
      { name: '陈明', shareRatio: 70 },
      { name: '张伟', shareRatio: 30 }
    ],
    address: '上海市浦东新区张江路100号医药大厦C座1805',
    phone: '021-58889012',
    contact: '赵经理',
    contactPhone: '13612349876',
    bankAccount: '6222021234567890789',
    bankName: '中国工商银行上海市张江支行',
    bidProjects: ['proj-001', 'proj-002', 'proj-003'],
    bidAmounts: {
      'proj-001': 5690000,
      'proj-002': 12450000,
      'proj-003': 3180000
    }
  },
  {
    id: 'comp-004',
    name: '益民药业集团',
    unifiedSocialCode: '91320000MA1N1AAAAA',
    legalPerson: '刘强',
    legalPersonIdCard: '320101197506011234',
    shareholders: [
      { name: '刘强', shareRatio: 51 },
      { name: '王芳', shareRatio: 49 }
    ],
    address: '南京市鼓楼区中山北路200号药业大厦',
    phone: '025-86661234',
    contact: '陈经理',
    contactPhone: '13788886666',
    bankAccount: '6228481234567890123',
    bankName: '中国农业银行南京分行',
    bidProjects: ['proj-001', 'proj-002', 'proj-004'],
    bidAmounts: {
      'proj-001': 5500000,
      'proj-002': 11800000,
      'proj-004': 1980000
    }
  },
  {
    id: 'comp-005',
    name: '恒健医疗器械有限公司',
    unifiedSocialCode: '91320000MA1N1BBBBB',
    legalPerson: '王芳',
    legalPersonIdCard: '320102198010102345',
    shareholders: [
      { name: '王芳', shareRatio: 60 },
      { name: '刘强', shareRatio: 40 }
    ],
    address: '南京市鼓楼区中山北路200号药业大厦辅楼',
    phone: '025-86665678',
    contact: '孙总',
    contactPhone: '13966668888',
    bankAccount: '6228481234567890456',
    bankName: '中国农业银行南京分行',
    bidProjects: ['proj-002', 'proj-003', 'proj-004'],
    bidAmounts: {
      'proj-002': 11900000,
      'proj-003': 3050000,
      'proj-004': 2010000
    }
  },
  {
    id: 'comp-006',
    name: '仁和医药商贸有限公司',
    unifiedSocialCode: '91330000MA2P2CCCCC',
    legalPerson: '杨光',
    legalPersonIdCard: '330101198203123456',
    shareholders: [
      { name: '杨光', shareRatio: 100 }
    ],
    address: '杭州市西湖区文三路300号科技大厦',
    phone: '0571-88881234',
    contact: '周经理',
    contactPhone: '13512345678',
    bankAccount: '6217001234567890123',
    bankName: '中国建设银行杭州分行',
    bidProjects: ['proj-001', 'proj-003'],
    bidAmounts: {
      'proj-001': 5450000,
      'proj-003': 2980000
    }
  },
  {
    id: 'comp-007',
    name: '国药控股华东分公司',
    unifiedSocialCode: '91310000MA1K3DDDDD',
    legalPerson: '黄志明',
    legalPersonIdCard: '310104197009084567',
    shareholders: [
      { name: '国药控股股份有限公司', shareRatio: 100 }
    ],
    address: '上海市静安区南京西路888号恒隆广场',
    phone: '021-62888888',
    contact: '林总',
    contactPhone: '13800008888',
    bankAccount: '6222081234567890123',
    bankName: '中国工商银行上海分行营业部',
    bidProjects: ['proj-001', 'proj-002', 'proj-003', 'proj-004'],
    bidAmounts: {
      'proj-001': 5300000,
      'proj-002': 11000000,
      'proj-003': 2800000,
      'proj-004': 1850000
    }
  },
  {
    id: 'comp-008',
    name: '嘉和医疗用品有限公司',
    unifiedSocialCode: '91320000MA1N1EEEEE',
    legalPerson: '吴强',
    legalPersonIdCard: '320103197912123456',
    shareholders: [
      { name: '吴强', shareRatio: 70 },
      { name: '郑丽', shareRatio: 30 }
    ],
    address: '苏州市工业园区星海街150号',
    phone: '0512-66661234',
    contact: '钱经理',
    contactPhone: '13912345678',
    bankAccount: '6222021234567890123',
    bankName: '中国工商银行上海市张江支行',
    bidProjects: ['proj-001', 'proj-002', 'proj-004'],
    bidAmounts: {
      'proj-001': 5650000,
      'proj-002': 12250000,
      'proj-004': 2030000
    }
  },
  {
    id: 'comp-009',
    name: '瑞康生物科技有限公司',
    unifiedSocialCode: '91330000MA2P2FFFFF',
    legalPerson: '郑丽',
    legalPersonIdCard: '320104198502023456',
    shareholders: [
      { name: '郑丽', shareRatio: 55 },
      { name: '吴强', shareRatio: 45 }
    ],
    address: '杭州市滨江区江南大道500号',
    phone: '0571-86665678',
    contact: '冯经理',
    contactPhone: '13756781234',
    bankAccount: '6222021234567890123',
    bankName: '中国工商银行上海市张江支行',
    bidProjects: ['proj-001', 'proj-003', 'proj-004'],
    bidAmounts: {
      'proj-001': 5670000,
      'proj-003': 3120000,
      'proj-004': 2045000
    }
  },
  {
    id: 'comp-010',
    name: '康健大药房连锁有限公司',
    unifiedSocialCode: '91330000MA2P2GGGGG',
    legalPerson: '何伟',
    legalPersonIdCard: '330105197611112345',
    shareholders: [
      { name: '何伟', shareRatio: 80 },
      { name: '徐静', shareRatio: 20 }
    ],
    address: '宁波市海曙区中山西路100号',
    phone: '0574-87771234',
    contact: '蒋经理',
    contactPhone: '13588887777',
    bankAccount: '6214831234567890',
    bankName: '招商银行宁波分行',
    bidProjects: ['proj-002', 'proj-003'],
    bidAmounts: {
      'proj-002': 12100000,
      'proj-003': 3000000
    }
  },
  {
    id: 'comp-011',
    name: '普济医药有限公司',
    unifiedSocialCode: '91310000MA1K3HHHHH',
    legalPerson: '徐静',
    legalPersonIdCard: '330203198805053456',
    shareholders: [
      { name: '徐静', shareRatio: 65 },
      { name: '何伟', shareRatio: 35 }
    ],
    address: '宁波市鄞州区钱湖北路200号',
    phone: '0574-87775678',
    contact: '韩经理',
    contactPhone: '13677778888',
    bankAccount: '6214831234567890',
    bankName: '招商银行宁波分行',
    bidProjects: ['proj-001', 'proj-002', 'proj-004'],
    bidAmounts: {
      'proj-001': 5660000,
      'proj-002': 12300000,
      'proj-004': 2035000
    }
  },
  {
    id: 'comp-012',
    name: '天元医疗器械有限公司',
    unifiedSocialCode: '91320000MA1N1IIIII',
    legalPerson: '曹明',
    legalPersonIdCard: '320202197202023456',
    shareholders: [
      { name: '曹明', shareRatio: 100 }
    ],
    address: '无锡市梁溪区解放西路300号',
    phone: '0510-88881234',
    contact: '秦经理',
    contactPhone: '13855556666',
    bankAccount: '6227001234567890123',
    bankName: '中国建设银行无锡分行',
    bidProjects: ['proj-002', 'proj-004'],
    bidAmounts: {
      'proj-002': 10800000,
      'proj-004': 1820000
    }
  }
];

const investigationRecords = [];

module.exports = { projects, companies, investigationRecords };
