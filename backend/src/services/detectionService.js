const fs = require("fs");
const path = require("path");
const {
  companies: defaultCompanies,
  projects: defaultProjects,
} = require("../data/mockData");
const { v4: uuidv4 } = require("uuid");

const STORE_PATH = path.join(__dirname, "..", "data", "store.json");

function loadFromStore() {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, "utf-8");
      const data = JSON.parse(raw);
      return {
        companies: Array.isArray(data.companies) ? data.companies : null,
        projects: Array.isArray(data.projects) ? data.projects : null,
        investigationRecords: Array.isArray(data.investigationRecords)
          ? data.investigationRecords
          : [],
      };
    }
  } catch (e) {
    console.error("读取持久化文件失败，将从默认数据开始:", e.message);
  }
  return { companies: null, projects: null, investigationRecords: [] };
}

function saveToStore({ companies, projects, investigationRecords }) {
  try {
    const dir = path.dirname(STORE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const data = {
      companies: companies || storedCompanies,
      projects: projects || storedProjects,
      investigationRecords:
        investigationRecords !== undefined
          ? investigationRecords
          : storedRecords,
    };
    fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), "utf-8");
  } catch (e) {
    console.error("写入持久化文件失败:", e.message);
  }
}

const persisted = loadFromStore();
let storedCompanies = persisted.companies || defaultCompanies;
let storedProjects = persisted.projects || defaultProjects;
let storedRecords = persisted.investigationRecords || [];

if (!persisted.companies || !persisted.projects) {
  saveToStore({
    companies: storedCompanies,
    projects: storedProjects,
    investigationRecords: storedRecords,
  });
  console.log("已将初始数据写入持久化文件");
}

const companies = storedCompanies;
const projects = storedProjects;
let records = storedRecords;

function getCompanyById(id) {
  return companies.find((c) => c.id === id);
}

function getProjectById(id) {
  return projects.find((p) => p.id === id);
}

function getAllProjects() {
  return projects.map((p) => ({
    ...p,
    bidCompanies: companies.filter((c) => c.bidProjects.includes(p.id)).length,
  }));
}

function getCompaniesByProject(projectId) {
  return companies.filter((c) => c.bidProjects.includes(projectId));
}

function checkLegalPersonOverlap(company1, company2) {
  const issues = [];

  if (company1.legalPerson === company2.legalPerson) {
    issues.push({
      type: "same_legal_person",
      label: "法定代表人相同",
      detail: `两公司法定代表人均为 ${company1.legalPerson}`,
      severity: "high",
    });
  }

  const shareholders1 = company1.shareholders.map((s) => s.name);
  const shareholders2 = company2.shareholders.map((s) => s.name);
  const overlap = shareholders1.filter((s) => shareholders2.includes(s));

  if (overlap.length > 0) {
    const overlapDetails = overlap
      .map((name) => {
        const s1 = company1.shareholders.find((s) => s.name === name);
        const s2 = company2.shareholders.find((s) => s.name === name);
        return `${name}（${company1.name}占股${s1.shareRatio}%，${company2.name}占股${s2.shareRatio}%）`;
      })
      .join("、");

    issues.push({
      type: "shareholder_overlap",
      label: "股东重叠",
      detail: `重叠股东：${overlapDetails}`,
      overlapCount: overlap.length,
      severity: overlap.length >= 2 ? "high" : "medium",
    });
  }

  if (company1.legalPersonIdCard === company2.legalPersonIdCard) {
    issues.push({
      type: "same_id_card",
      label: "法人身份证号相同",
      detail: `法定代表人身份证号一致`,
      severity: "high",
    });
  }

  return issues;
}

function checkContactOverlap(company1, company2) {
  const issues = [];

  const addr1 = company1.address.replace(/\s+/g, "");
  const addr2 = company2.address.replace(/\s+/g, "");

  if (addr1 === addr2) {
    issues.push({
      type: "same_address",
      label: "注册地址完全相同",
      detail: `两公司地址均为 ${company1.address}`,
      severity: "high",
    });
  } else {
    const shortAddr1 = addr1.substring(0, 15);
    const shortAddr2 = addr2.substring(0, 15);
    if (shortAddr1 === shortAddr2 && addr1.length > 15 && addr2.length > 15) {
      issues.push({
        type: "similar_address",
        label: "注册地址高度相似",
        detail: `${company1.name}：${company1.address}\n${company2.name}：${company2.address}`,
        severity: "medium",
      });
    }
  }

  if (company1.phone === company2.phone) {
    issues.push({
      type: "same_phone",
      label: "联系电话相同",
      detail: `两公司联系电话均为 ${company1.phone}`,
      severity: "medium",
    });
  }

  if (company1.contactPhone === company2.contactPhone) {
    issues.push({
      type: "same_contact_phone",
      label: "联系人电话相同",
      detail: `两公司投标联系人均使用电话 ${company1.contactPhone}`,
      severity: "high",
    });
  }

  return issues;
}

