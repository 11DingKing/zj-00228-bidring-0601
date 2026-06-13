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
} = require("../data/mockData");

const STORE_PATH = path.join(__dirname, "..", "data", "store.json");

function seedData() {
  const dir = path.dirname(STORE_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  if (fs.existsSync(STORE_PATH)) {
    console.log("📦 数据文件已存在，跳过初始化");
    return;
  }

  const seedData = {
    companies: defaultCompanies,
    projects: defaultProjects,
    investigators: defaultInvestigators,
    assignments: defaultAssignments,
    annotations: defaultAnnotations,
    evidences: defaultEvidences,
    workflowLogs: defaultWorkflowLogs,
    investigationRecords: [],
  };

  fs.writeFileSync(STORE_PATH, JSON.stringify(seedData, null, 2), "utf-8");
  console.log("✅ 样例数据初始化完成");
  console.log(`   - 招标项目: ${defaultProjects.length} 个`);
  console.log(`   - 投标企业: ${defaultCompanies.length} 家`);
  console.log(`   - 核查人员: ${defaultInvestigators.length} 人`);
  console.log(`   - 分派记录: ${defaultAssignments.length} 条`);
  console.log(`   - 线索批注: ${defaultAnnotations.length} 条`);
  console.log(`   - 证据材料: ${defaultEvidences.length} 份`);
  console.log(`   - 流程日志: ${defaultWorkflowLogs.length} 条`);
}

seedData();
