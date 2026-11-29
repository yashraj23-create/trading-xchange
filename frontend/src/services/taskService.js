import { request, IS_MOCK, simulateDelay, ApiError } from "./apiClient.js";
import { initialTasks } from "../data/mockTasks.js";

const STORAGE_KEY = "reactlab_tasks_data";

function getLocalTasks() {
  const data = localStorage.getItem(STORAGE_KEY);
  if (!data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initialTasks));
    return [...initialTasks];
  }
  try {
    return JSON.parse(data);
  } catch {
    return [...initialTasks];
  }
}

function saveLocalTasks(tasks) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

/**
 * Task Service Layer.
 * In Spring Boot, this mirrors:
 * @RestController
 * @RequestMapping("/api/tasks")
 * public class TaskController {
 *   @GetMapping public List<TaskDTO> getAll() { ... }
 *   @PostMapping public ResponseEntity<TaskDTO> create(@Valid @RequestBody TaskDTO dto) { ... }
 *   @PutMapping("/{id}") public ResponseEntity<TaskDTO> update(@PathVariable String id, @RequestBody TaskDTO dto) { ... }
 *   @DeleteMapping("/{id}") public ResponseEntity<Void> delete(@PathVariable String id) { ... }
 * }
 */
export const taskService = {
  async getAll() {
    if (IS_MOCK) {
      await simulateDelay(250);
      return getLocalTasks();
    }
    return request("/tasks", { method: "GET" });
  },

  async getById(id) {
    if (IS_MOCK) {
      await simulateDelay(150);
      const tasks = getLocalTasks();
      const task = tasks.find((t) => t.id === id);
      if (!task) {
        throw new ApiError(`Task with ID '${id}' was not found`, 404);
      }
      return { ...task };
    }
    return request(`/tasks/${id}`, { method: "GET" });
  },

  async create(taskData) {
    if (IS_MOCK) {
      await simulateDelay(250);
      const tasks = getLocalTasks();
      const newTask = {
        ...taskData,
        id: `task-${Date.now()}`,
        createdAt: new Date().toISOString(),
        completedAt: taskData.status === "completed" ? new Date().toISOString() : null
      };
      const updated = [newTask, ...tasks];
      saveLocalTasks(updated);
      return newTask;
    }
    return request("/tasks", {
      method: "POST",
      body: taskData
    });
  },

  async update(id, updates) {
    if (IS_MOCK) {
      await simulateDelay(200);
      const tasks = getLocalTasks();
      const index = tasks.findIndex((t) => t.id === id);
      if (index === -1) {
        throw new ApiError(`Cannot update: Task '${id}' does not exist`, 404);
      }
      
      const existing = tasks[index];
      const updatedTask = {
        ...existing,
        ...updates,
        completedAt:
          updates.status === "completed" && existing.status !== "completed"
            ? new Date().toISOString()
            : updates.status && updates.status !== "completed"
            ? null
            : existing.completedAt
      };
      
      tasks[index] = updatedTask;
      saveLocalTasks(tasks);
      return updatedTask;
    }
    return request(`/tasks/${id}`, {
      method: "PUT",
      body: updates
    });
  },

  async delete(id) {
    if (IS_MOCK) {
      await simulateDelay(200);
      const tasks = getLocalTasks();
      const exists = tasks.some((t) => t.id === id);
      if (!exists) {
        throw new ApiError(`Cannot delete: Task '${id}' not found`, 404);
      }
      const updated = tasks.filter((t) => t.id !== id);
      saveLocalTasks(updated);
      return { success: true, id };
    }
    return request(`/tasks/${id}`, { method: "DELETE" });
  },

  async toggleStatus(id) {
    const task = await this.getById(id);
    const nextStatus = task.status === "completed" ? "to_do" : "completed";
    return this.update(id, { status: nextStatus });
  },

  resetDefaults() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initialTasks));
    return [...initialTasks];
  }
};
