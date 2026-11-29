/**
 * Realistic mock tasks for TaskFlow.
 * Current system reference date: October 2026.
 *
 * Statuses: 'to_do' | 'in_progress' | 'review' | 'completed'
 * Priorities: 'low' | 'medium' | 'high' | 'urgent'
 */
export const initialTasks = [
  {
    id: "task-101",
    title: "Implement JWT Authentication Filter",
    description: "Write Spring Security OncePerRequestFilter to parse bearer tokens, validate claims, and populate SecurityContextHolder.",
    projectId: "proj-2",
    status: "completed",
    priority: "urgent",
    dueDate: "2026-10-10",
    createdAt: "2026-10-02T10:00:00Z",
    completedAt: "2026-10-09T16:30:00Z"
  },
  {
    id: "task-102",
    title: "Configure React Router client-side routing",
    description: "Set up createBrowserRouter or Routes with layout nesting, dynamic route parameters (/tasks/:taskId), and lazy loading.",
    projectId: "proj-1",
    status: "completed",
    priority: "high",
    dueDate: "2026-10-12",
    createdAt: "2026-10-03T14:20:00Z",
    completedAt: "2026-10-11T18:15:00Z"
  },
  {
    id: "task-103",
    title: "Build Responsive Kanban & Grid views",
    description: "Create responsive Tailwind grid layouts with fluid breakpoints (sm, md, lg, xl) and clean card elevation.",
    projectId: "proj-1",
    status: "in_progress",
    priority: "high",
    dueDate: "2026-10-16",
    createdAt: "2026-10-06T09:15:00Z",
    completedAt: null
  },
  {
    id: "task-104",
    title: "PostgreSQL Database Migration with Flyway",
    description: "Write versioned SQL migration scripts V1__init_schema.sql and V2__indexes.sql for task and project tables.",
    projectId: "proj-2",
    status: "review",
    priority: "medium",
    dueDate: "2026-10-15",
    createdAt: "2026-10-05T11:00:00Z",
    completedAt: null
  },
  {
    id: "task-105",
    title: "Implement Task Filtering & Search Debouncing",
    description: "Use useDebounce custom hook to delay re-computations of search queries and useMemo for fast multi-criteria filtering.",
    projectId: "proj-1",
    status: "in_progress",
    priority: "urgent",
    dueDate: "2026-10-17",
    createdAt: "2026-10-07T13:40:00Z",
    completedAt: null
  },
  {
    id: "task-106",
    title: "Resolve Docker Compose networking issue",
    description: "Fix inter-container DNS resolution between frontend Vite dev proxy and Spring Boot backend container.",
    projectId: "proj-4",
    status: "to_do",
    priority: "urgent",
    dueDate: "2026-10-11", // Overdue relative to 2026-10-14
    createdAt: "2026-10-04T08:00:00Z",
    completedAt: null
  },
  {
    id: "task-107",
    title: "Design Mobile Navigation Drawer",
    description: "Build an accessible off-canvas slide-out menu with backdrop overlay and keyboard escape key listener using useEffect.",
    projectId: "proj-3",
    status: "to_do",
    priority: "medium",
    dueDate: "2026-10-20",
    createdAt: "2026-10-08T15:20:00Z",
    completedAt: null
  },
  {
    id: "task-108",
    title: "Interactive Learning Guide System",
    description: "Build the pedagogical component with concept categorization, code comparisons for Java developers, and progress tracking.",
    projectId: "proj-1",
    status: "in_progress",
    priority: "high",
    dueDate: "2026-10-18",
    createdAt: "2026-10-09T10:10:00Z",
    completedAt: null
  },
  {
    id: "task-109",
    title: "Setup GitHub Actions CI for Unit Tests",
    description: "Automate npm test and ./mvnw test on every pull request targeting the main branch.",
    projectId: "proj-4",
    status: "review",
    priority: "low",
    dueDate: "2026-10-24",
    createdAt: "2026-10-10T16:00:00Z",
    completedAt: null
  },
  {
    id: "task-110",
    title: "End-to-End API Service Layer Integration",
    description: "Create apiClient.js with fetch, standardized error parsing, try/catch/finally, and mock fallback simulation.",
    projectId: "proj-1",
    status: "to_do",
    priority: "high",
    dueDate: "2026-10-22",
    createdAt: "2026-10-11T09:30:00Z",
    completedAt: null
  },
  {
    id: "task-111",
    title: "Push Notifications Spike for Mobile Client",
    description: "Evaluate Expo Notifications vs Firebase Cloud Messaging for background task deadline alerts.",
    projectId: "proj-3",
    status: "to_do",
    priority: "low",
    dueDate: "2026-10-28",
    createdAt: "2026-10-12T11:45:00Z",
    completedAt: null
  },
  {
    id: "task-112",
    title: "Refactor ThemeContext with localStorage persistence",
    description: "Provide global light/dark/system mode state with a custom hook useTheme and document class manipulation.",
    projectId: "proj-1",
    status: "completed",
    priority: "medium",
    dueDate: "2026-10-13",
    createdAt: "2026-10-06T12:00:00Z",
    completedAt: "2026-10-13T17:00:00Z"
  }
];
