const fs = require("fs");
const path = require("path");
const { v4: uuidv4 } = require("uuid");

const STORE_PATH = path.join(__dirname, "..", "data", "store.json");

const DEFAULT_DIMENSIONS = [
  {
    key: "same_legal_person",
    label: "法定代表人相同",
    category: "legal",
    categoryLabel: "法人股东类",
    weight: 30,
    enabled: true,
  },
  {
    key: "shareholder_overlap",
    label: "股东重叠",
    category: "legal",
    categoryLabel: "法人股东类",
    weight: 25,
    enabled: true,
  },
  {
    key: "same_id_card",
    label: "法人身份证号相同",
    category: "legal",
    categoryLabel: "法人股东类",
    weight: 35,
    enabled: true,
  },
  {
    key: "same_address",
    label: "注册地址完全相同",
    category: "contact",
    categoryLabel: "地址联系类",
    weight: 25,
    enabled: true,
  },
  {
    key: "similar_address",
    label: "注册地址高度相似",
    category: "contact",
    categoryLabel: "地址联系类",
    weight: 15,
    enabled: true,
  },
  {
    key: "same_phone",
    label: "联系电话相同",
    category: "contact",
    categoryLabel: "地址联系类",
    weight: 15,
    enabled: true,
  },
  {
    key: "same_contact_phone",
    label: "联系人电话相同",
    category: "contact",
    categoryLabel: "地址联系类",
    weight: 25,
    enabled: true,
  },
  {
    key: "same_bank_account",
    label: "保证金账户相同",
    category: "bank",
    categoryLabel: "资金账户类",
    weight: 35,
    enabled: true,
  },
  {
    key: "same_bank",
    label: "开户银行相同",
    category: "bank",
    categoryLabel: "资金账户类",
    weight: 8,
    enabled: true,
  },
  {
    key: "bid_amount_similar",
    label: "投标报价高度接近",
    category: "bid",
    categoryLabel: "报价行为类",
    weight: 25,
    enabled: true,
  },
];

const DEFAULT_THRESHOLDS = {
  highRisk: 70,
  mediumRisk: 40,
  lowRisk: 15,
  suspiciousGroup: 40,
};

function loadFromStore() {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, "utf-8");
      const data = JSON.parse(raw);
      return {
        ruleConfig: data.ruleConfig || null,
        ruleHistory: Array.isArray(data.ruleHistory) ? data.ruleHistory : [],
      };
    }
  } catch (e) {
    console.error("读取规则配置失败:", e.message);
  }
  return { ruleConfig: null, ruleHistory: [] };
}

function saveToStore({ ruleConfig, ruleHistory }) {
  try {
    const dir = path.dirname(STORE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const raw = fs.readFileSync(STORE_PATH, "utf-8");
    const data = JSON.parse(raw);
    if (ruleConfig !== undefined) data.ruleConfig = ruleConfig;
    if (ruleHistory !== undefined) data.ruleHistory = ruleHistory;
    fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), "utf-8");
  } catch (e) {
    console.error("写入规则配置失败:", e.message);
  }
}

function createDefaultRule() {
  return {
    id: `rule-${uuidv4()}`,
    name: "默认规则",
    description: "系统默认围标团伙判定规则",
    dimensions: DEFAULT_DIMENSIONS,
    thresholds: { ...DEFAULT_THRESHOLDS },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    isActive: true,
  };
}

const persisted = loadFromStore();
let currentRule = persisted.ruleConfig;
let ruleHistory = persisted.ruleHistory;

if (!currentRule) {
  currentRule = createDefaultRule();
  ruleHistory = [{ ...currentRule }];
  saveToStore({ ruleConfig: currentRule, ruleHistory });
  console.log("已初始化默认规则配置");
}

function getCurrentRule() {
  return JSON.parse(JSON.stringify(currentRule));
}

function getRuleHistory() {
  return JSON.parse(JSON.stringify(ruleHistory));
}

function getDimensionWeightMap() {
  const weightMap = {};
  currentRule.dimensions.forEach((d) => {
    if (d.enabled) {
      weightMap[d.key] = d.weight;
    }
  });
  return weightMap;
}

function getThresholds() {
  return { ...currentRule.thresholds };
}

function getEnabledDimensions() {
  return currentRule.dimensions.filter((d) => d.enabled);
}

function updateRule(updateData) {
  const oldRule = { ...currentRule };
  oldRule.isActive = false;

  const now = new Date().toISOString();
  const newRule = {
    ...currentRule,
    id: `rule-${uuidv4()}`,
    name: updateData.name || currentRule.name,
    description: updateData.description || currentRule.description,
    dimensions: updateData.dimensions || currentRule.dimensions,
    thresholds: updateData.thresholds
      ? { ...currentRule.thresholds, ...updateData.thresholds }
      : currentRule.thresholds,
    createdAt: currentRule.createdAt,
    updatedAt: now,
    isActive: true,
  };

  const weightSum = newRule.dimensions
    .filter((d) => d.enabled)
    .reduce((sum, d) => sum + d.weight, 0);
  if (weightSum < newRule.thresholds.highRisk) {
    return {
      success: false,
      message: "已启用维度的权重总和不得低于高风险阈值",
    };
  }

  if (
    newRule.thresholds.highRisk <= newRule.thresholds.mediumRisk ||
    newRule.thresholds.mediumRisk <= newRule.thresholds.lowRisk
  ) {
    return {
      success: false,
      message: "风险阈值必须满足：高风险 > 中风险 > 低风险",
    };
  }

  if (newRule.thresholds.suspiciousGroup < newRule.thresholds.lowRisk) {
    return {
      success: false,
      message: "团伙判定阈值不得低于低风险阈值",
    };
  }

  const lastHistory = ruleHistory[ruleHistory.length - 1];
  if (lastHistory && lastHistory.isActive) {
    ruleHistory[ruleHistory.length - 1] = { ...lastHistory, isActive: false };
  }

  currentRule = newRule;
  ruleHistory.push({ ...newRule });

  saveToStore({ ruleConfig: currentRule, ruleHistory });

  return { success: true, data: newRule };
}

function resetToDefault() {
  const newRule = createDefaultRule();

  const lastHistory = ruleHistory[ruleHistory.length - 1];
  if (lastHistory && lastHistory.isActive) {
    ruleHistory[ruleHistory.length - 1] = { ...lastHistory, isActive: false };
  }

  currentRule = newRule;
  ruleHistory.push({ ...newRule });

  saveToStore({ ruleConfig: currentRule, ruleHistory });

  return { success: true, data: newRule };
}

function getDimensionCategories() {
  const categories = {};
  currentRule.dimensions.forEach((d) => {
    if (!categories[d.category]) {
      categories[d.category] = d.categoryLabel;
    }
  });
  return categories;
}

module.exports = {
  getCurrentRule,
  getRuleHistory,
  getDimensionWeightMap,
  getThresholds,
  getEnabledDimensions,
  updateRule,
  resetToDefault,
  getDimensionCategories,
};
