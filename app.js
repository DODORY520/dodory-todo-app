const STORAGE_KEY = "calendar-todos";
const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];
const PRIORITY_LABEL = { urgent: "긴급", normal: "보통", low: "낮음" };

const monthLabel = document.querySelector("#month-label");
const weekdays = document.querySelector("#weekdays");
const daysEl = document.querySelector("#days");
const kicker = document.querySelector("#kicker");
const dayTitle = document.querySelector("#day-title");
const remain = document.querySelector("#remain");
const form = document.querySelector("#form");
const titleInput = document.querySelector("#title");
const priorityInput = document.querySelector("#priority");
const listEl = document.querySelector("#list");
const emptyEl = document.querySelector("#empty");

const now = new Date();
const state = {
  year: now.getFullYear(),
  month: now.getMonth(),
  selected: dateKey(now),
  todos: loadTodos(),
};

WEEKDAYS.forEach((name) => {
  const cell = document.createElement("span");
  cell.textContent = name;
  weekdays.appendChild(cell);
});

document.querySelector("#prev").addEventListener("click", () => shiftMonth(-1));
document.querySelector("#next").addEventListener("click", () => shiftMonth(1));

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = titleInput.value.trim();
  if (!title) return;
  state.todos.push({
    id: crypto.randomUUID(),
    date: state.selected,
    title,
    priority: priorityInput.value,
    done: false,
  });
  saveTodos();
  titleInput.value = "";
  priorityInput.value = "normal";
  render();
  titleInput.focus();
});

render();

function shiftMonth(delta) {
  const next = new Date(state.year, state.month + delta, 1);
  state.year = next.getFullYear();
  state.month = next.getMonth();
  render();
}

function render() {
  renderCalendar();
  renderDay();
}

function renderCalendar() {
  monthLabel.textContent = `${state.year}. ${String(state.month + 1).padStart(2, "0")}`;
  daysEl.replaceChildren();

  const first = new Date(state.year, state.month, 1);
  const start = new Date(first);
  start.setDate(1 - first.getDay());

  for (let i = 0; i < 42; i += 1) {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    const key = dateKey(date);
    const outside = date.getMonth() !== state.month;
    const tasks = todosOn(key);
    const openUrgent = tasks.some((todo) => !todo.done && todo.priority === "urgent");
    const hasOpen = tasks.some((todo) => !todo.done);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "day-btn";
    button.textContent = String(date.getDate());
    button.setAttribute("aria-label", `${key} 할일 ${tasks.length}개`);
    button.setAttribute("aria-pressed", String(key === state.selected));
    if (outside) button.classList.add("is-outside");
    if (key === dateKey(new Date())) button.classList.add("is-today");
    if (key === state.selected) button.classList.add("is-selected");
    if (hasOpen) {
      const mark = document.createElement("span");
      mark.className = openUrgent ? "mark is-urgent" : "mark";
      button.appendChild(mark);
    }
    button.addEventListener("click", () => {
      state.selected = key;
      if (outside) {
        state.year = date.getFullYear();
        state.month = date.getMonth();
      }
      render();
    });
    daysEl.appendChild(button);
  }
}

function renderDay() {
  const [year, month, day] = state.selected.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  const today = dateKey(new Date());
  kicker.textContent = state.selected === today ? "Today" : WEEKDAYS[date.getDay()];
  dayTitle.textContent = `${month}월 ${day}일`;

  const tasks = todosOn(state.selected).slice().sort(compareTodos);
  const left = tasks.filter((todo) => !todo.done).length;
  remain.textContent = tasks.length === 0 ? "" : left === 0 ? "모두 완료" : `${left}개 남음`;

  emptyEl.hidden = tasks.length > 0;
  listEl.replaceChildren();

  tasks.forEach((todo) => {
    const item = document.createElement("li");
    item.className = todo.done ? "item is-done" : "item";

    const check = document.createElement("input");
    check.type = "checkbox";
    check.className = "check";
    check.checked = todo.done;
    check.setAttribute("aria-label", `${todo.title} 완료`);
    check.addEventListener("change", () => {
      todo.done = check.checked;
      saveTodos();
      render();
    });

    const title = document.createElement("span");
    title.className = "title";
    if (todo.priority === "urgent") title.classList.add("is-urgent");
    if (todo.priority === "low") title.classList.add("is-low");
    title.textContent = todo.title;

    const prio = document.createElement("span");
    prio.className = todo.priority === "urgent" ? "prio is-urgent" : "prio";
    prio.textContent = PRIORITY_LABEL[todo.priority] || "보통";

    item.append(check, title, prio);
    listEl.appendChild(item);
  });
}

function todosOn(key) {
  return state.todos.filter((todo) => todo.date === key);
}

function compareTodos(a, b) {
  if (a.done !== b.done) return a.done ? 1 : -1;
  const rank = { urgent: 0, normal: 1, low: 2 };
  return (rank[a.priority] ?? 1) - (rank[b.priority] ?? 1);
}

function dateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function loadTodos() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (todo) =>
        todo &&
        typeof todo.id === "string" &&
        typeof todo.date === "string" &&
        typeof todo.title === "string" &&
        (todo.priority === "urgent" || todo.priority === "normal" || todo.priority === "low")
    );
  } catch {
    return [];
  }
}

function saveTodos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.todos));
}
