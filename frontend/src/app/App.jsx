import React from "react";
import { RouterProvider } from "react-router-dom";
import { router } from "./router";
import { ThemeProvider } from "../context/ThemeContext";
import { TaskProvider } from "../context/TaskContext";

/**
 * Root App Component.
 *
 * Teaches:
 * 1. Provider Hierarchy: Placing Context Providers at the root so all routes have access
 * 2. RouterProvider: Connecting React Router to the root React component tree
 */
export default function App() {
  return (
    <ThemeProvider>
      <TaskProvider>
        <RouterProvider router={router} />
      </TaskProvider>
    </ThemeProvider>
  );
}
