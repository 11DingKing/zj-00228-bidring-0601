const fs = require("fs");
const path = require("path");
const {
  companies: defaultCompanies,
  projects: defaultProjects,
  investigators: defaultInvestigators,
  assignments: defaultAssignments,
  annotations: defaultAnnotations,
  evidences: defaultEvidences,
  workflowLogs: defaultWorkflowLogs,
  WORKFLOW_STATUS,
  WORKFLOW_STATUS_LABELS,
  WORKFLOW_STATUS_COLORS,
} = require("../data/mockData");
const { v4: uuidv4 } = require("uuid");
const ruleService = require("./ruleService");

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
        assignments: Array.isArray(data.assignments) ? data.assignments : null,
        annotations: Array.isArray(data.annotations) ? data.annotations : null,
        evidences: Array.isArray(data.evidences) ? data.evidences : null,
        workflowLogs: Array.isArray(data.workflowLogs)
          ? data.workflowLogs
          : null,
      };
    }
  } catch (e) {
    console.error("读取持久化文件失败，将从默认数据开始:", e.message);
  }
  return {
    companies: null,
    projects: null,
    investigationRecords: [],
    assignments: null,
    annotations: null,
    evidences: null,
    workflowLogs: null,
  };
}

function saveToStore({
  companies,
  projects,
  investigationRecords,
  assignments,
  annotations,
  evidences,
  workflowLogs,
}) {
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
      assignments: assignments !== undefined ? assignments : storedAssignments,
      annotations: annotations !== undefined ? annotations : storedAnnotations,
      evidences: evidences !== undefined ? evidences : storedEvidences,
      workflowLogs:
        workflowLogs !== undefined ? workflowLogs : storedWorkflowLogs,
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
let storedAssignments = persisted.assignments || defaultAssignments;
let storedAnnotations = persisted.annotations || defaultAnnotations;
let storedEvidences = persisted.evidences || defaultEvidences;
let storedWorkflowLogs = persisted.workflowLogs || defaultWorkflowLogs;

if (
  !persisted.companies ||
  !persisted.projects ||
  !persisted.assignments ||
  !persisted.annotations ||
  !persisted.evidences ||
  !persisted.workflowLogs
) {
  saveToStore({
    companies: storedCompanies,
    projects: storedProjects,
    investigationRecords: storedRecords,
    assignments: storedAssignments,
    annotations: storedAnnotations,
    evidences: storedEvidences,
    workflowLogs: storedWorkflowLogs,
  });
  console.log("已将初始数据写入持久化文件");
}

const companies = storedCompanies;
const projects = storedProjects;
const investigators = defaultInvestigators;
let records = storedRecords;
let assignments = storedAssignments;
let annotations = storedAnnotations;
let evidences = storedEvidences;
let workflowLogs = storedWorkflowLogs;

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
  const weightMap = ruleService.getDimensionWeightMap();
  const currentRule = ruleService.getCurrentRule();
  let score = 0;
  const scoreDetails = [];

  issues.forEach((issue) => {
    const weight = weightMap[issue.type];
    if (weight !== undefined && weight > 0) {
      score += weight;
      const dimension = currentRule.dimensions.find(
        (d) => d.key === issue.type,
      );
      scoreDetails.push({
        dimensionKey: issue.type,
        dimensionLabel: dimension?.label || issue.label,
        category: dimension?.category,
        categoryLabel: dimension?.categoryLabel,
        weight: weight,
        severity: issue.severity,
        detail: issue.detail,
      });
    }
  });

  const maxScore = Object.values(weightMap).reduce((sum, w) => sum + w, 0);

  return {
    score: Math.min(score, maxScore),
    maxScore,
    scoreDetails,
  };
}

function getRiskLevel(score) {
  const thresholds = ruleService.getThresholds();
  if (score >= thresholds.highRisk)
    return { level: "high", label: "高风险", color: "#f5222d" };
  if (score >= thresholds.mediumRisk)
    return { level: "medium", label: "中风险", color: "#fa8c16" };
  if (score >= thresholds.lowRisk)
    return { level: "low", label: "低风险", color: "#faad14" };
  return { level: "none", label: "无关联", color: "#52c41a" };
}

function detectCompanyRelations(projectId) {
  const bidCompanies = getCompaniesByProject(projectId);
  const relations = [];
  const currentRule = ruleService.getCurrentRule();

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
        const { score, maxScore, scoreDetails } = calculateRiskScore(allIssues);
        const riskLevel = getRiskLevel(score);

        if (score > 0) {
          relations.push({
            id: `rel-${c1.id}-${c2.id}`,
            company1: { id: c1.id, name: c1.name },
            company2: { id: c2.id, name: c2.name },
            issues: allIssues,
            riskScore: score,
            maxRiskScore: maxScore,
            riskLevel: riskLevel.level,
            riskLabel: riskLevel.label,
            riskColor: riskLevel.color,
            issueCount: allIssues.length,
            scoreDetails,
            ruleId: currentRule.id,
            ruleName: currentRule.name,
          });
        }
      }
    }
  }

  relations.sort((a, b) => b.riskScore - a.riskScore);

  return relations;
}

