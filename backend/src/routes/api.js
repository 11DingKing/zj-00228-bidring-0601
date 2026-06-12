const express = require("express");
const router = express.Router();
const detectionService = require("../services/detectionService");
const ruleService = require("../services/ruleService");

router.get("/projects", (req, res) => {
  try {
    const projects = detectionService.getAllProjects();
    res.json({ success: true, data: projects });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get("/clues", (req, res) => {
  try {
    const clues = detectionService.getAllClues();
    res.json({ success: true, data: clues });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get("/companies", (req, res) => {
  try {
    const companies = detectionService.getAllCompanies();
    res.json({ success: true, data: companies });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get("/projects/:id", (req, res) => {
  try {
    const project = detectionService.getProjectDetail(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, message: "项目不存在" });
    }
    res.json({ success: true, data: project });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get("/projects/:id/relations", (req, res) => {
  try {
    const relations = detectionService.detectCompanyRelations(req.params.id);
    res.json({ success: true, data: relations });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get("/projects/:id/groups", (req, res) => {
  try {
    const groups = detectionService.findSuspiciousGroups(req.params.id);
    res.json({ success: true, data: groups });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get("/companies/:id", (req, res) => {
  try {
    const company = detectionService.getCompanyDetail(req.params.id);
    if (!company) {
      return res.status(404).json({ success: false, message: "企业不存在" });
    }
    res.json({ success: true, data: company });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get("/projects/:id/investigations", (req, res) => {
  try {
    const records = detectionService.getInvestigationRecords(req.params.id);
    res.json({ success: true, data: records });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post("/investigations", (req, res) => {
  try {
    const record = detectionService.addInvestigationRecord(req.body);
    res.json({ success: true, data: record });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put("/investigations/:id", (req, res) => {
  try {
    const record = detectionService.updateInvestigationRecord(
      req.params.id,
      req.body,
    );
    if (!record) {
      return res.status(404).json({ success: false, message: "记录不存在" });
    }
    res.json({ success: true, data: record });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put("/projects/:id", (req, res) => {
  try {
    const project = detectionService.updateProject(req.params.id, req.body);
    if (!project) {
      return res.status(404).json({ success: false, message: "项目不存在" });
    }
    res.json({ success: true, data: project });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post("/projects", (req, res) => {
  try {
    const project = detectionService.addProject(req.body);
    res.json({ success: true, data: project });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put("/companies/:id", (req, res) => {
  try {
    const company = detectionService.updateCompany(req.params.id, req.body);
    if (!company) {
      return res.status(404).json({ success: false, message: "企业不存在" });
    }
    res.json({ success: true, data: company });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post("/companies", (req, res) => {
  try {
    const company = detectionService.addCompany(req.body);
    res.json({ success: true, data: company });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get("/investigators", (req, res) => {
  try {
    const investigators = detectionService.getInvestigators();
    res.json({ success: true, data: investigators });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get("/assignments", (req, res) => {
  try {
    const { assigneeId, assignerId, clueId, status } = req.query;
    const assignments = detectionService.getAssignments({
      assigneeId,
      assignerId,
      clueId,
      status,
    });
    res.json({ success: true, data: assignments });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get("/assignments/:id", (req, res) => {
  try {
    const assignment = detectionService.getAssignmentById(req.params.id);
    if (!assignment) {
      return res
        .status(404)
        .json({ success: false, message: "分派记录不存在" });
    }
    res.json({ success: true, data: assignment });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post("/assignments", (req, res) => {
  try {
    const assignment = detectionService.createAssignment(req.body);
    res.json({ success: true, data: assignment });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put("/assignments/:id", (req, res) => {
  try {
    const assignment = detectionService.updateAssignment(
      req.params.id,
      req.body,
    );
    if (!assignment) {
      return res
        .status(404)
        .json({ success: false, message: "分派记录不存在" });
    }
    res.json({ success: true, data: assignment });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post("/assignments/:id/transition", (req, res) => {
  try {
    const { action, userId, remark } = req.body;
    const result = detectionService.transitionWorkflow(
      req.params.id,
      action,
      userId,
      remark,
    );
    if (!result.success) {
      return res.status(400).json({ success: false, message: result.message });
    }
    res.json({ success: true, data: result.data, log: result.log });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get("/annotations", (req, res) => {
  try {
    const { clueId, userId } = req.query;
    const annotations = detectionService.getAnnotations({ clueId, userId });
    res.json({ success: true, data: annotations });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post("/annotations", (req, res) => {
  try {
    const annotation = detectionService.createAnnotation(req.body);
    res.json({ success: true, data: annotation });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get("/evidences", (req, res) => {
  try {
    const { clueId, userId } = req.query;
    const evidences = detectionService.getEvidences({ clueId, userId });
    res.json({ success: true, data: evidences });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post("/evidences", (req, res) => {
  try {
    const evidence = detectionService.createEvidence(req.body);
    res.json({ success: true, data: evidence });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get("/workflow-logs", (req, res) => {
  try {
    const { clueId } = req.query;
    const logs = detectionService.getWorkflowLogs({ clueId });
    res.json({ success: true, data: logs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get("/workflow/constants", (req, res) => {
  try {
    const constants = detectionService.getWorkflowConstants();
    res.json({ success: true, data: constants });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get("/rules/current", (req, res) => {
  try {
    const rule = ruleService.getCurrentRule();
    res.json({ success: true, data: rule });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get("/rules/history", (req, res) => {
  try {
    const history = ruleService.getRuleHistory();
    res.json({ success: true, data: history });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put("/rules", (req, res) => {
  try {
    const result = ruleService.updateRule(req.body);
    if (!result.success) {
      return res.status(400).json({ success: false, message: result.message });
    }
    res.json({ success: true, data: result.data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post("/rules/reset", (req, res) => {
  try {
    const result = ruleService.resetToDefault();
    res.json({ success: true, data: result.data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get("/rules/dimensions", (req, res) => {
  try {
    const dimensions = ruleService.getEnabledDimensions();
    res.json({ success: true, data: dimensions });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
