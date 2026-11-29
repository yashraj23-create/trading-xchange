import { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import { taskService } from "../services/taskService";
import { projectService } from "../services/projectService";
import { calculateTaskStats, calculateProjectStats } from "../utils/taskUtils";

const TaskContext = createContext(null);

export function TaskProvider({ children }) {
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Load initial data on mount
  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const [fetchedTasks, fetchedProjects] = await Promise.all([
        taskService.getAll(),
        projectService.getAll()
      ]);
      setTasks(fetchedTasks);
      setProjects(fetchedProjects);
    } catch (err) {
      console.error("Failed to load TaskFlow data:", err);
      setError(err.message || "Failed to load tasks and projects");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Task Actions
  const createTask = useCallback(async (taskData) => {
    try {
      setError(null);
      const newTask = await taskService.create(taskData);
      setTasks((prev) => [newTask, ...prev]);
      return newTask;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  const updateTask = useCallback(async (id, updates) => {
    try {
      setError(null);
      const updated = await taskService.update(id, updates);
      setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
      return updated;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  const deleteTask = useCallback(async (id) => {
    try {
      setError(null);
      await taskService.delete(id);
      setTasks((prev) => prev.filter((t) => t.id !== id));
      return true;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  const toggleTaskStatus = useCallback(async (id) => {
    try {
      setError(null);
      const updated = await taskService.toggleStatus(id);
      setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
      return updated;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  // Project Actions
  const createProject = useCallback(async (projectData) => {
    try {
      setError(null);
      const newProject = await projectService.create(projectData);
      setProjects((prev) => [...prev, newProject]);
      return newProject;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  const updateProject = useCallback(async (id, updates) => {
    try {
      setError(null);
      const updated = await projectService.update(id, updates);
      setProjects((prev) => prev.map((p) => (p.id === id ? updated : p)));
      return updated;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  const deleteProject = useCallback(async (id) => {
    try {
      setError(null);
      await projectService.delete(id);
      setProjects((prev) => prev.filter((p) => p.id !== id));
      // In a real application, you might also reassign or delete tasks.
      // Here we unassign deleted project from existing tasks:
      setTasks((prev) =>
        prev.map((t) => (t.projectId === id ? { ...t, projectId: "" } : t))
      );
      return true;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  const resetAllData = useCallback(() => {
    const defaultTasks = taskService.resetDefaults();
    const defaultProjects = projectService.resetDefaults();
    setTasks(defaultTasks);
    setProjects(defaultProjects);
  }, []);

  // Memoized derived data
  const stats = useMemo(() => calculateTaskStats(tasks), [tasks]);
  const projectStats = useMemo(() => calculateProjectStats(projects, tasks), [projects, tasks]);

  const value = useMemo(
    () => ({
      tasks,
      projects,
      isLoading,
      error,
      stats,
      projectStats,
      loadData,
      createTask,
      updateTask,
      deleteTask,
      toggleTaskStatus,
      createProject,
      updateProject,
      deleteProject,
      resetAllData
    }),
    [
      tasks,
      projects,
      isLoading,
      error,
      stats,
      projectStats,
      loadData,
      createTask,
      updateTask,
      deleteTask,
      toggleTaskStatus,
      createProject,
      updateProject,
      deleteProject,
      resetAllData
    ]
  );

  return <TaskContext.Provider value={value}>{children}</TaskContext.Provider>;
}

export function useTasks() {
  const context = useContext(TaskContext);
  if (!context) {
    throw new Error("useTasks must be used within a TaskProvider");
  }
  return context;
}
