/**
 * Mock projects representing realistic SaaS enterprise / personal projects.
 * In a Spring Boot application, this corresponds to the `Project` Entity:
 * @Entity public class Project { @Id private String id; private String name; ... }
 */
export const initialProjects = [
  {
    id: "proj-1",
    name: "ReactLab Platform",
    description: "Core frontend architecture and interactive learning management system.",
    color: "#6366f1", // Indigo
    badgeClass: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800",
    createdAt: "2026-10-01T09:00:00Z"
  },
  {
    id: "proj-2",
    name: "Spring Boot Microservices",
    description: "Cloud-native REST API backend with Spring Security and PostgreSQL.",
    color: "#10b981", // Emerald
    badgeClass: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
    createdAt: "2026-10-03T11:30:00Z"
  },
  {
    id: "proj-3",
    name: "Mobile App MVP",
    description: "React Native client for real-time task synchronization on iOS & Android.",
    color: "#f59e0b", // Amber
    badgeClass: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300 border-amber-200 dark:border-amber-800",
    createdAt: "2026-10-05T14:15:00Z"
  },
  {
    id: "proj-4",
    name: "DevOps & CI/CD Pipeline",
    description: "Docker, Kubernetes manifests, GitHub Actions automated test suites.",
    color: "#8b5cf6", // Purple
    badgeClass: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300 border-purple-200 dark:border-purple-800",
    createdAt: "2026-10-07T08:45:00Z"
  }
];