function findSuspiciousGroups(projectId) {
  const relations = detectCompanyRelations(projectId);
  const bidCompanies = getCompaniesByProject(projectId);
  const thresholds = ruleService.getThresholds();
  const currentRule = ruleService.getCurrentRule();

  const highRiskRelations = relations.filter(
    (r) => r.riskScore >= thresholds.suspiciousGroup,
  );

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

      const aggregatedScoreDetails = {};
      groupRelations.forEach((r) => {
        r.scoreDetails.forEach((sd) => {
          if (!aggregatedScoreDetails[sd.dimensionKey]) {
            aggregatedScoreDetails[sd.dimensionKey] = {
              dimensionKey: sd.dimensionKey,
              dimensionLabel: sd.dimensionLabel,
              category: sd.category,
              categoryLabel: sd.categoryLabel,
              weight: sd.weight,
              hitCount: 0,
              totalWeight: 0,
              details: [],
            };
          }
          aggregatedScoreDetails[sd.dimensionKey].hitCount++;
          aggregatedScoreDetails[sd.dimensionKey].totalWeight += sd.weight;
          aggregatedScoreDetails[sd.dimensionKey].details.push({
            relationId: r.id,
            company1Name: r.company1.name,
            company2Name: r.company2.name,
            detail: sd.detail,
            weight: sd.weight,
          });
        });
      });

      const groupScoreDetails = Object.values(aggregatedScoreDetails).sort(
        (a, b) => b.totalWeight - a.totalWeight,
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
        scoreDetails: groupScoreDetails,
        ruleId: currentRule.id,
        ruleName: currentRule.name,
        relations: groupRelations,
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

function getInvestigators() {
  return investigators;
}

function getInvestigatorById(id) {
  return investigators.find((i) => i.id === id);
}

function getAssignments(params = {}) {
  let result = [...assignments];
  if (params.assigneeId) {
    result = result.filter((a) => a.assigneeId === params.assigneeId);
  }
  if (params.assignerId) {
    result = result.filter((a) => a.assignerId === params.assignerId);
  }
  if (params.clueId) {
    result = result.filter((a) => a.clueId === params.clueId);
  }
  if (params.status) {
    result = result.filter((a) => a.status === params.status);
  }
  result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return result.map(enrichAssignment);
}

function getAssignmentById(id) {
  const a = assignments.find((x) => x.id === id);
  return a ? enrichAssignment(a) : null;
}

function enrichAssignment(a) {
  const assignee = getInvestigatorById(a.assigneeId);
  const assigner = getInvestigatorById(a.assignerId);
  const project = projects.find((p) => {
    if (a.clueType === "group") {
      return a.clueId.includes(p.id);
    }
    return false;
  });
  return {
    ...a,
    assigneeName: assignee?.name || a.assigneeId,
    assigneeTitle: assignee?.title,
    assigneeDepartment: assignee?.department,
    assignerName: assigner?.name || a.assignerId,
    statusLabel: WORKFLOW_STATUS_LABELS[a.status] || a.status,
    statusColor: WORKFLOW_STATUS_COLORS[a.status] || "#999",
  };
}

function createAssignment(data) {
  const now = new Date().toISOString();
  const newAssignment = {
    id: `assign-${Date.now()}`,
    clueId: data.clueId,
    clueType: data.clueType,
    assigneeId: data.assigneeId,
    assignerId: data.assignerId,
    priority: data.priority || "medium",
    deadline: data.deadline,
    description: data.description || "",
    createdAt: now,
    status: WORKFLOW_STATUS.PRELIMINARY_CHECK,
  };
  assignments.push(newAssignment);

  const log = {
    id: `wf-${Date.now()}`,
    clueId: data.clueId,
    clueType: data.clueType,
    userId: data.assignerId,
    userName: getInvestigatorById(data.assignerId)?.name || data.assignerId,
    action: "assign",
    fromStatus: WORKFLOW_STATUS.PENDING,
    toStatus: WORKFLOW_STATUS.PRELIMINARY_CHECK,
    remark:
      data.description ||
      `分派给 ${getInvestigatorById(data.assigneeId)?.name}`,
    createdAt: now,
  };
  workflowLogs.push(log);

  saveToStore({ assignments, workflowLogs });
  return enrichAssignment(newAssignment);
}

function updateAssignment(id, data) {
  const idx = assignments.findIndex((a) => a.id === id);
  if (idx === -1) return null;
  assignments[idx] = { ...assignments[idx], ...data };
  saveToStore({ assignments });
  return enrichAssignment(assignments[idx]);
}

function getAnnotations(params = {}) {
  let result = [...annotations];
  if (params.clueId) {
    result = result.filter((a) => a.clueId === params.clueId);
  }
  if (params.userId) {
    result = result.filter((a) => a.userId === params.userId);
  }
  result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return result;
}

function createAnnotation(data) {
  const user = getInvestigatorById(data.userId);
  const newAnno = {
    id: `anno-${Date.now()}`,
    clueId: data.clueId,
    clueType: data.clueType,
    userId: data.userId,
    userName: user?.name || data.userId,
    type: data.type || "note",
    content: data.content,
    createdAt: new Date().toISOString(),
  };
  annotations.push(newAnno);
  saveToStore({ annotations });
  return newAnno;
}

function getEvidences(params = {}) {
  let result = [...evidences];
  if (params.clueId) {
    result = result.filter((e) => e.clueId === params.clueId);
  }
  if (params.userId) {
    result = result.filter((e) => e.userId === params.userId);
  }
  result.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
  return result;
}

function createEvidence(data) {
  const user = getInvestigatorById(data.userId);
  const newEvid = {
    id: `evid-${Date.now()}`,
    clueId: data.clueId,
    clueType: data.clueType,
    userId: data.userId,
    userName: user?.name || data.userId,
    fileName: data.fileName,
    fileType: data.fileType || "other",
    fileSize: data.fileSize || 0,
    uploadUrl: data.uploadUrl || "#",
    description: data.description || "",
    uploadedAt: new Date().toISOString(),
  };
  evidences.push(newEvid);
  saveToStore({ evidences });
  return newEvid;
}

function getWorkflowLogs(params = {}) {
  let result = [...workflowLogs];
  if (params.clueId) {
    result = result.filter((l) => l.clueId === params.clueId);
  }
  result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return result;
}

function transitionWorkflow(assignmentId, action, userId, remark = "") {
  const idx = assignments.findIndex((a) => a.id === assignmentId);
  if (idx === -1) return { success: false, message: "分派记录不存在" };

  const a = assignments[idx];
  const user = getInvestigatorById(userId);
  const transitions = {
    submit_review: {
      from: WORKFLOW_STATUS.PRELIMINARY_CHECK,
      to: WORKFLOW_STATUS.PRELIMINARY_DONE,
    },
    review_start: {
      from: WORKFLOW_STATUS.PRELIMINARY_DONE,
      to: WORKFLOW_STATUS.REVIEW_CHECK,
    },
    confirm: {
      from: WORKFLOW_STATUS.REVIEW_CHECK,
      to: WORKFLOW_STATUS.REVIEW_DONE,
    },
    dismiss: {
      from: WORKFLOW_STATUS.REVIEW_CHECK,
      to: WORKFLOW_STATUS.REVIEW_DONE,
    },
    final_confirm: {
      from: WORKFLOW_STATUS.REVIEW_DONE,
      to: WORKFLOW_STATUS.CONFIRMED,
    },
    final_dismiss: {
      from: WORKFLOW_STATUS.REVIEW_DONE,
      to: WORKFLOW_STATUS.DISMISSED,
    },
    reopen: {
      from: [
        WORKFLOW_STATUS.PRELIMINARY_DONE,
        WORKFLOW_STATUS.REVIEW_DONE,
        WORKFLOW_STATUS.CONFIRMED,
        WORKFLOW_STATUS.DISMISSED,
      ],
      to: WORKFLOW_STATUS.PRELIMINARY_CHECK,
    },
  };

  const t = transitions[action];
  if (!t) return { success: false, message: "非法操作" };

  const fromValid = Array.isArray(t.from)
    ? t.from.includes(a.status)
    : t.from === a.status;
  if (!fromValid) {
    return {
      success: false,
      message: `当前状态 ${WORKFLOW_STATUS_LABELS[a.status]} 不允许执行该操作`,
    };
  }

  const fromStatus = a.status;
  assignments[idx].status = t.to;

  const log = {
    id: `wf-${Date.now()}`,
    clueId: a.clueId,
    clueType: a.clueType,
    userId,
    userName: user?.name || userId,
    action,
    fromStatus,
    toStatus: t.to,
    remark,
    createdAt: new Date().toISOString(),
  };
  workflowLogs.push(log);

  saveToStore({ assignments, workflowLogs });
  return { success: true, data: enrichAssignment(assignments[idx]), log };
}

function getWorkflowConstants() {
  return {
    WORKFLOW_STATUS,
    WORKFLOW_STATUS_LABELS,
    WORKFLOW_STATUS_COLORS,
  };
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
  getInvestigators,
  getInvestigatorById,
  getAssignments,
  getAssignmentById,
  createAssignment,
  updateAssignment,
  getAnnotations,
  createAnnotation,
  getEvidences,
  createEvidence,
  getWorkflowLogs,
  transitionWorkflow,
  getWorkflowConstants,
};
