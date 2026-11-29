/**
 * Comprehensive Pedagogical Database for ReactLab Learning Guide.
 * Tailored specifically for Java / Spring Boot engineers transitioning to modern React.
 */

export const LEARNING_CATEGORIES = [
  { id: "all", label: "All Concepts" },
  { id: "fundamentals", label: "React Fundamentals" },
  { id: "hooks", label: "React Hooks" },
  { id: "forms", label: "Controlled Forms" },
  { id: "routing", label: "Routing & Navigation" },
  { id: "state", label: "State Management & Context" },
  { id: "api", label: "API & Spring Boot Integration" },
  { id: "performance", label: "Performance & Optimization" },
  { id: "javascript", label: "JavaScript for React" },
  { id: "tailwind", label: "Tailwind CSS Design System" },
  { id: "interview", label: "Interview Mastery" }
];

export const CONCEPTS_DATA = [
  {
    id: "components-and-jsx",
    category: "fundamentals",
    name: "Components and JSX",
    simpleExplanation:
      "A React component is a self-contained JavaScript function that accepts inputs (props) and returns a description of the UI using JSX (JavaScript XML syntax). In Java, you might think of a component like a reusable Thymeleaf template fragment combined with its own lightweight presentation controller.",
    whyNeeded:
      "Before components, frontends suffered from monolithic HTML files and tightly coupled jQuery spaghetti. Components allow dividing complex UIs (like TaskFlow's Dashboard, Sidebar, and TaskCards) into modular, testable, and reusable blocks.",
    filePath: "src/components/dashboard/StatCard.jsx",
    codeSnippet: `export const StatCard = memo(function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  badgeText,
  progress = null,
  colorClass = "text-indigo-600 bg-indigo-50"
}) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold text-slate-500">{title}</p>
          <h3 className="text-2xl font-bold mt-1.5">{value}</h3>
        </div>
        <div className={\`p-3 rounded-xl \${colorClass}\`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
});`,
    importantLines:
      "Line 1: Functional component declaration. Line 4: Passing an icon component as a prop (`icon: Icon`) and rendering it dynamically `<Icon />`. Line 7: JSX looks like HTML but compiles via Babel/Vite into React.createElement() calls.",
    executionFlow:
      "1. React invokes `StatCard(props)`.\n2. JSX expressions inside curly braces `{title}`, `{value}` evaluate dynamically.\n3. React returns a Virtual DOM object tree.\n4. React reconciliation compares the tree and applies minimal DOM updates.",
    commonMistakes:
      "1. Returning multiple root elements without wrapping in a `<>...</>` (Fragment).\n2. Using `class` instead of `className` (class is a reserved keyword in JavaScript).\n3. Modifying props directly inside the component body.",
    exercise:
      "Open `StatCard.jsx` and add an optional `tooltip` prop that renders a title attribute on the outer card div.",
    interviewQuestion:
      "What is JSX, and how does the browser execute it if browsers only understand standard JavaScript?"
  },
  {
    id: "props-and-destructuring",
    category: "fundamentals",
    name: "Props & One-Way Data Flow",
    simpleExplanation:
      "Props (short for properties) are read-only arguments passed from a parent component down to a child component. In Java, this is directly equivalent to passing parameters into a method or constructor.",
    whyNeeded:
      "Props enforce a strict 'one-way data flow' (top-down). This ensures predictable data architecture: parent components own and control the state, while child components display it and report events back up via callbacks.",
    filePath: "src/components/common/Button.jsx",
    codeSnippet: `export function Button({
  children,
  type = "button",
  variant = "primary",
  size = "md",
  isLoading = false,
  disabled = false,
  icon: Icon,
  onClick,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      onClick={onClick}
      className={/* Tailwind variant classes */}
      {...props}
    >
      {isLoading ? <Loader2 className="animate-spin" /> : Icon ? <Icon /> : null}
      {children}
    </button>
  );
}`,
    importantLines:
      "Line 2: Object destructuring extracts props directly in the parameter list with defaults. Line 9: Spread `...props` forwards standard HTML attributes (id, aria-*, tabIndex). Line 18: `children` prop allows caller to nest arbitrary JSX inside `<Button>Save</Button>`.",
    executionFlow:
      "1. Parent renders `<Button variant='danger' onClick={handleDelete}>Delete</Button>`.\n2. React passes `{ variant: 'danger', onClick: handleDelete, children: 'Delete' }` into Button.\n3. Button evaluates styling and renders the HTML `<button>`.",
    commonMistakes:
      "1. Trying to assign a new value to a prop (e.g. `props.variant = 'secondary'`). Props are strictly frozen (read-only)!\n2. Confusing `children` with standard named props.",
    exercise:
      "Modify `Button.jsx` to support a new variant called `'warning'` with amber styling.",
    interviewQuestion:
      "Why are props in React immutable? What problems occur if a child component mutates its received props?"
  },
  {
    id: "use-state-immutability",
    category: "hooks",
    name: "State with useState & Immutable Updates",
    simpleExplanation:
      "State represents internal data that can change over time. When state changes, React automatically re-renders the component. In Java, changing a private field does not magically update a GUI; in React, `setState()` triggers the view recalculation.",
    whyNeeded:
      "Standard JavaScript variables (e.g. `let count = 0; count++`) do not notify React that anything changed. `useState` registers a state variable with React's internal fiber tree and provides an updater function that schedules a render.",
    filePath: "src/components/tasks/TaskFilters.jsx",
    codeSnippet: `// Inside TaskFilters.jsx or TaskContext.jsx
const [values, setValues] = useState({
  title: "",
  description: "",
  status: "to_do"
});

// IMMUTABLE UPDATE:
const handleChange = (e) => {
  const { name, value } = e.target;
  setValues((prev) => ({
    ...prev,
    [name]: value
  }));
};`,
    importantLines:
      "Line 2: useState returns a tuple: `[currentState, setterFunction]`. Line 9: The functional updater `(prev) => ({ ...prev, [name]: value })` uses object spread to create a NEW object reference rather than mutating `prev`.",
    executionFlow:
      "1. User types into an input.\n2. `onChange` triggers `handleChange(e)`.\n3. `setValues` receives the new object reference.\n4. React checks `Object.is(oldState, newState)`: because reference is different, it schedules a re-render.",
    commonMistakes:
      "1. Mutating state directly: `values.title = 'New'; setValues(values);` (React compares object references; since the reference didn't change, NO re-render happens!).\n2. Relying on state immediately after calling setter (state updates are asynchronous and batched).",
    exercise:
      "How would you immutably remove a task from an array in state? Write the updater using `setTasks(prev => prev.filter(...))`.",
    interviewQuestion:
      "Explain why React uses Object.is() for state comparisons and why immutable updates are critical to React's rendering model."
  },
  {
    id: "event-handling",
    category: "fundamentals",
    name: "Synthetic Events & Event Handling",
    simpleExplanation:
      "React wraps native browser DOM events in a cross-browser wrapper called `SyntheticEvent`. Handlers are passed as camelCase JSX attributes (`onClick`, `onChange`, `onSubmit`).",
    whyNeeded:
      "Cross-browser inconsistencies and performance overhead: React handles event delegation at the root container level rather than attaching separate event listeners to every single DOM node.",
    filePath: "src/components/tasks/TaskCard.jsx",
    codeSnippet: `<button
  type="button"
  onClick={(e) => {
    e.stopPropagation(); // Prevents clicking the row from triggering link navigation
    onToggleStatus(task.id);
  }}
  className="text-slate-300 hover:text-indigo-600"
>
  <Circle className="w-5 h-5" />
</button>`,
    importantLines:
      "Line 3: Inline arrow function allows passing custom arguments (`task.id`). Line 4: `e.stopPropagation()` stops the event bubbling up the DOM tree to parent clickable containers.",
    executionFlow:
      "1. User clicks the status button.\n2. Browser fires DOM click event.\n3. React captures it, creates SyntheticEvent, runs `e.stopPropagation()`.\n4. `onToggleStatus` callback executes with `task.id`.",
    commonMistakes:
      "1. Calling the function immediately instead of passing a function reference: `onClick={onToggle(task.id)}` will run on render, causing an infinite loop! Must write: `onClick={() => onToggle(task.id)}`.\n2. Forgetting `e.preventDefault()` on form submit.",
    exercise:
      "Add an `onKeyDown` listener in an input to detect when the user presses 'Enter' and trigger form submission.",
    interviewQuestion:
      "What is the difference between passing `onClick={handleClick}` versus `onClick={handleClick()}` in JSX?"
  },
  {
    id: "conditional-rendering",
    category: "fundamentals",
    name: "Conditional Rendering",
    simpleExplanation:
      "In React, there is no special `*ngIf` or `v-if` template directive. You use standard JavaScript constructs like ternary operators (`? :`), logical AND (`&&`), and early returns (`if (!isOpen) return null`).",
    whyNeeded:
      "UIs constantly shift states: showing a loading spinner while fetching, an empty illustration when zero tasks exist, or hiding modal dialogs when closed.",
    filePath: "src/components/common/Modal.jsx",
    codeSnippet: `export function Modal({ isOpen, onClose, title, children }) {
  // Early return: if modal is closed, render nothing
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-slate-900/60" onClick={onClose} />
      <div className="relative bg-white dark:bg-slate-900 rounded-2xl p-6">
        <h3>{title}</h3>
        {children}
      </div>
    </div>
  );
}`,
    importantLines:
      "Line 3: `if (!isOpen) return null;` React treats `null` or `false` as empty rendering, completely unmounting the DOM elements.",
    executionFlow:
      "1. `isOpen` is false -> component returns `null` -> zero DOM nodes created.\n2. Parent sets `isOpen` to true -> re-renders -> full modal markup created in DOM.",
    commonMistakes:
      "1. `count && <TaskList />` where count is `0`. In JavaScript, `0 && ...` evaluates to `0`, so the number 0 literally renders onto the webpage! Correct: `count > 0 && <TaskList />` or `Boolean(count) && ...`.",
    exercise:
      "Look at `TaskCard.jsx` and find the ternary operator used for marking task title with `line-through` when `isDone` is true.",
    interviewQuestion:
      "Why is `items.length && <List />` dangerous in React, and what is the safest alternative?"
  },
  {
    id: "list-rendering-and-keys",
    category: "fundamentals",
    name: "List Rendering and Stable Keys",
    simpleExplanation:
      "To render a collection of items in React, use `array.map()` to transform an array of data objects into an array of JSX elements. Every item MUST have a unique, stable `key` prop.",
    whyNeeded:
      "When an item is added, deleted, or reordered in a list, React uses the `key` to identify which item corresponds to which Virtual DOM node. Without keys (or when using array indices), React gets confused and may preserve input state in the wrong row!",
    filePath: "src/components/tasks/TaskList.jsx",
    codeSnippet: `<div className="space-y-2.5">
  {tasks.map((task) => (
    <TaskCard
      key={task.id} // STABLE UNIQUE KEY
      task={task}
      project={getProject(task.projectId)}
      onToggleStatus={onToggleStatus}
      onEdit={onEdit}
      onDelete={onDelete}
    />
  ))}
</div>`,
    importantLines:
      "Line 4: `key={task.id}` uses the persistent database/UUID identifier rather than `key={index}`.",
    executionFlow:
      "1. `tasks.map()` creates an array of `<TaskCard>` elements.\n2. React diffs the old key list `[101, 102, 103]` against the new key list `[101, 103]`.\n3. React immediately knows item `102` was removed and tears down only that single DOM node.",
    commonMistakes:
      "1. Using `key={index}` when list items can be reordered or deleted.\n2. Generating keys on the fly like `key={Math.random()}` (this forces React to destroy and recreate all DOM elements on every single render!).",
    exercise:
      "Explain what happens to uncontrolled `<input>` elements inside list rows if you delete the top item when using `key={index}`.",
    interviewQuestion:
      "Why is using the array index as a key considered an anti-pattern in dynamic lists?"
  },
  {
    id: "controlled-forms",
    category: "forms",
    name: "Controlled Form Components",
    simpleExplanation:
      "A controlled input has its value bound to React state (`value={state}`) and updates via an event handler (`onChange={e => setState(e.target.value)}`). The React state is the single source of truth.",
    whyNeeded:
      "In vanilla HTML or uncontrolled forms, the DOM stores the input value. In controlled forms, your React component code always knows the exact value instantaneously, making live validation, disabling submit buttons, and formatting masks trivial.",
    filePath: "src/components/tasks/TaskForm.jsx",
    codeSnippet: `<Input
  ref={titleInputRef}
  label="Task Title"
  name="title"
  value={values.title}
  onChange={handleChange}
  onBlur={handleBlur}
  error={touched.title ? errors.title : null}
  required
/>`,
    importantLines:
      "Line 4: `value={values.title}` binds the DOM input to state. Line 5: `onChange={handleChange}` pushes keystrokes into state. Line 7: `error` shows validation messages dynamically.",
    executionFlow:
      "1. User presses key 'A'.\n2. Browser triggers `onChange`.\n3. `handleChange` runs `setValues(...)`.\n4. React re-renders `TaskForm` with the new value 'A' passed into `<input value='A' />`.",
    commonMistakes:
      "1. Passing `undefined` to `value` initially and then a string later (triggers React warning: 'A component is changing an uncontrolled input to be controlled'). Always initialize state to empty string `''`.\n2. Forgetting `e.preventDefault()` on submit.",
    exercise:
      "Add validation to ensure task titles are at least 3 characters long and do not start with a space.",
    interviewQuestion:
      "What is the difference between a controlled component and an uncontrolled component in React?"
  },
  {
    id: "use-effect-lifecycle",
    category: "hooks",
    name: "useEffect & Side Effects",
    simpleExplanation:
      "useEffect lets you synchronize a component with external systems (network requests, localStorage, DOM subscriptions, timers). It runs AFTER the component has rendered.",
    whyNeeded:
      "Rendering in React must be a pure calculation with no side effects. You cannot start HTTP requests or manipulate document titles directly in the component body, because rendering can happen dozens of times per second.",
    filePath: "src/hooks/useLocalStorage.js",
    codeSnippet: `export function useLocalStorage(key, initialValue) {
  const [storedValue, setStoredValue] = useState(() => {
    const item = window.localStorage.getItem(key);
    return item ? JSON.parse(item) : initialValue;
  });

  // Synchronize state changes to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(storedValue));
    } catch (error) {
      console.error(error);
    }
  }, [key, storedValue]); // Dependency array

  return [storedValue, setStoredValue];
}`,
    importantLines:
      "Line 8: `useEffect` callback executes after DOM update. Line 14: Dependency array `[key, storedValue]` tells React: only re-run this effect when `key` or `storedValue` has changed.",
    executionFlow:
      "1. Component renders with `storedValue`.\n2. Browser paints the screen.\n3. React checks dependencies `[key, storedValue]`.\n4. If any changed since last render, React runs the effect callback.",
    commonMistakes:
      "1. Omitting the dependency array entirely `useEffect(() => { ... })` -> runs on EVERY render, easily causing infinite loops!\n2. Using `useEffect` to compute derived state that could just be calculated directly during render (e.g. `const total = tasks.length`).",
    exercise:
      "Write a `useEffect` that listens for the `keydown` event on `window` and cleans up the event listener with `removeEventListener` in the return function.",
    interviewQuestion:
      "What does the cleanup function in useEffect do, and when exactly does React execute it?"
  },
  {
    id: "use-ref-dom",
    category: "hooks",
    name: "useRef & Imperative DOM Access",
    simpleExplanation:
      "useRef returns a mutable object `{ current: initialValue }` whose `.current` property persists for the entire lifetime of the component. Changing `.current` DOES NOT trigger a re-render.",
    whyNeeded:
      "1. Directly accessing native DOM nodes (e.g. focusing an input, measuring element dimensions, scrolling to bottom).\n2. Storing mutable instance variables that should survive re-renders without causing new re-renders (similar to a private instance variable in a Java class).",
    filePath: "src/components/tasks/TaskForm.jsx",
    codeSnippet: `const titleInputRef = useRef(null);

useEffect(() => {
  // Focus the input element as soon as modal mounts
  if (titleInputRef.current) {
    titleInputRef.current.focus();
  }
}, []);

return <Input ref={titleInputRef} label="Task Title" ... />;`,
    importantLines:
      "Line 1: `useRef(null)` creates the ref container. Line 5: `titleInputRef.current.focus()` executes standard native DOM API. Line 9: Connected via React's `ref` prop.",
    executionFlow:
      "1. Component mounts.\n2. React assigns the DOM `<input>` element to `titleInputRef.current`.\n3. The mount `useEffect` runs and triggers `.focus()` on that DOM node.",
    commonMistakes:
      "1. Reading or writing `ref.current` during rendering (causes unpredictable behavior with Concurrent React; read/write refs only in effects or event handlers).\n2. Expecting a re-render when changing `ref.current = 5`.",
    exercise:
      "In `ProjectForm.jsx`, verify how `nameInputRef` is used to focus the project name input.",
    interviewQuestion:
      "How does useRef differ from useState? When would you choose useRef over useState?"
  },
  {
    id: "use-memo-performance",
    category: "performance",
    name: "useMemo & Expensive Computation Caching",
    simpleExplanation:
      "useMemo caches (memoizes) the result of a calculation between renders. It only recalculates when one of its dependencies changes.",
    whyNeeded:
      "In JavaScript, complex array filtering, sorting, or statistical calculations run on every render. If a parent component re-renders because an unrelated modal opened, `useMemo` prevents wasting CPU cycles re-filtering 1,000 tasks.",
    filePath: "src/context/TaskContext.jsx",
    codeSnippet: `// Inside TaskContext.jsx
const stats = useMemo(() => {
  return calculateTaskStats(tasks);
}, [tasks]);

const projectStats = useMemo(() => {
  return calculateProjectStats(projects, tasks);
}, [projects, tasks]);`,
    importantLines:
      "Line 2: `useMemo` takes a calculation function and dependency array `[tasks]`. As long as `tasks` reference is unchanged, it returns the cached `stats` object instantly.",
    executionFlow:
      "1. Component renders.\n2. If `tasks` is identical (by reference) to previous render, React returns cached result.\n3. If `tasks` changed, React re-runs `calculateTaskStats(tasks)` and saves the new output.",
    commonMistakes:
      "1. Premature optimization: Wrapping simple one-line calculations like `const name = useMemo(() => user.name, [user])` in useMemo (the overhead of useMemo is greater than the calculation itself!).\n2. Missing dependencies in the dependency array.",
    exercise:
      "Open `TasksPage.jsx` and observe how `filteredTasks` is memoized based on `[tasks, debouncedSearch, filters]`.",
    interviewQuestion:
      "Is useMemo free? What is the cost of memoization, and when should you avoid using it?"
  },
  {
    id: "use-callback-and-memo",
    category: "performance",
    name: "useCallback & React.memo",
    simpleExplanation:
      "React.memo prevents a component from re-rendering if its props are unchanged. useCallback caches a function definition between renders so you pass the same function reference down as a prop.",
    whyNeeded:
      "In JavaScript, `() => {} !== () => {}`. Every time a parent renders, it creates fresh function instances. If passed as props, child components wrapped in `React.memo` will fail their shallow equality checks and re-render anyway. `useCallback` preserves function reference identity.",
    filePath: "src/components/tasks/TaskCard.jsx",
    codeSnippet: `// 1. Child component memoized:
export const TaskCard = memo(function TaskCard({ task, onToggleStatus, ... }) {
  // Only re-renders if task, onToggleStatus, or other props change!
});

// 2. Parent provides stable callback:
const handleToggle = useCallback(async (id) => {
  await toggleTaskStatus(id);
}, [toggleTaskStatus]);`,
    importantLines:
      "Line 2: `memo(...)` performs shallow comparison on props. Line 7: `useCallback` ensures `handleToggle` keeps the same memory address across renders unless its dependency changes.",
    executionFlow:
      "1. Parent re-renders because search query changed.\n2. `TaskCard` receives the SAME `task` and the SAME `handleToggle` reference.\n3. `React.memo` sees props haven't changed -> skips re-rendering `TaskCard` entirely!",
    commonMistakes:
      "1. Using `useCallback` on a handler that is only passed to a standard HTML element `<button onClick={cb}>` (HTML buttons don't care about reference identity!).\n2. Forgetting dependencies in useCallback, causing stale closure bugs.",
    exercise:
      "In `TaskContext.jsx`, notice how `createTask`, `updateTask`, and `deleteTask` are all wrapped in `useCallback`.",
    interviewQuestion:
      "Explain the relationship between React.memo and useCallback. Why does React.memo often require useCallback to be effective?"
  },
  {
    id: "custom-hooks",
    category: "hooks",
    name: "Custom Hooks & Logic Reusability",
    simpleExplanation:
      "A custom hook is a JavaScript function whose name starts with 'use' and that can call other React hooks. In Java OOP, you might use a service or helper bean to share business logic across controllers; in React, custom hooks share stateful logic across components.",
    whyNeeded:
      "Before hooks, sharing stateful logic required complex patterns like Render Props or Higher-Order Components (HOCs). Custom hooks allow you to extract logic (like debouncing or localStorage sync) cleanly without altering component hierarchy.",
    filePath: "src/hooks/useDebounce.js",
    codeSnippet: `export function useDebounce(value, delay = 300) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    // Cancel timer on value change
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}`,
    importantLines:
      "Line 1: Function name begins with `use` (mandated by React's linter). Line 2: Encapsulates its own `useState`. Line 4: Uses `useEffect` with cleanup. Line 13: Returns the debounced value.",
    executionFlow:
      "1. User types in search box rapidly ('S', 'Sp', 'Spr', 'Spri', 'Spring').\n2. `useDebounce` cancels previous timers.\n3. After 300ms of inactivity, timer fires and sets `debouncedValue = 'Spring'`.\n4. Search filtering runs only ONCE instead of five times!",
    commonMistakes:
      "1. Violating the Rules of Hooks: Calling hooks conditionally (inside `if` statements or loops).\n2. Forgetting that each call to a custom hook has isolated state (they share logic, not state memory!).",
    exercise:
      "Look at `useTasks.js` and `useTheme.js` in the `src/hooks/` folder to see how they wrap React Context.",
    interviewQuestion:
      "What are the Rules of Hooks, and why must hook names always begin with the prefix 'use'?"
  },
  {
    id: "context-api",
    category: "state",
    name: "Context API & Avoiding Prop Drilling",
    simpleExplanation:
      "Context provides a way to pass data through the component tree without having to pass props down manually at every level ('prop drilling'). In Spring Boot, think of Context like a Scoped Bean or SecurityContextHolder accessible anywhere in the request lifecycle.",
    whyNeeded:
      "Passing `theme` or `userProfile` through 6 layers of intermediate components that don't even use the data is messy and brittle. Context makes data globally accessible to any descendant component.",
    filePath: "src/context/ThemeContext.jsx",
    codeSnippet: `const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState("light");

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be within ThemeProvider");
  return context;
}`,
    importantLines:
      "Line 1: `createContext()` creates the context object. Line 7: `<ThemeContext.Provider value={...}>` broadcasts state to all descendants. Line 14: `useContext(ThemeContext)` consumes it.",
    executionFlow:
      "1. `ThemeProvider` wraps the app.\n2. Any component in the subtree calls `useTheme()`.\n3. React reads the nearest Provider's value without passing through intermediate props.",
    commonMistakes:
      "1. Using Context for high-frequency rapidly changing state (e.g. mouse position): every consumer re-renders whenever the Provider's value object changes!\n2. Forgetting to wrap the application in the `<Provider>` component.",
    exercise:
      "Inspect `TaskContext.jsx` to see how `tasks`, `projects`, and CRUD actions are provided globally.",
    interviewQuestion:
      "When is Context API the right choice versus using local state or external state management libraries like Redux/Zustand?"
  },
  {
    id: "react-router-spa",
    category: "routing",
    name: "Client-Side Routing with React Router",
    simpleExplanation:
      "React Router enables Single Page Application (SPA) navigation. When the user clicks a link, the browser URL updates via the HTML5 History API, but NO full page reload occurs. Instead, React swaps the page component dynamically.",
    whyNeeded:
      "In traditional multi-page apps (like classic Spring MVC + JSP/Thymeleaf), every click sends an HTTP GET request for full HTML, causing page flashing and loss of client-side state. SPAs provide instantaneous transitions and app-like responsiveness.",
    filePath: "src/app/router.jsx",
    codeSnippet: `export const router = createBrowserRouter([
  {
    path: "/",
    element: <AppLayout />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: "tasks", element: <TasksPage /> },
      { path: "tasks/:taskId", element: <TaskDetailsPage /> },
      { path: "projects", element: <ProjectsPage /> },
      { path: "calendar", element: <CalendarPage /> },
      { path: "*", element: <NotFoundPage /> }
    ]
  }
]);`,
    importantLines:
      "Line 4: `<AppLayout />` contains persistent Sidebar and Navbar with `<Outlet />`. Line 8: Dynamic route parameter `:taskId` parsed in `TaskDetailsPage` via `useParams()`. Line 11: Wildcard `*` catches 404s.",
    executionFlow:
      "1. User clicks `<NavLink to='/tasks/task-101'>`.\n2. React Router prevents default browser navigation.\n3. History API updates URL bar to `/tasks/task-101`.\n4. Router renders `TaskDetailsPage` inside `<Outlet />` without re-rendering Sidebar or Navbar.",
    commonMistakes:
      "1. Using normal HTML anchor tags `<a href='/tasks'>` instead of `<Link to='/tasks'>` (anchor tags cause a full page reload and wipe in-memory state!).\n2. Forgetting to configure your backend (e.g. Spring Boot / Nginx) to forward all client routes to `index.html`.",
    exercise:
      "In `TaskDetailsPage.jsx`, look at how `useParams()` extracts `taskId` from the current route URL.",
    interviewQuestion:
      "What is the difference between client-side routing and server-side routing? How does HTML5 pushState make client-side routing possible?"
  },
  {
    id: "spring-boot-api-integration",
    category: "api",
    name: "API Integration & Spring Boot Readiness",
    simpleExplanation:
      "A clean frontend architecture separates UI components from HTTP communication through an API Service Layer (`apiClient.js`, `taskService.js`). UI components call service methods (`taskService.getAll()`), not raw `fetch()` directly.",
    whyNeeded:
      "Decoupling: If you migrate from mock data to Spring Boot, or change backend endpoint URLs, you only edit the service files, while your UI components remain 100% untouched.",
    filePath: "src/services/apiClient.js",
    codeSnippet: `// Universal Fetch Wrapper with Error Handling
export async function request(endpoint, options = {}) {
  const url = \`\${BASE_URL}\${endpoint}\`;
  const response = await fetch(url, {
    headers: { "Content-Type": "application/json", ...options.headers },
    ...options
  });

  if (response.status === 204) return null; // Standard Spring 204 No Content

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new ApiError(errorData.message || "Request failed", response.status);
  }

  return response.json();
}`,
    importantLines:
      "Line 1: `request()` standardizes JSON serialization and headers. Line 9: Gracefully handles Spring Boot's HTTP 204 No Content response for DELETE requests. Line 13: Throws typed `ApiError` with HTTP status code.",
    executionFlow:
      "1. Component calls `taskService.create(task)`.\n2. `apiClient` sends `POST /api/tasks` with JSON payload.\n3. If Spring Boot returns 201 Created, parsed JSON is returned.\n4. If 400 Bad Request, `ApiError` is thrown and caught in component `try/catch` to display validation errors.",
    commonMistakes:
      "1. Forgetting CORS configuration in Spring Boot (need `@CrossOrigin(origins = 'http://localhost:5173')` or a `WebMvcConfigurer`).\n2. Not handling HTTP 204 status (calling `response.json()` on 204 throws a JSON parse error!).",
    exercise:
      "Inspect `taskService.js` and observe how it switches seamlessly between local mock data and real Spring Boot REST endpoints.",
    interviewQuestion:
      "How do you handle CORS when connecting a Vite React frontend on port 5173 to a Spring Boot backend on port 8080 during local development?"
  },
  {
    id: "error-handling-and-boundaries",
    category: "api",
    name: "Error Boundaries & Resilience",
    simpleExplanation:
      "In React, a JavaScript error inside a component's render method unmounts the whole component tree, turning the page into a blank white screen. An Error Boundary is a React class component that catches render errors and displays a friendly fallback UI.",
    whyNeeded:
      "Production resilience: If one corrupted task object causes a crash in a table cell, the Error Boundary isolates the problem so the user can still use the rest of the application and click 'Reset Component'.",
    filePath: "src/components/common/ErrorBoundary.jsx",
    codeSnippet: `export class ErrorBoundary extends Component {
  state = { hasError: false, error: null };

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 text-center">
          <h3>Component Render Error</h3>
          <Button onClick={() => this.setState({ hasError: false })}>
            Try Again
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}`,
    importantLines:
      "Line 4: `static getDerivedStateFromError` synchronously updates state to display fallback UI. Line 8: `componentDidCatch` logs errors to telemetry. Line 18: Reset button clears error state.",
    executionFlow:
      "1. Child component throws exception during render (e.g. `cannot read property of undefined`).\n2. React catches it at nearest ErrorBoundary ancestor.\n3. ErrorBoundary renders fallback card instead of crashing whole app.",
    commonMistakes:
      "1. Thinking Error Boundaries catch errors in `fetch()` or event handlers (they do NOT! Event handlers must use standard `try/catch`).\n2. Not providing a reset/retry mechanism in the fallback UI.",
    exercise:
      "Check `AppLayout.jsx` to see how `<Outlet />` is wrapped inside `<ErrorBoundary>`.",
    interviewQuestion:
      "What errors can React Error Boundaries catch, and what errors can they NOT catch?"
  },
  {
    id: "tailwind-css-system",
    category: "tailwind",
    name: "Tailwind CSS Utility-First Design System",
    simpleExplanation:
      "Tailwind is a utility-first CSS framework that provides low-level atomic classes (e.g., `flex`, `p-4`, `text-sm`, `bg-indigo-600`, `dark:bg-slate-900`) directly inside your JSX.",
    whyNeeded:
      "No context switching between HTML and CSS files, zero CSS naming fatigue (no BEM classes like `task-card__header--active`), and automatic purging so the final production CSS file is typically under 15KB.",
    filePath: "src/components/dashboard/StatCard.jsx",
    codeSnippet: `<div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs hover:shadow-sm transition-all duration-200">
  <div className="flex items-start justify-between">
    <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1.5 tracking-tight">
      {value}
    </h3>
  </div>
</div>`,
    importantLines:
      "Line 1: `dark:bg-slate-900` adapts instantly to dark mode. Line 1: `hover:shadow-sm transition-all duration-200` creates smooth elevation micro-interactions. Line 3: `sm:text-3xl` handles responsive breakpoints.",
    executionFlow:
      "1. Vite PostCSS plugin processes Tailwind directives during build.\n2. Only the classes actually typed in the JSX are generated into the final CSS file.\n3. Browser applies native CSS rules with zero runtime JavaScript overhead.",
    commonMistakes:
      "1. Dynamically concatenating arbitrary string class names like `className={'bg-' + color + '-500'}` (Tailwind's scanner cannot detect dynamic strings; always use full class names!).\n2. Writing custom CSS when Tailwind utility classes already exist.",
    exercise:
      "Inspect `tailwind.config.js` to see how custom brand color tokens (`brand-50` through `brand-900`) and `darkMode: 'class'` are configured.",
    interviewQuestion:
      "How does Tailwind's compiler purge unused CSS, and why shouldn't you construct dynamic class names like `bg-${color}-500`?"
  },
  {
    id: "java-to-react-mental-model",
    category: "interview",
    name: "Mental Model: Java / Spring Boot vs Modern React",
    simpleExplanation:
      "In Spring Boot, the backend is object-oriented, synchronous (or reactive via WebFlux), and requests flow: Controller -> Service -> Repository -> Database. In React, the frontend is declarative and functional: UI = f(state). You never manually update the DOM; you update state, and React executes the function to project the new UI.",
    whyNeeded:
      "Java developers often try to treat React components like OOP classes with mutating fields. Shifting to declarative, immutable functional components is the key to mastering React.",
    filePath: "src/services/taskService.js",
    codeSnippet: `// Spring Boot Equivalent Concept:
// Controller: TaskController.java  -> React: Page & Component handlers
// Service: TaskService.java        -> React: taskService.js + useTasks()
// DTO / Entity: Task.java          -> React: JavaScript object schema
// SecurityContextHolder            -> React: Context API (Auth / Theme)
// Application.properties           -> React: .env (VITE_API_BASE_URL)
// Hibernate / JPA Repository       -> React: Browser localStorage or REST API calls`,
    importantLines:
      "Line 2-8: Direct architectural mapping between Spring enterprise concepts and React frontend architecture.",
    executionFlow:
      "1. State changes in frontend via React hook (`setTasks`).\n2. React re-evaluates the component tree.\n3. Service layer makes async HTTP request to Spring Boot backend.\n4. Spring Controller handles request and returns JSON response.",
    commonMistakes:
      "1. Trying to mutate objects in React state like you would mutate entity fields in Java.\n2. Treating `useEffect` like a constructor (effects run AFTER render, not before!).",
    exercise:
      "Compare `taskService.js` with a Spring Boot `@RestController` class you have written previously.",
    interviewQuestion:
      "How would you explain the difference between imperative DOM manipulation (like vanilla JS or jQuery) and declarative UI rendering (like React) to a backend developer?"
  }
];
