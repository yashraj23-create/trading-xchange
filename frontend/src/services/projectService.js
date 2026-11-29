import { request, IS_MOCK, simulateDelay, ApiError } from "./apiClient.js";
import { initialProjects } from "../data/mockProjects.js";

const STORAGE_KEY = "reactlab_projects_data";

function getLocalProjects() {
  const data = localStorage.getItem(STORAGE_KEY);
  if (!data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initialProjects));
    return [...initialProjects];
  }
  try {
    return JSON.parse(data);
  } catch {
    return [...initialProjects];
  }
}

function saveLocalProjects(projects) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
}

/**
 * Project Service Layer.
 * In Spring Boot, this mirrors ProjectController (/api/projects).
 */
export const projectService = {
  async getAll() {
    if (IS_MOCK) {
      await simulateDelay(200);
      return getLocalProjects();
    }
    return request("/projects", { method: "GET" });
  },

  async getById(id) {
    if (IS_MOCK) {
      await simulateDelay(150);
      const projects = getLocalProjects();
      const project = projects.find((p) => p.id === id);
      if (!project) {
        throw new ApiError(`Project with ID '${id}' was not found`, 404);
      }
      return { ...project };
    }
    return request(`/projects/${id}`, { method: "GET" });
  },

  async create(projectData) {
    if (IS_MOCK) {
      await simulateDelay(250);
      const projects = getLocalProjects();
      const newProject = {
        ...projectData,
        id: `proj-${Date.now()}`,
        badgeClass: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800",
        createdAt: new Date().toISOString()
      };
      const updated = [...projects, newProject];
      saveLocalProjects(updated);
      return newProject;
    }
    return request("/projects", {
      method: "POST",
      body: projectData
    });
  },

  async update(id, updates) {
    if (IS_MOCK) {
      await simulateDelay(200);
      const projects = getLocalProjects();
      const index = projects.findIndex((p) => p.id === id);
      if (index === -1) {
        throw new ApiError(`Cannot update: Project '${id}' not found`, 404);
      }
      const updatedProject = {
        ...projects[index],
        ...updates
      };
      projects[index] = updatedProject;
      saveLocalProjects(projects);
      return updatedProject;
    }
    return request(`/projects/${id}`, {
      method: "PUT",
      body: updates
    });
  },

  async delete(id) {
    if (IS_MOCK) {
      await simulateDelay(200);
      const projects = getLocalProjects();
      const exists = projects.some((p) => p.id === id);
      if (!exists) {
        throw new ApiError(`Cannot delete: Project '${id}' not found`, 404);
      }
      const updated = projects.filter((p) => p.id !== id);
      saveLocalProjects(updated);
      return { success: true, id };
    }
    return request(`/projects/${id}`, { method: "DELETE" });
  },

  resetDefaults() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initialProjects));
    return [...initialProjects];
  }
};
