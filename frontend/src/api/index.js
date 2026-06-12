import axios from "axios";

const api = axios.create({
  baseURL: "/api",
  timeout: 10000,
});

api.interceptors.response.use(
  (response) => {
    if (response.data.success) {
      return response.data.data;
    }
    return Promise.reject(new Error(response.data.message || "请求失败"));
  },
  (error) => {
    return Promise.reject(error);
  },
);

export const getProjects = () => api.get("/projects");
export const getProjectDetail = (id) => api.get(`/projects/${id}`);
export const getProjectRelations = (id) => api.get(`/projects/${id}/relations`);
export const getProjectGroups = (id) => api.get(`/projects/${id}/groups`);
export const getCompanyDetail = (id) => api.get(`/companies/${id}`);
export const getClues = () => api.get("/clues");
export const getCompanies = () => api.get("/companies");
export const getInvestigations = (projectId) =>
  api.get(`/projects/${projectId}/investigations`);
export const addInvestigation = (data) => api.post("/investigations", data);
export const updateInvestigation = (id, data) =>
  api.put(`/investigations/${id}`, data);
export const updateProject = (id, data) => api.put(`/projects/${id}`, data);
export const addProject = (data) => api.post("/projects", data);
export const updateCompany = (id, data) => api.put(`/companies/${id}`, data);
export const addCompany = (data) => api.post("/companies", data);

export const getInvestigators = () => api.get("/investigators");
export const getAssignments = (params) => api.get("/assignments", { params });
export const getAssignmentById = (id) => api.get(`/assignments/${id}`);
export const createAssignment = (data) => api.post("/assignments", data);
export const updateAssignment = (id, data) =>
  api.put(`/assignments/${id}`, data);
export const transitionWorkflow = (id, data) =>
  api.post(`/assignments/${id}/transition`, data);

export const getAnnotations = (params) => api.get("/annotations", { params });
export const createAnnotation = (data) => api.post("/annotations", data);

export const getEvidences = (params) => api.get("/evidences", { params });
export const createEvidence = (data) => api.post("/evidences", data);

export const getWorkflowLogs = (params) =>
  api.get("/workflow-logs", { params });
export const getWorkflowConstants = () => api.get("/workflow/constants");

export const getCurrentRule = () => api.get("/rules/current");
export const getRuleHistory = () => api.get("/rules/history");
export const updateRule = (data) => api.put("/rules", data);
export const resetRuleToDefault = () => api.post("/rules/reset");
export const getEnabledDimensions = () => api.get("/rules/dimensions");

export default api;
