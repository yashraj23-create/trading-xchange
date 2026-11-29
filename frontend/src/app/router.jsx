import { lazy, Suspense } from "react";
import { createBrowserRouter } from "react-router-dom";
import { AppLayout } from "../components/layout/AppLayout";
import { LoadingSpinner } from "../components/common/LoadingSpinner";

/**
 * Route-Level Code Splitting (Lazy Loading) using React.lazy and Suspense.
 *
 * Teaches:
 * 1. Performance Optimization: Instead of downloading the entire application JavaScript bundle upfront,
 *    Vite splits pages into separate chunks that are downloaded only when the user navigates to that route!
 * 2. Suspense: Provides a fallback spinner while the chunk is loading over the network.
 * 3. Client-Side Routing: createBrowserRouter handles URL history, params (:taskId), and nested routes.
 */

const DashboardPage = lazy(() => import("../pages/DashboardPage"));
const TasksPage = lazy(() => import("../pages/TasksPage"));
const TaskDetailsPage = lazy(() => import("../pages/TaskDetailsPage"));
const ProjectsPage = lazy(() => import("../pages/ProjectsPage"));
const CalendarPage = lazy(() => import("../pages/CalendarPage"));
const SettingsPage = lazy(() => import("../pages/SettingsPage"));
const LearningPage = lazy(() => import("../pages/LearningPage"));
const NotFoundPage = lazy(() => import("../pages/NotFoundPage"));

// Suspense wrapper helper
function withSuspense(Component) {
  return (
    <Suspense fallback={<LoadingSpinner fullScreen message="Loading page module..." />}>
      <Component />
    </Suspense>
  );
}

export const router = createBrowserRouter([
  {
    path: "/",
    element: <AppLayout />,
    children: [
      {
        index: true,
        element: withSuspense(DashboardPage)
      },
      {
        path: "tasks",
        element: withSuspense(TasksPage)
      },
      {
        path: "tasks/:taskId",
        element: withSuspense(TaskDetailsPage)
      },
      {
        path: "projects",
        element: withSuspense(ProjectsPage)
      },
      {
        path: "calendar",
        element: withSuspense(CalendarPage)
      },
      {
        path: "settings",
        element: withSuspense(SettingsPage)
      },
      {
        path: "learn",
        element: withSuspense(LearningPage)
      },
      {
        path: "*",
        element: withSuspense(NotFoundPage)
      }
    ]
  }
]);