function checkBankOverlap(company1, company2) {
  const issues = [];

  if (company1.bankAccount === company2.bankAccount) {
    issues.push({
      type: "same_bank_account",
      label: "保证金账户相同",
      detail: `两公司投标保证金转出账户均为 ${company1.bankAccount}（${company1.bankName}）`,
      severity: "high",
    });
  }

  if (
    company1.bankName === company2.bankName &&
    company1.bankAccount !== company2.bankAccount
  ) {
    issues.push({
      type: "same_bank",
      label: "开户银行相同",
      detail: `两公司开户银行均为 ${company1.bankName}`,
      severity: "low",
    });
  }

  return issues;
}

function checkBidAmountSimilarity(projectId, company1, company2) {
  const issues = [];
  const amount1 = company1.bidAmounts[projectId];
  const amount2 = company2.bidAmounts[projectId];

  if (amount1 && amount2) {
    const diff = Math.abs(amount1 - amount2);
    const avg = (amount1 + amount2) / 2;
    const diffRatio = diff / avg;

    if (diffRatio < 0.01) {
      issues.push({
        type: "bid_amount_similar",
        label: "投标报价高度接近",
        detail: `${company1.name}报价：${amount1.toLocaleString()}元\n${company2.name}报价：${amount2.toLocaleString()}元\n差额：${diff.toLocaleString()}元（差异率${(diffRatio * 100).toFixed(2)}%）`,
        severity: diffRatio < 0.005 ? "high" : "medium",
      });
    }
  }

  return issues;
}

function calculateRiskScore(issues) {
  let score = 0;

  issues.forEach((issue) => {
    switch (issue.severity) {
      case "high":
        score += 30;
        break;
      case "medium":
        score += 15;
        break;
      case "low":
        score += 5;
        break;
      default:
        score += 10;
    }
  });

  return Math.min(score, 100);
}

function getRiskLevel(score) {
  if (score >= 70) return { level: "high", label: "高风险", color: "#f5222d" };
  if (score >= 40)
    return { level: "medium", label: "中风险", color: "#fa8c16" };
  if (score >= 15) return { level: "low", label: "低风险", color: "#faad14" };
  return { level: "none", label: "无关联", color: "#52c41a" };
}

function detectCompanyRelations(projectId) {
  const bidCompanies = getCompaniesByProject(projectId);
  const relations = [];

  for (let i = 0; i < bidCompanies.length; i++) {
    for (let j = i + 1; j < bidCompanies.length; j++) {
      const c1 = bidCompanies[i];
      const c2 = bidCompanies[j];

      const allIssues = [];

      allIssues.push(...checkLegalPersonOverlap(c1, c2));
      allIssues.push(...checkContactOverlap(c1, c2));
      allIssues.push(...checkBankOverlap(c1, c2));
      allIssues.push(...checkBidAmountSimilarity(projectId, c1, c2));

      if (allIssues.length > 0) {
        const score = calculateRiskScore(allIssues);
        const riskLevel = getRiskLevel(score);

        relations.push({
          id: `rel-${c1.id}-${c2.id}`,
          company1: { id: c1.id, name: c1.name },
          company2: { id: c2.id, name: c2.name },
          issues: allIssues,
          riskScore: score,
          riskLevel: riskLevel.level,
          riskLabel: riskLevel.label,
          riskColor: riskLevel.color,
          issueCount: allIssues.length,
        });
      }
    }
  }

  relations.sort((a, b) => b.riskScore - a.riskScore);

  return relations;
}

