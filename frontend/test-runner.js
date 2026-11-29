/**
 * Automated test suite to verify business logic, services, utilities, and validation.
 */
import assert from "node:assert";

// Mock localStorage for node environment
const storage = {};
global.window = {
  localStorage: {
    getItem: (key) => storage[key] || null,
    setItem: (key, val) => {
      storage[key] = String(val);
    },
    removeItem: (key) => {
      delete storage[key];
    },
    clear: () => {
      Object.keys(storage).forEach((k) => delete storage[k]);
    }
  }
};
global.localStorage = global.window.localStorage;

// Dynamic imports of our application modules
const { taskService } = await import("./src/services/taskService.js");
const { projectService } = await import("./src/services/projectService.js");
const { calculateTaskStats, calculateProjectStats, filterAndSortTasks } = await import("./src/utils/taskUtils.js");
const { validateTask, validateProject } = await import("./src/utils/validation.js");
const { getCalendarGrid, isOverdue, isDueSoon } = await import("./src/utils/dateUtils.js");

async function runTests() {
  console.log("🚀 Starting ReactLab logic and service verification...\n");

  // TEST 1: Task Service Initial Load & Seeding
  console.log("Test 1: Task Service seeding and retrieval...");
  const initialTasks = await taskService.getAll();
  assert(Array.isArray(initialTasks), "Tasks should be an array");
  assert(initialTasks.length > 0, "Initial tasks should be seeded");
  console.log(`  ✓ Successfully loaded ${initialTasks.length} seeded tasks`);

  // TEST 2: Task Creation
  console.log("Test 2: Task creation...");
  const newTask = await taskService.create({
    title: "Write Spring Security OAuth2 Adapter",
    description: "Connect to Keycloak identity provider",
    projectId: "proj-2",
    status: "to_do",
    priority: "high",
    dueDate: "2026-10-30"
  });
  assert(newTask.id, "Created task must have an ID");
  assert.strictEqual(newTask.title, "Write Spring Security OAuth2 Adapter");
  console.log(`  ✓ Created task with ID: ${newTask.id}`);

  // TEST 3: Task Status Toggle
  console.log("Test 3: Task status toggle...");
  const toggled = await taskService.toggleStatus(newTask.id);
  assert.strictEqual(toggled.status, "completed", "Status should toggle from to_do to completed");
  assert(toggled.completedAt, "Completed task should have completedAt timestamp");
  console.log("  ✓ Status successfully toggled to completed");

  // TEST 4: Task Update
  console.log("Test 4: Task update...");
  const updated = await taskService.update(newTask.id, {
    title: "Updated Spring Security OAuth2 Adapter",
    priority: "urgent"
  });
  assert.strictEqual(updated.title, "Updated Spring Security OAuth2 Adapter");
  assert.strictEqual(updated.priority, "urgent");
  console.log("  ✓ Task updated successfully");

  // TEST 5: Task Deletion
  console.log("Test 5: Task deletion...");
  await taskService.delete(newTask.id);
  const remaining = await taskService.getAll();
  assert(!remaining.some((t) => t.id === newTask.id), "Deleted task should no longer exist");
  console.log("  ✓ Task successfully deleted");

  // TEST 6: Project Service
  console.log("Test 6: Project Service CRUD...");
  const projects = await projectService.getAll();
  assert(projects.length >= 4, "Should have initial projects");
  const newProj = await projectService.create({
    name: "AI Copilot Integration",
    description: "Gemini Pro code completion sidecar",
    color: "#6366f1"
  });
  assert(newProj.id, "New project must have ID");
  const updatedProj = await projectService.update(newProj.id, { name: "AI Copilot v2" });
  assert.strictEqual(updatedProj.name, "AI Copilot v2");
  await projectService.delete(newProj.id);
  const afterDeleteProj = await projectService.getAll();
  assert(!afterDeleteProj.some((p) => p.id === newProj.id), "Deleted project should be gone");
  console.log("  ✓ Project CRUD operations verified");

  // TEST 7: Stats Calculation
  console.log("Test 7: Dynamic statistics calculation...");
  const stats = calculateTaskStats(remaining);
  assert(typeof stats.total === "number", "stats.total must be number");
  assert(typeof stats.completed === "number", "stats.completed must be number");
  assert(typeof stats.pending === "number", "stats.pending must be number");
  assert(typeof stats.completionPercentage === "number", "completion percentage must be number");
  assert.strictEqual(stats.total, stats.completed + stats.pending, "Total must equal completed + pending");
  console.log(`  ✓ Stats verified: ${stats.total} total, ${stats.completed} completed, ${stats.pending} pending, ${stats.completionPercentage}% done`);

  // TEST 8: Multi-criteria Filtering & Sorting
  console.log("Test 8: Filter and Sort engine...");
  const filtered = filterAndSortTasks(remaining, {
    search: "Spring",
    status: "all",
    priority: "all",
    projectId: "all",
    sortBy: "dueDate_asc"
  });
  assert(filtered.every((t) => t.title.toLowerCase().includes("spring") || t.description?.toLowerCase().includes("spring")));
  console.log(`  ✓ Multi-criteria filter returned ${filtered.length} tasks matching search "Spring"`);

  // TEST 9: Form Validation
  console.log("Test 9: Form Validation...");
  const invalidTask = validateTask({ title: "No", dueDate: "", status: "invalid" });
  assert(!invalidTask.isValid, "Short title should be invalid");
  assert(invalidTask.errors.title, "Should flag title error");
  assert(invalidTask.errors.dueDate, "Should flag due date error");
  const validTask = validateTask({
    title: "Valid Task Title Here",
    description: "Valid description",
    projectId: "proj-1",
    dueDate: "2026-10-25",
    status: "to_do",
    priority: "high"
  });
  assert(validTask.isValid, "Valid task should pass validation");
  console.log("  ✓ Validation rules verified");

  // TEST 10: Calendar Grid Calculation
  console.log("Test 10: Calendar grid generator...");
  const grid = getCalendarGrid(2026, 9); // October 2026
  assert(grid.length === 35 || grid.length === 42, "Grid must contain 35 or 42 slots");
  const currentMonthDays = grid.filter((d) => d.isCurrentMonth);
  assert.strictEqual(currentMonthDays.length, 31, "October has 31 days");
  console.log(`  ✓ Calendar grid verified (${grid.length} cells with 31 days in October)`);

  console.log("\n🎉 ALL 10 TEST SUITES PASSED FLAWLESSLY!\n");
}

runTests().catch((err) => {
  console.error("❌ Test failed:", err);
  process.exit(1);
});
