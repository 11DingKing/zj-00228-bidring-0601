const express = require("express");
const router = express.Router();
const detectionService = require("../services/detectionService");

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

module.exports = router;