function findSuspiciousGroups(projectId) {
  const relations = detectCompanyRelations(projectId);
  const bidCompanies = getCompaniesByProject(projectId);

  const highRiskRelations = relations.filter((r) => r.riskScore >= 40);

  const parent = {};
  bidCompanies.forEach((c) => {
    parent[c.id] = c.id;
  });

  function find(x) {
    if (parent[x] !== x) parent[x] = find(parent[x]);
    return parent[x];
  }

  function union(x, y) {
    parent[find(x)] = find(y);
  }

  highRiskRelations.forEach((r) => {
    union(r.company1.id, r.company2.id);
  });

  const groups = {};
  bidCompanies.forEach((c) => {
    const root = find(c.id);
    if (!groups[root]) groups[root] = [];
    groups[root].push(c.id);
  });

  const suspiciousGroups = [];
  let groupId = 1;

  Object.values(groups).forEach((memberIds) => {
    if (memberIds.length >= 2) {
      const members = memberIds.map((id) => {
        const comp = companies.find((c) => c.id === id);
        return { id: comp.id, name: comp.name };
      });

      const groupRelations = highRiskRelations.filter(
        (r) =>
          memberIds.includes(r.company1.id) &&
          memberIds.includes(r.company2.id),
      );

      const avgScore =
        groupRelations.reduce((sum, r) => sum + r.riskScore, 0) /
        groupRelations.length;
      const totalIssues = groupRelations.reduce(
        (sum, r) => sum + r.issueCount,
        0,
      );

      const riskLevel = getRiskLevel(avgScore);

      suspiciousGroups.push({
        id: `group-${projectId}-${groupId++}`,
        name: `疑似围标团伙 ${groupId - 1}`,
        memberCount: members.length,
        members,
        avgRiskScore: Math.round(avgScore),
        riskLevel: riskLevel.level,
        riskLabel: riskLevel.label,
        riskColor: riskLevel.color,
        relationCount: groupRelations.length,
        totalIssues,
      });
    }
  });

  suspiciousGroups.sort((a, b) => b.avgRiskScore - a.avgRiskScore);

  return suspiciousGroups;
}

function getProjectDetail(projectId) {
  const project = getProjectById(projectId);
  if (!project) return null;

  const bidCompanies = getCompaniesByProject(projectId);
  const relations = detectCompanyRelations(projectId);
  const suspiciousGroups = findSuspiciousGroups(projectId);

  const relatedCompanyIds = new Set();
  relations.forEach((r) => {
    relatedCompanyIds.add(r.company1.id);
    relatedCompanyIds.add(r.company2.id);
  });

  const highRiskCount = relations.filter((r) => r.riskLevel === "high").length;
  const mediumRiskCount = relations.filter(
    (r) => r.riskLevel === "medium",
  ).length;
  const lowRiskCount = relations.filter((r) => r.riskLevel === "low").length;

  return {
    ...project,
    bidCompanies: bidCompanies.map((c) => ({
      id: c.id,
      name: c.name,
      bidAmount: c.bidAmounts[projectId],
      hasRelation: relatedCompanyIds.has(c.id),
    })),
    relations,
    suspiciousGroups,
    statistics: {
      totalBidCompanies: bidCompanies.length,
      relatedCompanies: relatedCompanyIds.size,
      totalRelations: relations.length,
      highRiskCount,
      mediumRiskCount,
      lowRiskCount,
      suspiciousGroupCount: suspiciousGroups.length,
    },
  };
}

function getCompanyDetail(companyId) {
  const company = getCompanyById(companyId);
  if (!company) return null;

  const allRelations = [];
  company.bidProjects.forEach((projectId) => {
    const relations = detectCompanyRelations(projectId);
    relations
      .filter((r) => r.company1.id === companyId || r.company2.id === companyId)
      .forEach((r) => {
        allRelations.push({
          ...r,
          projectId,
          projectName: getProjectById(projectId).name,
        });
      });
  });

  const totalRiskScore =
    allRelations.length > 0
      ? Math.round(
          allRelations.reduce((sum, r) => sum + r.riskScore, 0) /
            allRelations.length,
        )
      : 0;

  const riskLevel = getRiskLevel(totalRiskScore);

  return {
    ...company,
    relatedProjects: company.bidProjects.map((pid) => {
      const proj = getProjectById(pid);
      return {
        id: proj.id,
        name: proj.name,
        bidAmount: company.bidAmounts[pid],
      };
    }),
    relations: allRelations,
    overallRiskScore: totalRiskScore,
    overallRiskLevel: riskLevel.level,
    overallRiskLabel: riskLevel.label,
    overallRiskColor: riskLevel.color,
  };
}

