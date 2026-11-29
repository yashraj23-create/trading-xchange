# ReactLab: TaskFlow & Interactive Learning Platform

A SaaS productivity dashboard and comprehensive interactive learning platform built for Java & Spring Boot developers mastering modern React and Tailwind CSS.

---

## 🌟 Highlights & Capabilities

- **TaskFlow SaaS Dashboard**:
  - **Executive Dashboard**: Dynamic metric calculations (Total, Completed, Pending, Overdue, Completion %) directly derived from task entities.
  - **All Tasks View**: List and Grid views, debounced title search, multi-criteria status/priority/project filters, flexible sorting, status toggle, modal forms, and destructive confirmation modals.
  - **Projects & Milestones**: Project workspaces with calculated progress bars, task counts, custom theme colors, and filtered task navigation.
  - **Interactive Calendar**: Monthly schedule grid with previous/next month navigation, due date badges, and one-click task scheduling.
  - **Application Settings**: Profile customization, light/dark theme toggles, default task layout preferences, and one-click data reset.
  - **Task Details View (`/tasks/:taskId`)**: Deep dive into individual deliverables, metadata breakdown, in-place status updates, and edit/delete actions.

- **Interactive React Masterclass (`/learn`)**:
  - Embedded pedagogical system explaining 10 core dimensions for every React concept.
  - Mental models tailored for Java / Spring Boot engineers.
  - Syntax highlighted source code references to the actual codebase.
  - Filterable by category, searchable, and featuring a persistent progress tracker saved in `localStorage`.

- **Spring Boot Ready Architecture**:
  - Centralized `apiClient.js` fetch wrapper with typed `ApiError`, HTTP status handling (including 204 No Content), and try/catch/finally.
  - Seamless mock-to-backend toggle via `VITE_USE_MOCK=false`.

---

## 🚀 Quick Start Commands

```bash
# Navigate to the project directory
cd reactlab

# Install dependencies (already performed)
npm install

# Start the Vite local development server (with HMR)
npm run dev

# Run the automated test suite (verifies services, calculations, filters, validation)
npm test

# Build for production with route code-splitting
npm run build

# Preview the production build locally
npm run preview
```

---

## 📁 Project Architecture

```
src/
├── app/
│   ├── App.jsx            # Root component with ThemeProvider, TaskProvider, RouterProvider
│   └── router.jsx         # React Router v7 configuration with React.lazy and Suspense
├── components/
│   ├── common/            # Reusable UI primitives (Button, Input, Select, Modal, ConfirmDialog, Badge, ErrorBoundary)
│   ├── layout/            # Layout shell (Sidebar with NavLink, Navbar with theme toggle & quick task modal, AppLayout)
│   ├── dashboard/         # StatCard (memoized), RecentTasks, StatusDistribution, UpcomingDeadlines
│   ├── tasks/             # TaskCard, TaskList, TaskForm (controlled with useRef & validation), TaskFilters
│   ├── projects/          # ProjectCard, ProjectForm (with color palette swatch picker)
│   └── learning/          # ConceptCard, ConceptModal (10-point breakdown), ProgressTracker
├── pages/
│   ├── DashboardPage.jsx  # Dynamic analytics overview
│   ├── TasksPage.jsx      # Multi-criteria filtering, search debounce, and list/grid views
│   ├── ProjectsPage.jsx   # Project management and progress bars
│   ├── CalendarPage.jsx   # Interactive monthly calendar and due date scheduler
│   ├── SettingsPage.jsx   # Persistent preferences and data reset
│   ├── TaskDetailsPage.jsx# Route parameter handling (/tasks/:taskId)
│   ├── LearningPage.jsx   # Interactive curriculum and progress tracking
│   └── NotFoundPage.jsx   # 404 client-side fallback
├── context/
│   ├── ThemeContext.jsx   # Global light/dark theme management
│   └── TaskContext.jsx    # Global task and project state with useMemo & useCallback
├── hooks/
│   ├── useLocalStorage.js # Custom hook for localStorage synchronization
│   ├── useDebounce.js     # Custom hook for throttling input keystrokes
│   ├── useTasks.js        # Custom hook for task & project actions
│   └── useTheme.js        # Custom hook for theme state
├── services/
│   ├── apiClient.js       # Fetch client wrapper with Spring Boot integration support
│   ├── taskService.js     # Task CRUD with localStorage mock & REST API fallback
│   └── projectService.js  # Project CRUD with localStorage mock & REST API fallback
├── utils/
│   ├── dateUtils.js       # Calendar grid math, overdue calculation, formatting
│   ├── taskUtils.js       # Dynamic statistics calculations, multi-criteria filtering
│   └── validation.js      # Form validation schemas
├── data/
│   ├── mockTasks.js       # Realistic initial tasks
│   ├── mockProjects.js    # Initial sample projects
│   └── learningConcepts.js# Comprehensive pedagogical database
└── styles/
    └── index.css          # Tailwind CSS directives and custom scrollbars
```
