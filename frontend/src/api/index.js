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
export const getInvestigations = (projectId) =>
  api.get(`/projects/${projectId}/investigations`);
export const addInvestigation = (data) => api.post("/investigations", data);
export const updateInvestigation = (id, data) =>
  api.put(`/investigations/${id}`, data);

export default api;