function getInvestigationRecords(projectId) {
  return records.filter((r) => r.projectId === projectId);
}

function addInvestigationRecord(record) {
  const newRecord = {
    id: uuidv4(),
    ...record,
    createdAt: new Date().toISOString(),
  };
  records.push(newRecord);
  saveToStore({ investigationRecords: records });
  return newRecord;
}

function updateInvestigationRecord(id, updates) {
  const index = records.findIndex((r) => r.id === id);
  if (index === -1) return null;
  records[index] = {
    ...records[index],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  saveToStore({ investigationRecords: records });
  return records[index];
}

function updateProject(projectId, updates) {
  const index = storedProjects.findIndex((p) => p.id === projectId);
  if (index === -1) return null;
  storedProjects[index] = {
    ...storedProjects[index],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  saveToStore({ projects: storedProjects });
  return storedProjects[index];
}

function updateCompany(companyId, updates) {
  const index = storedCompanies.findIndex((c) => c.id === companyId);
  if (index === -1) return null;
  storedCompanies[index] = {
    ...storedCompanies[index],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  saveToStore({ companies: storedCompanies });
  return storedCompanies[index];
}

function addProject(project) {
  const newProject = {
    id: `proj-${Date.now()}`,
    ...project,
    createdAt: new Date().toISOString(),
  };
  storedProjects.push(newProject);
  saveToStore({ projects: storedProjects });
  return newProject;
}

function addCompany(company) {
  const newCompany = {
    id: `comp-${Date.now()}`,
    ...company,
    createdAt: new Date().toISOString(),
  };
  storedCompanies.push(newCompany);
  saveToStore({ companies: storedCompanies });
  return newCompany;
}

function getAllClues() {
  const allClues = [];
  projects.forEach((project) => {
    const relations = detectCompanyRelations(project.id);
    const groups = findSuspiciousGroups(project.id);
    relations.forEach((r) => {
      allClues.push({
        ...r,
        projectId: project.id,
        projectName: project.name,
        projectNo: project.projectNo,
        clueType: "relation",
      });
    });
    groups.forEach((g) => {
      allClues.push({
        ...g,
        projectId: project.id,
        projectName: project.name,
        projectNo: project.projectNo,
        clueType: "group",
      });
    });
  });
  allClues.sort(
    (a, b) =>
      (b.riskScore || b.avgRiskScore || 0) -
      (a.riskScore || a.avgRiskScore || 0),
  );
  return allClues;
}

function getAllCompanies() {
  return companies.map((company) => {
    let totalRiskScore = 0;
    let relationCount = 0;
    const relatedProjectNames = [];
    company.bidProjects.forEach((projectId) => {
      const relations = detectCompanyRelations(projectId);
      const filtered = relations.filter(
        (r) => r.company1.id === company.id || r.company2.id === company.id,
      );
      relationCount += filtered.length;
      filtered.forEach((r) => {
        totalRiskScore += r.riskScore;
      });
      const proj = getProjectById(projectId);
      if (proj) relatedProjectNames.push({ id: proj.id, name: proj.name });
    });
    const avgRisk =
      relationCount > 0 ? Math.round(totalRiskScore / relationCount) : 0;
    const riskLevel = getRiskLevel(avgRisk);
    return {
      id: company.id,
      name: company.name,
      unifiedSocialCode: company.unifiedSocialCode,
      legalPerson: company.legalPerson,
      address: company.address,
      phone: company.phone,
      contact: company.contact,
      contactPhone: company.contactPhone,
      bidProjectCount: company.bidProjects.length,
      relatedProjects: relatedProjectNames,
      relationCount,
      riskScore: avgRisk,
      riskLevel: riskLevel.level,
      riskLabel: riskLevel.label,
      riskColor: riskLevel.color,
    };
  });
}

module.exports = {
  getAllProjects,
  getProjectById,
  getProjectDetail,
  getCompaniesByProject,
  getCompanyById,
  getCompanyDetail,
  detectCompanyRelations,
  findSuspiciousGroups,
  getInvestigationRecords,
  addInvestigationRecord,
  updateInvestigationRecord,
  getAllClues,
  getAllCompanies,
  updateProject,
  updateCompany,
  addProject,
  addCompany,
};
