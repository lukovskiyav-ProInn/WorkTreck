// ===================== DATA =====================
const STORAGE_KEY = 'yougile-clone-data-v3';

const defaultData = {
  company: { id: null, name: 'Моя компания' },
  users: [
    { id: 'u1', name: 'Администратор', email: 'admin@company.ru', role: 'owner' },
    { id: 'u2', name: 'Алексей', email: 'alexey@company.ru', role: 'member' },
    { id: 'u3', name: 'Мария', email: 'maria@company.ru', role: 'member' },
    { id: 'u4', name: 'Иван', email: 'ivan@company.ru', role: 'member' },
    { id: 'u5', name: 'Ольга', email: 'olga@company.ru', role: 'member' }
  ],
  currentUserId: 'u1',
  projects: [
    {
      id: 'p1',
      name: 'Разработка продукта',
      boards: [
        {
          id: 'b1',
          name: 'Основная доска',
          columns: [
            {
              id: 'col1',
              title: 'Нужно сделать',
              tasks: [
                {
                  id: 't1',
                  title: 'Спроектировать архитектуру приложения',
                  description: 'Определить стек, структуру БД и основные модули.',
                  assigneeId: 'u2',
                  deadline: '2026-12-05',
                  priority: 'high',
                  subtasks: [
                    { id: 's1', title: 'Выбрать backend', done: true },
                    { id: 's2', title: 'Схема базы данных', done: false },
                    { id: 's3', title: 'API endpoints', done: false }
                  ],
                  attachments: [],
                  messages: [
                    { id: 'm1', authorId: 'u2', text: 'Начинаю с выбора стека', time: '10:15' },
                    { id: 'm2', authorId: 'u1', text: 'Ок, жду предложение', time: '10:22' }
                  ]
                },
                {
                  id: 't2',
                  title: 'Нарисовать макеты основных экранов',
                  description: 'Главная, доска, карточка задачи, сайдбар.',
                  assigneeId: 'u3',
                  deadline: '2026-11-30',
                  priority: 'urgent',
                  subtasks: [],
                  attachments: [],
                  messages: []
                }
              ]
            },
            {
              id: 'col2',
              title: 'В работе',
              tasks: [
                {
                  id: 't3',
                  title: 'Реализовать авторизацию',
                  description: 'Email + пароль, восстановление, роли.',
                  assigneeId: 'u4',
                  deadline: '2026-12-10',
                  priority: 'normal',
                  subtasks: [
                    { id: 's4', title: 'Форма входа', done: true },
                    { id: 's5', title: 'JWT', done: false }
                  ],
                  attachments: [],
                  messages: [
                    { id: 'm3', authorId: 'u4', text: 'Форму сделал, теперь токены', time: '09:40' }
                  ]
                }
              ]
            },
            {
              id: 'col3',
              title: 'Готово',
              tasks: [
                {
                  id: 't4',
                  title: 'Настроить CI/CD',
                  description: '',
                  assigneeId: 'u5',
                  deadline: '',
                  priority: 'normal',
                  subtasks: [
                    { id: 's6', title: 'GitHub Actions', done: true },
                    { id: 's7', title: 'Деплой на Vercel', done: true }
                  ],
                  attachments: [],
                  messages: []
                }
              ]
            }
          ]
        }
      ]
    },
    {
      id: 'p2',
      name: 'Маркетинг',
      boards: [
        {
          id: 'b2',
          name: 'Контент-план',
          columns: [
            { id: 'col4', title: 'Идеи', tasks: [] },
            { id: 'col5', title: 'В работе', tasks: [] },
            { id: 'col6', title: 'Опубликовано', tasks: [] }
          ]
        }
      ]
    }
  ],
  currentProjectId: 'p1',
  currentBoardId: 'b1'
};

function normalizeState(s) {
  if (!s || typeof s !== 'object') s = {};
  if (!s.company || typeof s.company !== 'object') s.company = { id: null, name: 'Моя компания' };
  if (!Array.isArray(s.users)) s.users = [];
  if (!Array.isArray(s.projects)) s.projects = [];
  if (!Array.isArray(s.generalChat)) s.generalChat = [];
  return s;
}


let state = (typeof USE_SUPABASE !== 'undefined' && USE_SUPABASE) 
  ? normalizeState({ company: { id: null, name: 'Моя компания' }, users: [], projects: [], currentProjectId: null, currentBoardId: null, currentUserId: null }) 
  : loadState();
let searchQuery = '';
let boardFilter = { assigneeId: '', priority: '', department: '', mine: false, overdue: false };
let currentView = 'board';
const selectedTaskIds = new Set();
let activeTimer = null; // { taskId, startedAt }
const TEMPLATES_KEY = 'yougile-task-templates-v1';
const NOTIF_KEY = 'worktrek-notifications-v1';

// ===================== ИКОНКИ =====================
const svgIcon = (body) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
const ICONS = {
  calendar: svgIcon('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
  clip: svgIcon('<path d="M21 11.5l-8.6 8.6a5.5 5.5 0 01-7.8-7.8l8.6-8.6a3.7 3.7 0 015.2 5.2l-8.6 8.6a1.8 1.8 0 01-2.6-2.6l7.9-7.9"/>'),
  chat: svgIcon('<path d="M21 12a8 8 0 01-11.5 7.2L4 20l1-4.4A8 8 0 1121 12z"/>'),
  gear: svgIcon('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 01-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 010-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 014 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 010 4h-.1a1.7 1.7 0 00-1.5 1z"/>'),
  pencil: svgIcon('<path d="M4 20h4L19 9a2.8 2.8 0 00-4-4L4 16v4z"/><path d="M14 6l4 4"/>'),
  folder: svgIcon('<path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z"/>'),
  save: svgIcon('<path d="M5 3h11l3 3v13a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2z"/><path d="M7 3v5h8V3M7 21v-7h10v7"/>'),
  trash: svgIcon('<path d="M4 7h16M10 11v6m4-6v6M6 7l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12M9 7V4h6v3"/>'),
  check: svgIcon('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  play: svgIcon('<path d="M7 5l12 7-12 7V5z"/>'),
  stop: svgIcon('<rect x="6" y="6" width="12" height="12" rx="2"/>'),
  chevron: svgIcon('<path d="M9 6l6 6-6 6"/>'),
  left: svgIcon('<path d="M15 6l-6 6 6 6"/>'),
  right: svgIcon('<path d="M9 6l6 6-6 6"/>'),
  close: svgIcon('<path d="M6 6l12 12M18 6L6 18"/>'),
  image: svgIcon('<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-8 8"/>'),
  file: svgIcon('<path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8l-5-5z"/><path d="M14 3v5h5"/>'),
  table: svgIcon('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16"/>'),
  archive: svgIcon('<rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v9a2 2 0 002 2h10a2 2 0 002-2V9M10 13h4"/>')
};

const CARD_COLORS = ['', 'blue', 'green', 'orange', 'red', 'purple', 'pink'];
const COLOR_HEX = { blue:'#3b82f6', green:'#16a34a', orange:'#d97706', red:'#dc2626', purple:'#7c3aed', pink:'#db2777' };

let currentTaskId = null;
/** Контекст чата: { type: 'task'|'general', taskId?: string } */
let chatContext = null;
let chatPanelMode = 'closed'; // closed | open | minimized

const expandedSubtasks = new Set(); // task ids with open subtask list
let chatReplyToId = null;
let chatEditId = null;
let chatPendingFile = null;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.projects) && Array.isArray(parsed.users)) {
        return normalizeState(parsed);
      }
      console.warn('[YouGile] localStorage содержит неполные данные, сброс к демо');
    }
  } catch (e) {
    console.warn('[YouGile] loadState error', e);
  }
  return normalizeState(structuredClone(defaultData));
}

function logActivity(task, text) {
  if (!task) return;
  if (!task.activity) task.activity = [];
  const user = getCurrentUser();
  task.activity.unshift({
    id: uid(),
    text,
    userId: state.currentUserId,
    userName: user?.name || 'Система',
    time: new Date().toLocaleString('ru-RU', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
  });
  if (task.activity.length > 50) task.activity.length = 50;
}

function loadTemplates() {
  try { return JSON.parse(localStorage.getItem(TEMPLATES_KEY) || '[]'); } catch { return []; }
}
function saveTemplates(list) {
  localStorage.setItem(TEMPLATES_KEY, JSON.stringify(list));
}

function formatDuration(sec) {
  sec = Math.max(0, Math.floor(sec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return [h, m, s].map(n => String(n).padStart(2, '0')).join(':');
}

function taskTimeTotal(task) {
  let total = 0;
  for (const e of (task.timeEntries || [])) total += e.seconds || 0;
  if (activeTimer && activeTimer.taskId === task.id) {
    total += Math.floor((Date.now() - activeTimer.startedAt) / 1000);
  }
  return total;
}

function ensureChatState() {
  if (!state.generalChat) state.generalChat = [];
}


function showLoader(text) {
  const el = document.getElementById('globalLoader');
  const t = document.getElementById('globalLoaderText');
  if (t) t.textContent = text || 'Загрузка…';
  if (el) el.style.display = 'flex';
}
function hideLoader() {
  const el = document.getElementById('globalLoader');
  if (el) el.style.display = 'none';
}

function playNotifySound() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = 880;
    g.gain.value = 0.04;
    o.connect(g); g.connect(ctx.destination);
    o.start();
    setTimeout(() => { o.frequency.value = 1175; }, 80);
    setTimeout(() => { o.stop(); ctx.close(); }, 220);
  } catch (_) {}
}

function isOverdueDate(iso) {
  if (!iso) return false;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  d.setHours(0, 0, 0, 0);
  return d < today;
}

function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { console.warn('[YouGile] localStorage write failed', e); }
}

function uid() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // Запасной вариант для HTTP (небезопасный контекст)
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

function getUser(id) {
  return state.users.find(u => u.id === id) || { name: 'Неизвестный', email: '' };
}

function getCurrentUser() {
  return getUser(state.currentUserId);
}

function getCurrentProject() {
  if (!state.projects || !state.projects.length) return { id: null, name: '—', boards: [] };
  return state.projects.find(p => p.id === state.currentProjectId) || state.projects[0];
}

function getCurrentBoard() {
  const project = getCurrentProject();
  if (!project || !project.boards || !project.boards.length) return { id: null, name: '—', columns: [] };
  return project.boards.find(b => b.id === state.currentBoardId) || project.boards[0];
}

function findTask(taskId) {
  for (const project of state.projects) {
    for (const board of project.boards) {
      for (const col of board.columns) {
        const task = col.tasks.find(t => t.id === taskId);
        if (task) return { task, column: col, board, project };
      }
    }
  }
  return null;
}

function formatSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

function fileIcon(name) {
  const ext = (String(name || '').split('.').pop() || '').toLowerCase();
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'heic'].includes(ext)) return ICONS.image;
  if (['xls', 'xlsx', 'csv', 'numbers'].includes(ext)) return ICONS.table;
  if (['zip', 'rar', '7z'].includes(ext)) return ICONS.archive;
  if (['pdf', 'doc', 'docx', 'txt', 'pages'].includes(ext)) return ICONS.file;
  return ICONS.clip;
}

(function () {
function showToast({ title, text, type, taskId }) {
  const stack = document.getElementById('toastStack');
  if (!stack) return;
  const el = document.createElement('div');
  el.className = 'toast ' + (type || '');
  el.innerHTML = `<div class="toast-title">${escapeHtml(title || 'Уведомление')}</div>
    <div class="toast-text">${escapeHtml(text || '')}</div>`;
  el.addEventListener('click', () => {
    el.remove();
    if (taskId) openTaskChatPanel(taskId);
  });
  stack.appendChild(el);
  setTimeout(() => { el.remove(); }, 6000);
}

// ===================== RENDER =====================
function render() {
  try {
    renderProjects();
    renderUsers();
    renderBoards();
    renderFilters();
    renderBoard();
    renderAssigneeSelect();
    renderNotificationBell();

    const companyName = (state.company && state.company.name) || 'Моя компания';
    const project = getCurrentProject();
    const board = getCurrentBoard();
    const user = getCurrentUser() || { name: 'Пользователь' };

    const elCompany = document.getElementById('currentCompanyName');
    if (elCompany) elCompany.textContent = companyName;

    const elProject = document.getElementById('currentProjectName');
    if (elProject) elProject.textContent = project.name || 'Проект';

    const boardNameEl = document.getElementById('currentBoardName');
    if (boardNameEl) boardNameEl.textContent = board.name || 'Доска';

    const elUserName = document.getElementById('currentUserName');
    if (elUserName) elUserName.textContent = user.name || 'Пользователь';

    const elAvatar = document.getElementById('currentUserAvatar');
    if (elAvatar) elAvatar.textContent = (user.name || 'А')[0].toUpperCase();
  } catch (e) {
    console.error('[YouGile] render error', e);
  }
}

function renderBoards() {
  const sel = document.getElementById('boardSelect');
  if (!sel) return;
  const project = getCurrentProject();
  const boards = project.boards || [];
  sel.innerHTML = boards.map(b =>
    `<option value="${b.id}" ${b.id === state.currentBoardId ? 'selected' : ''}>${escapeHtml(b.name)}</option>`
  ).join('');
}


function renderFilters() {
  const sel = document.getElementById('filterAssignee');
  if (sel) {
    const current = boardFilter.assigneeId || '';
    sel.innerHTML = '<option value="">Все исполнители</option>' +
      (state.users || []).map(u =>
        `<option value="${u.id}" ${u.id === current ? 'selected' : ''}>${escapeHtml(u.name)}</option>`
      ).join('');
  }
  const dep = document.getElementById('filterDepartment');
  if (dep) {
    const departments = Array.from(new Set(
      (state.users || []).map(u => (u.department || '').trim()).filter(Boolean)
    )).sort();
    const cur = boardFilter.department || '';
    dep.innerHTML = '<option value="">Все отделы</option>' +
      departments.map(d => `<option value="${escapeHtml(d)}" ${d === cur ? 'selected' : ''}>${escapeHtml(d)}</option>`).join('');
  }
  const pri = document.getElementById('filterPriority');
  if (pri) pri.value = boardFilter.priority || '';
}

function dedupeProjects() {
  const seen = new Set();
  const out = [];
  for (const p of state.projects || []) {
    if (!p || !p.id || seen.has(p.id)) continue;
    seen.add(p.id);
    out.push(p);
  }
  // same name different ids — оставляем все, но сортируем; дубликаты id убираем
  state.projects = out;
}

function renderProjects() {
  const list = document.getElementById('projectsList');
  if (!list) return;
  dedupeProjects();
  list.innerHTML = (state.projects || []).map(p => `
    <div class="project-item ${p.id === state.currentProjectId ? 'active' : ''}" data-id="${p.id}">
      <span class="proj-name">${ICONS.folder}<span>${escapeHtml(p.name)}</span></span>
      <span class="proj-actions">
        <button type="button" class="proj-rename" data-id="${p.id}" title="Переименовать" aria-label="Переименовать">${ICONS.pencil}</button>
        <button type="button" class="proj-delete danger" data-id="${p.id}" title="Удалить">×</button>
      </span>
    </div>
  `).join('');
  list.querySelectorAll('.project-item').forEach(el => {
    el.addEventListener('click', (e) => {
      if (e.target.closest('.proj-actions')) return;
      state.currentProjectId = el.dataset.id;
      const project = getCurrentProject();
      state.currentBoardId = project.boards[0]?.id;
      saveState();
      render();
    });
  });
  list.querySelectorAll('.proj-rename').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      await renameProject(btn.dataset.id);
    });
  });
  list.querySelectorAll('.proj-delete').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      await deleteProject(btn.dataset.id);
    });
  });
}

async function renameProject(projectId) {
  const project = state.projects.find(p => p.id === projectId);
  if (!project) return;
  const name = prompt('Название проекта:', project.name);
  if (!name || !name.trim() || name.trim() === project.name) return;
  project.name = name.trim();
  saveState();
  render();
  if (isCloudMode && supabase) {
    try {
      const { error } = await supabase.from('projects').update({ name: project.name }).eq('id', project.id);
      if (error) console.warn('[YouGile] rename project', error);
    } catch (e) { console.warn(e); }
  }
}

async function deleteProject(projectId) {
  if ((state.projects || []).length <= 1) {
    alert('Нельзя удалить единственный проект');
    return;
  }
  const project = state.projects.find(p => p.id === projectId);
  if (!project) return;
  if (!confirm('Удалить проект «' + project.name + '» и все его доски/задачи?')) return;
  state.projects = state.projects.filter(p => p.id !== projectId);
  if (state.currentProjectId === projectId) {
    state.currentProjectId = state.projects[0].id;
    state.currentBoardId = state.projects[0].boards[0]?.id;
  }
  saveState();
  render();
  if (isCloudMode && supabase) {
    try {
      const { error } = await supabase.from('projects').delete().eq('id', projectId);
      if (error) console.warn('[YouGile] delete project', error);
    } catch (e) { console.warn(e); }
  }
}

// Роли: administrator > gip > gap > manager > member
// owner приравнивается к administrator
const ROLE_RANK = {
  owner: 100,
  administrator: 90,
  admin: 90, // совместимость
  gip: 70,
  gap: 60,
  manager: 40,
  member: 10
};

function roleLabel(role) {
  const map = {
    owner: 'Администратор',
    administrator: 'Администратор',
    admin: 'Администратор',
    gip: 'ГИП',
    gap: 'ГАП',
    manager: 'Руководитель',
    member: 'Исполнитель'
  };
  return map[role] || 'Исполнитель';
}

function roleOptionsHtml(selected) {
  const roles = [
    ['administrator', 'Администратор'],
    ['gip', 'ГИП'],
    ['gap', 'ГАП'],
    ['manager', 'Руководитель'],
    ['member', 'Исполнитель']
  ];
  const sel = selected === 'owner' || selected === 'admin' ? 'administrator' : selected;
  return roles.map(([v, l]) =>
    `<option value="${v}" ${sel === v ? 'selected' : ''}>${l}</option>`
  ).join('');
}

function getMyRole() {
  const me = state.users.find(u => u.id === state.currentUserId);
  return me?.role || 'member';
}

function roleRank(role) {
  return ROLE_RANK[role] ?? 10;
}

function isOwner() {
  const r = getMyRole();
  return r === 'owner' || r === 'administrator' || r === 'admin';
}

function isAdminOrOwner() {
  return roleRank(getMyRole()) >= 90;
}

function canManageUsers() {
  return roleRank(getMyRole()) >= 90;
}

/**
 * Видимость задач:
 * - Администратор, ГИП, ГАП — все задачи, все отделы
 * - Руководитель — задачи своего отдела (исполнители из того же department)
 * - Исполнитель — только задачи, где он назначен
 */
function canViewTask(task) {
  const me = state.users.find(u => u.id === state.currentUserId);
  const role = me?.role || 'member';
  const rank = roleRank(role);

  // Администратор / ГИП / ГАП — полный обзор
  if (rank >= 60) return true;

  const ids = getTaskAssigneeIds(task);

  // Руководитель — отдел
  if (rank >= 40) {
    const myDep = (me?.department || '').trim();
    if (!myDep) return true; // отдел не указан — не режем видимость
    if (!ids.length) return true; // без исполнителей — видна руководителю
    return ids.some(id => {
      const u = getUser(id);
      return u && (u.department || '').trim() === myDep;
    });
  }

  // Исполнитель — только свои
  return ids.includes(state.currentUserId);
}


function renderUsers() {
  const list = document.getElementById('usersList');
  if (!list) return;
  const owner = isOwner();
  list.innerHTML = (state.users || []).map(u => {
    const canDelete = canManageUsers() && u.role !== 'owner' && u.id !== state.currentUserId;
    const canEditRole = canManageUsers() && u.id !== state.currentUserId && u.role !== 'owner';
    return `
      <div class="user-item" data-id="${u.id}">
        <div class="u-avatar">${escapeHtml((u.name || '?')[0].toUpperCase())}</div>
        <div class="u-info">
          <div class="u-name">${escapeHtml(u.name)}</div>
          <div class="u-email">${escapeHtml(u.email)}</div>
          ${(u.position || u.department) ? `<div class="u-meta">${escapeHtml([u.position, u.department].filter(Boolean).join(' · '))}</div>` : ''}
          ${canEditRole ? `
            <select class="role-select" data-id="${u.id}" title="Роль">
              ${roleOptionsHtml(u.role)}
            </select>
          ` : `<div class="u-role">${roleLabel(u.role)}</div>`}
        </div>
        ${canDelete ? `<button class="u-remove" data-id="${u.id}" title="Удалить сотрудника">×</button>` : ''}
      </div>
    `;
  }).join('');

  list.querySelectorAll('.u-remove').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      deleteUser(btn.dataset.id);
    });
  });
  list.querySelectorAll('.role-select').forEach(sel => {
    sel.addEventListener('change', async () => {
      const id = sel.dataset.id;
      const role = sel.value;
      const u = state.users.find(x => x.id === id);
      if (!u) return;
      u.role = role;
      saveState();
      render();
      if (isCloudMode && supabase) {
        const { error } = await supabase.from('profiles').update({ role }).eq('id', id);
        if (error) console.warn('[YouGile] role update', error);
        else console.log('[YouGile] role updated', id, role);
      }
    });
  });
}

async function deleteUser(userId) {
  const user = state.users.find(u => u.id === userId);
  if (!user) return;
  if (user.role === 'owner') { alert('Нельзя удалить владельца компании'); return; }
  if (user.id === state.currentUserId) { alert('Нельзя удалить самого себя'); return; }
  if (!confirm(`Удалить сотрудника «${user.name}» (${user.email})?`)) return;

  // Снимаем с задач
  for (const project of state.projects) {
    for (const board of project.boards) {
      for (const col of board.columns) {
        for (const task of col.tasks) {
          const ids = getTaskAssigneeIds(task);
          if (ids.includes(userId) || task.assigneeId === userId) {
            setTaskAssignees(task, ids.filter(id => id !== userId));
            persistTask(task, col.id);
          }
        }
      }
    }
  }

  // Удаляем из state
  state.users = state.users.filter(u => u.id !== userId);
  saveState();
  render();

  // Удаляем из Supabase
  if (isCloudMode && supabase) {
    try {
      const { error } = await supabase.from('profiles').delete().eq('id', userId);
      if (error) console.warn('[YouGile] delete profile', error);
    } catch (e) {
      console.warn('[YouGile] delete profile', e);
    }
  }
}

function getTaskAssigneeIds(task) {
  if (!task) return [];
  if (Array.isArray(task.assigneeIds) && task.assigneeIds.length) return task.assigneeIds.filter(Boolean);
  if (task.assigneeId) return [task.assigneeId];
  return [];
}


function walkSubtasks(subs, fn, depth = 0) {
  for (const s of subs || []) {
    fn(s, depth);
    if (s.children && s.children.length) walkSubtasks(s.children, fn, depth + 1);
  }
}

function countSubtasks(subs) {
  let total = 0, done = 0;
  walkSubtasks(subs, (s) => { total++; if (s.done) done++; });
  return { total, done };
}

function findSubtask(subs, id, parent = null) {
  for (const s of subs || []) {
    if (s.id === id) return { sub: s, parent, list: subs };
    if (s.children) {
      const f = findSubtask(s.children, id, s);
      if (f) return f;
    }
  }
  return null;
}

function setTaskAssignees(task, ids) {
  const unique = Array.from(new Set((ids || []).filter(Boolean)));
  task.assigneeIds = unique;
  task.assigneeId = unique[0] || null;
}

function renderAssigneeSelect(selectedIds) {
  const box = document.getElementById('taskAssigneeList');
  if (!box) return;
  const selected = new Set(selectedIds || []);
  box.innerHTML = (state.users || []).map(u => `
    <label class="assignee-option">
      <input type="checkbox" value="${u.id}" ${selected.has(u.id) ? 'checked' : ''} />
      ${avatarHtml(u)}
      <span class="nm">${escapeHtml(u.name)}</span>
      <span class="em">${escapeHtml(roleLabel(u.role))}</span>
    </label>
  `).join('') || '<div style="color:var(--text-muted);font-size:13px;padding:6px">Нет сотрудников</div>';
}

function readSelectedAssigneeIds() {
  const box = document.getElementById('taskAssigneeList');
  if (!box) return [];
  return Array.from(box.querySelectorAll('input[type="checkbox"]:checked')).map(el => el.value);
}

function renderBoard() {
  const board = getCurrentBoard();
  const container = document.getElementById('board');
  if (!container) return;
  if (!board || !board.columns || !board.columns.length) {
    container.innerHTML = '<div class="empty-board">Нет колонок. Добавьте первую колонку →</div>';
    return;
  }
  const q = searchQuery.toLowerCase().trim();
  container.innerHTML = board.columns.map(col => {
    let tasks = col.tasks || [];
    if (q) {
      tasks = tasks.filter(t =>
        (t.title || '').toLowerCase().includes(q) ||
        (t.description || '').toLowerCase().includes(q)
      );
    }
    // видимость по роли
    tasks = tasks.filter(t => canViewTask(t));
    if (boardFilter.mine) {
      tasks = tasks.filter(t => getTaskAssigneeIds(t).includes(state.currentUserId));
    }
    if (boardFilter.overdue) {
      tasks = tasks.filter(t => isOverdueDate(t.deadline));
    }
    if (boardFilter.assigneeId) {
      tasks = tasks.filter(t => getTaskAssigneeIds(t).includes(boardFilter.assigneeId));
    }
    if (boardFilter.department) {
      tasks = tasks.filter(t => {
        const ids = getTaskAssigneeIds(t);
        return ids.some(id => {
          const u = getUser(id);
          return u && (u.department || '') === boardFilter.department;
        });
      });
    }
    if (boardFilter.priority) {
      tasks = tasks.filter(t => (t.priority || 'normal') === boardFilter.priority);
    }
    return `
      <div class="column" data-col-id="${col.id}">
        <div class="column-header" draggable="true" data-col-drag="${col.id}" title="Перетащите, чтобы переместить колонку">
          <div class="column-header-left">
            <span class="col-drag-handle" aria-hidden="true">⋮⋮</span>
            <span class="column-title" data-col-id="${col.id}">${escapeHtml(col.title)}</span>
            <span class="column-count">${tasks.length}</span>
          </div>
          <div class="column-actions">
            <button class="col-btn" data-action="move-left" data-col-id="${col.id}" title="Влево" aria-label="Влево">${ICONS.left}</button>
            <button class="col-btn" data-action="move-right" data-col-id="${col.id}" title="Вправо" aria-label="Вправо">${ICONS.right}</button>
            <button class="col-btn" data-action="rename" data-col-id="${col.id}" title="Переименовать" aria-label="Переименовать">${ICONS.pencil}</button>
            <button class="col-btn danger" data-action="delete" data-col-id="${col.id}" title="Удалить колонку" aria-label="Удалить колонку">${ICONS.close}</button>
          </div>
        </div>
        <div class="column-cards" data-col-id="${col.id}">
          ${tasks.map(task => renderCard(task)).join('')}
        </div>
      </div>
    `;
  }).join('');

  container.querySelectorAll('.col-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const colId = btn.dataset.colId;
      if (btn.dataset.action === 'move-left') {
        moveColumn(colId, -1);
      } else if (btn.dataset.action === 'move-right') {
        moveColumn(colId, 1);
      } else if (btn.dataset.action === 'rename') {
        const col = getCurrentBoard().columns.find(c => c.id === colId);
        if (!col) return;
        const name = prompt('Новое название колонки:', col.title);
        if (name && name.trim()) { col.title = name.trim(); persistColumn(col, getCurrentBoard().id); render(); }
      } else if (btn.dataset.action === 'delete') {
        if (!confirm('Удалить колонку и все задачи в ней?')) return;
        getCurrentBoard().columns = getCurrentBoard().columns.filter(c => c.id !== colId);
        saveState(); render();
      }
    });
  });

  container.querySelectorAll('.column-title').forEach(el => {
    el.addEventListener('dblclick', () => {
      const col = getCurrentBoard().columns.find(c => c.id === el.dataset.colId);
      if (!col) return;
      const name = prompt('Новое название колонки:', col.title);
      if (name && name.trim()) { col.title = name.trim(); persistColumn(col, getCurrentBoard().id); render(); }
    });
  });
  setupDragAndDrop();
}

function renderCard(task) {
  const subs = task.subtasks || [];
  const { total, done } = countSubtasks(subs);
  const progress = total ? Math.round((done / total) * 100) : 0;
  const assignees = getTaskAssigneeIds(task).map(id => getUser(id)).filter(u => u && u.name);
  const filesCount = (task.attachments || []).length;
  const msgCount = (task.messages || []).length;
  const stickers = task.stickers || [];
  const priorityClass = task.priority === 'urgent' ? 'priority-urgent' : task.priority === 'high' ? 'priority-high' : '';
  const priorityLabel = task.priority === 'urgent' ? 'Срочно' : task.priority === 'high' ? 'Важно' : '';
  const expanded = expandedSubtasks.has(task.id);
  const selected = selectedTaskIds.has(task.id);
  const colorClass = task.color ? 'color-' + task.color : '';
  const overdue = isOverdueDate(task.deadline);
  const chatActive = chatContext?.type === 'task' && chatContext.taskId === task.id && chatPanelMode !== 'closed';
  const flatSubs = [];
  walkSubtasks(subs, (s, depth) => flatSubs.push({ s, depth }));
  const subList = total ? `
    <div class="card-subtasks ${expanded ? 'open' : ''}" data-subs-for="${task.id}">
      ${flatSubs.map(({ s, depth }) => {
        const subAssignees = getTaskAssigneeIds(s).map(id => getUser(id)).filter(u => u && u.name);
        return `
        <div class="card-subtask ${s.done ? 'done' : ''}" data-sub-id="${s.id}" style="padding-left:${6 + depth * 14}px">
          <input type="checkbox" class="card-sub-check" data-task-id="${task.id}" data-sub-id="${s.id}" ${s.done ? 'checked' : ''} />
          <span class="card-sub-title">${escapeHtml(s.title)}</span>
          ${s.deadline ? `<span class="sticker deadline sub-deadline ${isOverdueDate(s.deadline) ? 'overdue' : ''}">${ICONS.calendar}${formatDate(s.deadline)}</span>` : ''}
          ${subAssignees.length ? `<span class="avatar-stack mini">${subAssignees.slice(0,3).map(a => avatarHtml(a)).join('')}</span>` : ''}
          <button type="button" class="card-sub-settings" data-task-id="${task.id}" data-sub-id="${s.id}" title="Настройки подзадачи" aria-label="Настройки подзадачи">${ICONS.gear}</button>
        </div>`;
      }).join('')}
    </div>` : '';

  return `
    <div class="card ${expanded ? 'has-open-subs' : ''} ${selected ? 'selected' : ''} ${colorClass} ${chatActive ? 'chat-active' : ''} ${overdue ? 'overdue' : ''}" draggable="true" data-task-id="${task.id}">
      <input type="checkbox" class="card-check" data-select-task="${task.id}" ${selected ? 'checked' : ''} title="Выбрать" />
      <button type="button" class="card-settings" data-open-task="${task.id}" title="Настройки задачи" aria-label="Настройки задачи">${ICONS.gear}</button>
      <div class="card-main">
        <div class="card-title">${overdue ? '<span class="overdue-dot" title="Просрочено"></span>' : ''}${escapeHtml(task.title)}</div>
        <div class="card-meta">
          ${assignees.length ? `<span class="avatar-stack">${assignees.slice(0,4).map(a => avatarHtml(a)).join('')}${assignees.length > 4 ? `<span class="sticker">+${assignees.length-4}</span>` : ''}</span>` : ''}
          ${task.deadline ? `<span class="sticker deadline ${overdue ? 'overdue' : ''}">${ICONS.calendar}${formatDate(task.deadline)}${overdue ? ' · просрочено' : ''}</span>` : ''}
          ${priorityLabel ? `<span class="sticker ${priorityClass}">${priorityLabel}</span>` : ''}
          ${stickers.map(t => `<span class="sticker" style="background:var(--primary-soft);color:var(--primary)">${escapeHtml(t)}</span>`).join('')}
          ${filesCount ? `<span class="sticker">${ICONS.clip}${filesCount}</span>` : ''}
          ${msgCount ? `<span class="sticker">${ICONS.chat}${msgCount}</span>` : ''}
        </div>
        ${total ? `
          <div class="card-sub-bar">
            <button type="button" class="subtasks-toggle" data-toggle-subs="${task.id}" title="Подзадачи">
              <span class="chevron ${expanded ? 'open' : ''}">${ICONS.chevron}</span>
              <span>${done}/${total} подзадач</span>
            </button>
            <div class="progress-bar"><div class="progress-fill" style="width:${progress}%"></div></div>
          </div>` : ''}
      </div>
      ${subList}
    </div>
  `;
}

function formatDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
}

const HTML_ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
function escapeHtml(text) {
  return String(text == null ? '' : text).replace(/[&<>"']/g, ch => HTML_ESC[ch]);
}

function avatarColor(seed) {
  const colors = ['#5b8def','#8b5cf6','#34a853','#f9ab00','#ea4335','#00bfa5','#ff6d00','#7c4dff'];
  let h = 0;
  const s = String(seed || '');
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return colors[h % colors.length];
}

function avatarHtml(user, sizeClass) {
  const name = (user && user.name) || '?';
  const letter = name[0].toUpperCase();
  const bg = avatarColor(user && (user.id || user.email || name));
  return `<span class="av ${sizeClass || ''}" style="background:${bg}" title="${escapeHtml(name)}">${letter}</span>`;
}


let draggedTaskId = null;
let draggedColumnId = null;

function setupDragAndDrop() {
  document.querySelectorAll('.card').forEach(card => {
    card.addEventListener('dragstart', e => {
      if (e.target.closest('.card-subtasks, .subtasks-toggle, .card-sub-check, .card-settings, .card-sub-settings, .card-check')) {
        e.preventDefault();
        return;
      }
      draggedTaskId = card.dataset.taskId;
      card.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
    });
    card.addEventListener('dragend', () => {
      card.classList.remove('dragging');
      draggedTaskId = null;
      document.querySelectorAll('.column-cards').forEach(z => z.classList.remove('drag-over'));
    });
    card.addEventListener('click', (e) => {
      if (e.target.closest('.subtasks-toggle')) {
        e.stopPropagation();
        const id = e.target.closest('.subtasks-toggle').dataset.toggleSubs;
        if (expandedSubtasks.has(id)) expandedSubtasks.delete(id);
        else expandedSubtasks.add(id);
        renderBoard();
        return;
      }
      if (e.target.closest('.card-settings')) {
        e.stopPropagation();
        openTask(e.target.closest('.card-settings').dataset.openTask);
        return;
      }
      if (e.target.closest('.card-sub-settings')) {
        e.stopPropagation();
        const btn = e.target.closest('.card-sub-settings');
        openSubtaskEditor(btn.dataset.taskId, btn.dataset.subId);
        return;
      }
      if (e.target.closest('.card-sub-check')) {
        e.stopPropagation();
        const cb = e.target.closest('.card-sub-check');
        const taskId = cb.dataset.taskId;
        const subId = cb.dataset.subId;
        const found = findTask(taskId);
        if (!found) return;
        const foundSub = findSubtask(found.task.subtasks, subId);
        if (!foundSub) return;
        foundSub.sub.done = cb.checked;
        saveState();
        renderBoard();
        persistSubtask(foundSub.sub, taskId);
        return;
      }
      if (e.target.closest('.card-check')) {
        e.stopPropagation();
        const id = e.target.closest('.card-check').dataset.selectTask;
        if (selectedTaskIds.has(id)) selectedTaskIds.delete(id);
        else selectedTaskIds.add(id);
        updateMassBar();
        renderBoard();
        return;
      }
      if (e.target.closest('.card-subtasks')) {
        e.stopPropagation();
        return;
      }
      // Клик по карточке — только чат, без редактора
      openTaskChatPanel(card.dataset.taskId);
    });
  });
  document.querySelectorAll('.column-cards').forEach(zone => {
    zone.addEventListener('dragover', e => {
      if (draggedColumnId) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      zone.classList.add('drag-over');
    });
    zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
    zone.addEventListener('drop', e => {
      e.preventDefault();
      zone.classList.remove('drag-over');
      if (draggedColumnId) return;
      if (!draggedTaskId) return;
      moveTask(draggedTaskId, zone.dataset.colId);
    });
  });

  // Перемещение колонок
  document.querySelectorAll('.column-header[data-col-drag]').forEach(header => {
    header.addEventListener('dragstart', e => {
      if (e.target.closest('.col-btn, .column-title')) {
        // title dblclick / buttons — не начинаем drag колонки с кнопки
        if (e.target.closest('.col-btn')) {
          e.preventDefault();
          return;
        }
      }
      draggedColumnId = header.dataset.colDrag;
      draggedTaskId = null;
      header.closest('.column')?.classList.add('col-dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', draggedColumnId);
    });
    header.addEventListener('dragend', () => {
      document.querySelectorAll('.column').forEach(c => {
        c.classList.remove('col-dragging', 'col-drop-target');
      });
      draggedColumnId = null;
    });
  });

  document.querySelectorAll('.column').forEach(colEl => {
    colEl.addEventListener('dragover', e => {
      if (!draggedColumnId) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      document.querySelectorAll('.column').forEach(c => c.classList.remove('col-drop-target'));
      if (colEl.dataset.colId !== draggedColumnId) colEl.classList.add('col-drop-target');
    });
    colEl.addEventListener('dragleave', () => colEl.classList.remove('col-drop-target'));
    colEl.addEventListener('drop', e => {
      if (!draggedColumnId) return;
      e.preventDefault();
      e.stopPropagation();
      colEl.classList.remove('col-drop-target');
      const targetId = colEl.dataset.colId;
      if (!targetId || targetId === draggedColumnId) return;
      reorderColumn(draggedColumnId, targetId);
      draggedColumnId = null;
    });
  });
}

function moveColumn(colId, delta) {
  const board = getCurrentBoard();
  if (!board?.columns) return;
  const idx = board.columns.findIndex(c => c.id === colId);
  if (idx < 0) return;
  const next = idx + delta;
  if (next < 0 || next >= board.columns.length) return;
  const [col] = board.columns.splice(idx, 1);
  board.columns.splice(next, 0, col);
  saveState();
  renderBoard();
  persistColumnOrder(board);
}

function reorderColumn(fromId, toId) {
  const board = getCurrentBoard();
  if (!board?.columns) return;
  const from = board.columns.findIndex(c => c.id === fromId);
  const to = board.columns.findIndex(c => c.id === toId);
  if (from < 0 || to < 0 || from === to) return;
  const [col] = board.columns.splice(from, 1);
  board.columns.splice(to, 0, col);
  saveState();
  renderBoard();
  persistColumnOrder(board);
}

async function persistColumnOrder(board) {
  if (!board?.columns) return;
  if (isCloudMode && supabase) {
    try {
      const rows = board.columns.map((col, i) => ({ id: col.id, board_id: board.id, title: col.title, position: i }));
      const { error } = await supabase.from('columns').upsert(rows, { onConflict: 'id' });
      if (error) console.warn('[YouGile] persistColumnOrder', error);
    } catch (e) {
      console.warn('[YouGile] persistColumnOrder', e);
    }
  }
  saveState();
}


function moveTask(taskId, targetColId) {
  const found = findTask(taskId);
  if (!found) return;
  const { task, column } = found;
  if (column.id === targetColId) return;
  column.tasks = column.tasks.filter(t => t.id !== taskId);
  const targetCol = getCurrentBoard().columns.find(c => c.id === targetColId);
  if (targetCol) targetCol.tasks.push(task);
  saveState(); render(); persistTask(task, targetColId);
}


let currentSubtaskEdit = null; // { taskId, subId }

function getSubAssigneeIds(sub) {
  if (!sub) return [];
  if (Array.isArray(sub.assigneeIds) && sub.assigneeIds.length) return sub.assigneeIds.filter(Boolean);
  if (sub.assigneeId) return [sub.assigneeId];
  return [];
}

function openSubtaskEditor(taskId, subId) {
  const found = findTask(taskId);
  if (!found) return;
  const fs = findSubtask(found.task.subtasks, subId);
  if (!fs) return;
  currentSubtaskEdit = { taskId, subId };
  const sub = fs.sub;
  const modal = document.getElementById('subtaskModal');
  if (!modal) return;
  document.getElementById('subtaskTitle').value = sub.title || '';
  document.getElementById('subtaskDeadline').value = sub.deadline || '';
  document.getElementById('subtaskPriority').value = sub.priority || 'normal';
  document.getElementById('subtaskDone').checked = !!sub.done;
  const box = document.getElementById('subtaskAssigneeList');
  const selected = new Set(getSubAssigneeIds(sub));
  if (box) {
    box.innerHTML = (state.users || []).map(u => `
      <label class="assignee-option">
        <input type="checkbox" value="${u.id}" ${selected.has(u.id) ? 'checked' : ''} />
        ${avatarHtml(u)}
        <span class="nm">${escapeHtml(u.name)}</span>
      </label>
    `).join('') || '<div style="color:var(--text-muted);font-size:13px">Нет сотрудников</div>';
  }
  modal.classList.add('open');
}

function closeSubtaskEditor() {
  document.getElementById('subtaskModal')?.classList.remove('open');
  currentSubtaskEdit = null;
}

function saveSubtaskEditor() {
  if (!currentSubtaskEdit) return;
  const { taskId, subId } = currentSubtaskEdit;
  const found = findTask(taskId);
  if (!found) return;
  const fs = findSubtask(found.task.subtasks, subId);
  if (!fs) return;
  const sub = fs.sub;
  sub.title = document.getElementById('subtaskTitle').value.trim() || sub.title;
  sub.deadline = document.getElementById('subtaskDeadline').value || '';
  sub.priority = document.getElementById('subtaskPriority').value || 'normal';
  sub.done = document.getElementById('subtaskDone').checked;
  const box = document.getElementById('subtaskAssigneeList');
  const ids = box ? Array.from(box.querySelectorAll('input[type="checkbox"]:checked')).map(el => el.value) : [];
  sub.assigneeIds = ids;
  sub.assigneeId = ids[0] || null;
  logActivity(found.task, 'Подзадача обновлена: ' + sub.title);
  saveState();
  renderBoard();
  if (currentTaskId === taskId) renderSubtasks(found.task);
  persistSubtask(sub, taskId);
  persistTask(found.task, found.column.id);
  closeSubtaskEditor();
}


function openTask(taskId) {
  const found = findTask(taskId);
  if (!found) return;
  if (!canViewTask(found.task)) {
    alert('Нет доступа к этой задаче');
    return;
  }
  currentTaskId = taskId;
  // если чат открыт/свёрнут в режиме задачи — переключаем на эту задачу
  if (chatContext && chatContext.type === 'task' && chatPanelMode !== 'closed') {
    chatContext = { type: 'task', taskId };
    clearChatComposer();
    refreshChatPanel();
  }
  const { task } = found;
  document.getElementById('taskTitle').value = task.title;
  document.getElementById('taskDescription').value = task.description || '';
  renderAssigneeSelect(getTaskAssigneeIds(task));
  document.getElementById('taskDeadline').value = task.deadline || '';
  document.getElementById('taskPriority').value = task.priority || 'normal';
  renderSubtasks(task);
  renderStickers(task);
  renderColorPicker(task);
  renderAttachments(task);
  renderChat(task);
  renderTimeTracking(task);
  renderTaskActivity(task);
  renderMirrorControls(task);
  const rec = document.getElementById('taskRecurrence');
  if (rec) rec.value = task.recurrence || '';

  document.getElementById('taskModal').classList.add('open');
  document.getElementById('taskTitle').focus();
}

function closeModal() {
  if (currentTaskId) {
    const found = findTask(currentTaskId);
    if (found) {
      const prevIds = getTaskAssigneeIds(found.task);
      found.task.title = document.getElementById('taskTitle').value.trim() || 'Без названия';
      found.task.description = document.getElementById('taskDescription').value;
      setTaskAssignees(found.task, readSelectedAssigneeIds());
      found.task.deadline = document.getElementById('taskDeadline').value;
      found.task.priority = document.getElementById('taskPriority').value;
      const recEl = document.getElementById('taskRecurrence');
      const prevRec = found.task.recurrence || '';
      found.task.recurrence = recEl ? (recEl.value || '') : '';
      if (found.task.recurrence !== prevRec) {
        logActivity(found.task, found.task.recurrence ? ('Повтор: ' + found.task.recurrence) : 'Повтор отключён');
      }

      const newIds = getTaskAssigneeIds(found.task).filter(id => !prevIds.includes(id));
      for (const uid of newIds) {
        const user = getUser(uid);
        console.log('[Уведомление] Задача "' + found.task.title + '" назначена на ' + user.name + ' (' + user.email + ')');
        notifyTask({ type: 'assigned', userId: uid, taskTitle: found.task.title, taskId: found.task.id });
      }
      syncMirrors(found.task);
      logActivity(found.task, 'Задача обновлена');
      saveState(); render(); persistTask(found.task, found.column.id);
    }
  }
  document.getElementById('taskModal').classList.remove('open');
  currentTaskId = null;
}

function deleteCurrentTask() {
  if (!currentTaskId) return;
  if (!confirm('Удалить задачу?')) return;
  const found = findTask(currentTaskId);
  if (found) {
    found.column.tasks = found.column.tasks.filter(t => t.id !== currentTaskId);
    saveState();
    document.getElementById('taskModal').classList.remove('open');
    currentTaskId = null;
    render();
    supabaseDelete('tasks', currentTaskId).catch(e => console.warn('[YouGile] delete task', e));
  }
}


function renderStickers(task) {
  const box = document.getElementById('taskStickers');
  if (!box) return;
  if (!task.stickers) task.stickers = [];
  box.innerHTML = task.stickers.map((t, i) =>
    `<span class="sticker-chip">${escapeHtml(t)} <button type="button" data-i="${i}">×</button></span>`
  ).join('') || '<span style="color:var(--text-muted);font-size:12px">Нет тегов</span>';
  box.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => {
      task.stickers.splice(+btn.dataset.i, 1);
      saveState();
      renderStickers(task);
      renderBoard();
    });
  });
}

function renderColorPicker(task) {
  const box = document.getElementById('taskColors');
  if (!box) return;
  box.innerHTML = CARD_COLORS.map(c => {
    const bg = c ? COLOR_HEX[c] : '#e5e7eb';
    return `<button type="button" class="color-dot ${task.color === c ? 'active' : ''}" data-color="${c}" style="background:${bg}" title="${c || 'нет'}"></button>`;
  }).join('');
  box.querySelectorAll('.color-dot').forEach(btn => {
    btn.addEventListener('click', () => {
      task.color = btn.dataset.color || '';
      saveState();
      renderColorPicker(task);
      renderBoard();
      persistTask(task, findTask(task.id)?.column?.id);
    });
  });
}

function renderSubtasks(task) {
  if (!task.subtasks) task.subtasks = [];
  const list = document.getElementById('subtasksList');
  if (!list) return;
  const { total, done } = countSubtasks(task.subtasks);
  const prog = document.getElementById('subtasksProgress');
  if (prog) prog.textContent = total ? '(' + done + '/' + total + ')' : '';

  function rows(subs, depth) {
    return (subs || []).map(s => {
      const subA = getSubAssigneeIds(s).map(id => getUser(id)).filter(u => u && u.name);
      return `
      <div class="subtask-item ${s.done ? 'done' : ''}" style="padding-left:${depth * 18}px">
        <input type="checkbox" data-id="${s.id}" ${s.done ? 'checked' : ''} />
        <span style="flex:1">${escapeHtml(s.title)}</span>
        ${s.deadline ? `<span class="sticker deadline">${ICONS.calendar}${formatDate(s.deadline)}</span>` : ''}
        ${subA.length ? `<span class="avatar-stack mini">${subA.slice(0,3).map(a => avatarHtml(a)).join('')}</span>` : ''}
        <button type="button" class="subtask-settings-btn" data-sub-id="${s.id}" title="Настройки" aria-label="Настройки">${ICONS.gear}</button>
        <button type="button" class="subtask-add-child" data-parent="${s.id}" title="Вложенная">+</button>
      </div>
      ${s.children && s.children.length ? rows(s.children, depth + 1) : ''}
    `;
    }).join('');
  }
  list.innerHTML = rows(task.subtasks, 0) || '<div style="color:var(--text-muted);font-size:12px">Нет пунктов чек-листа</div>';

  list.querySelectorAll('input[type="checkbox"]').forEach(cb => {
    cb.addEventListener('change', () => {
      const found = findSubtask(task.subtasks, cb.dataset.id);
      if (found) {
        found.sub.done = cb.checked;
        saveState();
        renderSubtasks(task);
        renderBoard();
        persistSubtask(found.sub, task.id);
      }
    });
  });
  list.querySelectorAll('.subtask-add-child').forEach(btn => {
    btn.addEventListener('click', () => {
      const title = prompt('Вложенная подзадача:');
      if (!title || !title.trim()) return;
      const found = findSubtask(task.subtasks, btn.dataset.parent);
      if (!found) return;
      if (!found.sub.children) found.sub.children = [];
      const sub = { id: uid(), title: title.trim(), done: false, children: [], assigneeIds: [] };
      found.sub.children.push(sub);
      saveState();
      renderSubtasks(task);
      renderBoard();
      persistSubtask(sub, task.id);
    });
  });
  list.querySelectorAll('.subtask-settings-btn').forEach(btn => {
    btn.addEventListener('click', () => openSubtaskEditor(task.id, btn.dataset.subId));
  });
}


function renderAttachments(task) {
  if (!task.attachments) task.attachments = [];
  const list = document.getElementById('attachmentsList');
  if (!task.attachments.length) { list.innerHTML = ''; return; }
  list.innerHTML = task.attachments.map(f => `
    <div class="attachment-item" data-id="${f.id}">
      <span class="att-icon">${fileIcon(f.name)}</span>
      <div class="att-info">
        <div class="att-name">${escapeHtml(f.name)}</div>
        <div class="att-size">${formatSize(f.size)}</div>
      </div>
      <button class="att-remove" data-id="${f.id}" title="Удалить">×</button>
    </div>
  `).join('');
  list.querySelectorAll('.att-remove').forEach(btn => {
    btn.addEventListener('click', () => {
      task.attachments = task.attachments.filter(a => a.id !== btn.dataset.id);
      saveState(); renderAttachments(task); render();
      supabaseDelete('attachments', btn.dataset.id).catch(e => console.warn('[YouGile] delete attachment', e));
    });
  });
  list.querySelectorAll('.attachment-item').forEach(item => {
    item.querySelector('.att-info').style.cursor = 'pointer';
    item.querySelector('.att-info').addEventListener('click', async () => {
      const att = task.attachments.find(a => a.id === item.dataset.id);
      if (!att) return;
      if (att.data) {
        const a = document.createElement('a');
        a.href = att.data;
        a.download = att.name;
        a.click();
      } else if (att.storage_path) {
        const { data, error } = await supabase.storage.from('task-files').createSignedUrl(att.storage_path, 60);
        if (error) { console.error('[YouGile] signed url', error); return; }
        window.open(data.signedUrl, '_blank');
      }
    });
  });
}

function findMessage(task, msgId) {
  return (task.messages || []).find(m => m.id === msgId);
}

function renderChat(task) {
  if (!task.messages) task.messages = [];
  const chat = document.getElementById('taskChat');
  if (!chat) return;
  if (!task.messages.length) {
    chat.innerHTML = '<div style="color:var(--text-muted);font-size:13px;padding:8px 0">Пока нет сообщений. Напишите первое.</div>';
    return;
  }
  chat.innerHTML = task.messages.map(m => {
    const author = getUser(m.authorId);
    const mine = m.authorId === state.currentUserId;
    let replyHtml = '';
    if (m.replyToId) {
      const parent = findMessage(task, m.replyToId);
      const preview = parent ? (parent.text || parent.file?.name || 'сообщение') : (m.replyPreview || 'сообщение');
      replyHtml = `<div class="reply-quote">${escapeHtml(preview)}</div>`;
    }
    let fileHtml = '';
    if (m.file && m.file.name) {
      fileHtml = `<div class="msg-file" data-msg-file="${m.id}">${ICONS.clip}${escapeHtml(m.file.name)}${m.file.size ? ' (' + formatSize(m.file.size) + ')' : ''}</div>`;
    }
    const actions = `
      <div class="msg-actions">
        <button type="button" data-act="reply" data-id="${m.id}">Ответить</button>
        ${mine ? `<button type="button" data-act="edit" data-id="${m.id}">Изменить</button>` : ''}
      </div>`;
    return `
      <div class="chat-msg ${mine ? 'mine' : ''}" data-msg-id="${m.id}">
        <div class="author" style="display:flex;align-items:center;gap:6px;${!mine ? '' : 'justify-content:flex-end'}">
          ${!mine ? avatarHtml(author) : ''}
          <span>${escapeHtml(author.name)} · ${m.time}${m.edited ? '<span class="edited-mark">(изм.)</span>' : ''}</span>
          ${mine ? avatarHtml(author) : ''}
        </div>
        <div class="bubble">
          ${replyHtml}
          ${m.text ? escapeHtml(m.text) : ''}
          ${fileHtml}
        </div>
        ${actions}
      </div>
    `;
  }).join('');

  chat.querySelectorAll('[data-act="reply"]').forEach(btn => {
    btn.addEventListener('click', () => {
      const msg = findMessage(task, btn.dataset.id);
      if (!msg) return;
      chatReplyToId = msg.id;
      chatEditId = null;
      const bar = document.getElementById('chatReplyBar');
      const label = document.getElementById('chatReplyLabel');
      if (bar) bar.style.display = 'block';
      if (label) label.textContent = 'Ответ: ' + (msg.text || msg.file?.name || 'сообщение').slice(0, 80);
      document.getElementById('chatMessage')?.focus();
    });
  });
  chat.querySelectorAll('[data-act="edit"]').forEach(btn => {
    btn.addEventListener('click', () => {
      const msg = findMessage(task, btn.dataset.id);
      if (!msg) return;
      chatEditId = msg.id;
      chatReplyToId = null;
      const input = document.getElementById('chatMessage');
      if (input) input.value = msg.text || '';
      const bar = document.getElementById('chatReplyBar');
      const label = document.getElementById('chatReplyLabel');
      if (bar) bar.style.display = 'block';
      if (label) label.textContent = 'Редактирование сообщения';
      input?.focus();
    });
  });
  chat.querySelectorAll('[data-msg-file]').forEach(el => {
    el.addEventListener('click', () => {
      const msg = findMessage(task, el.getAttribute('data-msg-file'));
      if (msg?.file?.data) {
        const a = document.createElement('a');
        a.href = msg.file.data;
        a.download = msg.file.name || 'file';
        a.click();
      }
    });
  });
  chat.scrollTop = chat.scrollHeight;
}

function clearChatComposer() {
  chatReplyToId = null;
  chatEditId = null;
  chatPendingFile = null;
  const bar = document.getElementById('chatReplyBar');
  if (bar) bar.style.display = 'none';
  const prev = document.getElementById('chatFilePreview');
  if (prev) { prev.style.display = 'none'; prev.textContent = ''; }
  const fin = document.getElementById('chatFileInput');
  if (fin) fin.value = '';
}

function setChatPanelMode(mode) {
  chatPanelMode = mode;
  const overlay = document.getElementById('chatPanelOverlay');
  const mini = document.getElementById('chatMinimized');
  document.body.classList.toggle('chat-open', mode === 'open');
  if (overlay) {
    if (mode === 'open') overlay.classList.add('open');
    else overlay.classList.remove('open');
  }
  if (mini) {
    mini.style.display = mode === 'minimized' ? 'flex' : 'none';
    const label = document.getElementById('chatMinLabel');
    if (label) {
      if (chatContext?.type === 'general') label.textContent = 'Общий чат';
      else if (chatContext?.taskId) {
        const f = findTask(chatContext.taskId);
        label.textContent = f ? (f.task.title || 'Чат').slice(0, 24) : 'Чат';
      } else label.textContent = 'Чат';
    }
  }
}

function refreshChatPanel() {
  ensureChatState();
  const titleEl = document.getElementById('chatPanelTitle');
  const subEl = document.getElementById('chatPanelTaskTitle');
  if (!chatContext) return;
  if (chatContext.type === 'general') {
    if (titleEl) titleEl.textContent = 'Общий чат';
    if (subEl) subEl.textContent = state.company?.name || 'Компания';
    renderGeneralChat();
  } else if (chatContext.type === 'task' && chatContext.taskId) {
    const found = findTask(chatContext.taskId);
    if (titleEl) titleEl.textContent = 'Чат задачи';
    if (subEl) subEl.textContent = found ? (found.task.title || 'Задача') : 'Задача недоступна';
    if (found) renderChat(found.task);
    else {
      const chat = document.getElementById('taskChat');
      if (chat) chat.innerHTML = '<div style="color:var(--text-muted);padding:8px 0">Задача не найдена</div>';
    }
  }
  // highlight sidebar
  document.getElementById('btnGeneralChat')?.classList.toggle('active', chatContext.type === 'general');
}

function openTaskChatPanel(taskId) {
  const id = taskId || currentTaskId || chatContext?.taskId;
  if (!id) return;
  const found = findTask(id);
  if (!found) return;
  chatContext = { type: 'task', taskId: id };
  clearChatComposer();
  refreshChatPanel();
  setChatPanelMode('open');
  const input = document.getElementById('chatMessage');
  if (input) setTimeout(() => input.focus(), 50);
}

function openGeneralChat() {
  ensureChatState();
  chatContext = { type: 'general' };
  clearChatComposer();
  refreshChatPanel();
  setChatPanelMode('open');
  const input = document.getElementById('chatMessage');
  if (input) setTimeout(() => input.focus(), 50);
}

function closeTaskChatPanel() {
  chatContext = null;
  clearChatComposer();
  setChatPanelMode('closed');
}

function onBoardClickWhileChat(e) {
  if (chatPanelMode !== 'open') return;
  const panel = document.getElementById('chatPanel');
  if (panel && panel.contains(e.target)) return;
  // клик по кнопке открытия чата / карточке — не сворачиваем здесь (откроется заново)
  if (e.target.closest('.card, #btnOpenTaskChat, #btnGeneralChat, #chatMinimized')) return;
  minimizeChatPanel();
}
document.addEventListener('mousedown', onBoardClickWhileChat, true);

function minimizeChatPanel() {
  if (!chatContext) return;
  setChatPanelMode('minimized');
}

function expandChatPanel() {
  if (!chatContext) return;
  refreshChatPanel();
  setChatPanelMode('open');
}

function renderGeneralChat() {
  ensureChatState();
  const chat = document.getElementById('taskChat');
  if (!chat) return;
  const messages = state.generalChat || [];
  if (!messages.length) {
    chat.innerHTML = '<div style="color:var(--text-muted);font-size:13px;padding:8px 0">Общий чат компании. Напишите первое сообщение.</div>';
    return;
  }
  chat.innerHTML = messages.map(m => {
    const author = getUser(m.authorId) || { name: m.authorName || 'Участник' };
    const mine = m.authorId === state.currentUserId;
    return `
      <div class="chat-msg ${mine ? 'mine' : ''}">
        <div class="author" style="display:flex;align-items:center;gap:6px;${!mine ? '' : 'justify-content:flex-end'}">
          ${!mine ? avatarHtml(author) : ''}
          <span>${escapeHtml(author.name)} · ${m.time}</span>
          ${mine ? avatarHtml(author) : ''}
        </div>
        <div class="bubble">${escapeHtml(m.text)}</div>
      </div>`;
  }).join('');
  chat.scrollTop = chat.scrollHeight;
}


document.getElementById('fileInput').addEventListener('change', async (e) => {
  if (!currentTaskId) return;
  const found = findTask(currentTaskId);
  if (!found) return;
  if (!found.task.attachments) found.task.attachments = [];
  const files = Array.from(e.target.files);
  for (const file of files) {
    if (file.size > 5 * 1024 * 1024) {
      alert('Файл "' + file.name + '" больше 5 МБ. Пока поддерживаются файлы до 5 МБ.');
      continue;
    }
    if (isCloudMode && supabase) {
      const path = 'task_' + found.task.id + '/' + uid() + '_' + file.name;
      const { error } = await supabase.storage.from('task-files').upload(path, file);
      if (error) { console.error('[YouGile] upload', error); alert('Не удалось загрузить файл: ' + error.message); continue; }
      const att = { id: uid(), name: file.name, size: file.size, type: file.type, storage_path: path };
      found.task.attachments.push(att);
      persistAttachment(att, found.task.id);
    } else {
      const data = await readFileAsDataURL(file);
      found.task.attachments.push({ id: uid(), name: file.name, size: file.size, type: file.type, data });
    }
  }
  e.target.value = '';
  saveState();
  renderAttachments(found.task);
  render();
});

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// ===================== CRUD UI =====================
document.getElementById('btnAddProject').addEventListener('click', async () => {
  const name = prompt('Название проекта:');
  if (!name || !name.trim()) return;
  if ((state.projects || []).some(p => (p.name || '').toLowerCase() === name.trim().toLowerCase())) {
    if (!confirm('Проект с таким названием уже есть. Создать ещё один?')) return;
  }
  const id = uid();
  const project = { id, name: name.trim(), boards: [{ id: uid(), name: 'Основная доска', columns: [
    { id: uid(), title: 'Нужно сделать', tasks: [] },
    { id: uid(), title: 'В работе', tasks: [] },
    { id: uid(), title: 'Готово', tasks: [] }
  ] }] };
  state.projects.push(project);
  state.currentProjectId = id;
  state.currentBoardId = project.boards[0].id;
  saveState(); render();
  await persistProject(project);
});

document.getElementById('btnAddColumn').addEventListener('click', async () => {
  const title = prompt('Название колонки:');
  if (!title || !title.trim()) return;
  const col = { id: uid(), title: title.trim(), tasks: [] };
  const board = getCurrentBoard();
  board.columns.push(col);
  saveState(); render();
  await persistColumn(col, board.id);
});

document.getElementById('btnAddTask').addEventListener('click', async () => {
  const board = getCurrentBoard();
  if (!board.columns.length) { alert('Сначала создайте колонку'); return; }
  const title = prompt('Название задачи:');
  if (!title || !title.trim()) return;
  const task = { id: uid(), title: title.trim(), description: '', assigneeId: null, assigneeIds: [], deadline: '', priority: 'normal', subtasks: [], attachments: [], messages: [], stickers: [], color: '', timeEntries: [], activity: [], recurrence: '', mirrorIds: [] };
  logActivity(task, 'Задача создана');
  board.columns[0].tasks.unshift(task);
  saveState(); render(); openTask(task.id);
  await persistTask(task, board.columns[0].id);
});

document.getElementById('btnAddUser').addEventListener('click', () => {
  document.getElementById('inviteName').value = '';
  document.getElementById('inviteEmail').value = '';
  const ip = document.getElementById('invitePosition'); if (ip) ip.value = '';
  const idp = document.getElementById('inviteDepartment'); if (idp) idp.value = '';
  document.getElementById('inviteModal').classList.add('open');
  document.getElementById('inviteName').focus();
});

document.getElementById('closeInviteModal').addEventListener('click', () => {
  document.getElementById('inviteModal').classList.remove('open');
});

document.getElementById('inviteModal').addEventListener('click', e => {
  if (e.target === document.getElementById('inviteModal')) document.getElementById('inviteModal').classList.remove('open');
});

document.getElementById('btnConfirmInvite').addEventListener('click', async () => {
  const name = document.getElementById('inviteName').value.trim();
  const email = document.getElementById('inviteEmail').value.trim();
  const position = (document.getElementById('invitePosition')?.value || '').trim();
  const department = (document.getElementById('inviteDepartment')?.value || '').trim();

  if (!name || !email) { alert('Укажите имя и email'); return; }
  if (state.users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
    alert('Сотрудник с таким email уже есть');
    return;
  }
  if (!state.company.id) {
    alert('Ошибка: компания ещё не создана в базе. Обновите страницу.');
    return;
  }

  console.log('[Приглашение] Отправка приглашения на ' + email);

  let userId = uid();

  if (isCloudMode && supabase) {
    try {
      const { data, error } = await supabase.functions.invoke('invite-user', {
        body: { email, name, company_id: state.company.id }
      });
      if (error) {
        console.error('[YouGile] invite error:', error);
        alert('Не удалось отправить приглашение: ' + error.message);
        return;
      }
      // Важно: id из auth.users, иначе assignee_id не пройдёт FK в profiles
      const invited = data && (data.user || data);
      if (invited && invited.id) userId = invited.id;
      else if (data && data.user && data.user.id) userId = data.user.id;

      // Привязка профиля к компании (триггер мог создать профиль без company_id)
      try {
        await supabase.from('profiles').upsert({
          id: userId,
          email,
          full_name: name,
          company_id: state.company.id,
          role: 'member',
          position: position || null,
          department: department || null
        }, { onConflict: 'id' });
      } catch (pe) {
        console.warn('[YouGile] profile upsert after invite', pe);
      }

      console.log('Приглашение успешно отправлено, userId=', userId);
      alert('Приглашение отправлено на ' + email);
    } catch (e) {
      console.error('[YouGile] invite exception:', e);
      alert('Сетевая ошибка при отправке приглашения. Проверьте консоль.');
      return;
    }
  } else {
    console.log('[YouGile] Локальный режим: приглашение только в браузере');
  }

  state.users.push({ id: userId, name, email, role: 'member', position, department });
  saveState();
  render();
  document.getElementById('inviteModal').classList.remove('open');
});

document.getElementById('closeModal').addEventListener('click', closeModal);
document.getElementById('btnDeleteTask').addEventListener('click', deleteCurrentTask);
document.getElementById('taskModal').addEventListener('click', e => {
  if (e.target === document.getElementById('taskModal')) closeModal();
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (document.getElementById('appearanceModal')?.classList.contains('open')) closeAppearanceModal();
    else if (document.getElementById('subtaskModal')?.classList.contains('open')) closeSubtaskEditor();
    else if (document.getElementById('taskModal').classList.contains('open')) closeModal();
    else if (document.getElementById('inviteModal').classList.contains('open')) document.getElementById('inviteModal').classList.remove('open');
    else if (document.getElementById('companyModal')?.classList.contains('open')) closeCompanyModal();
    else if (chatPanelMode === 'open') minimizeChatPanel();
  }
});

document.getElementById('btnAddSticker')?.addEventListener('click', () => {
  if (!currentTaskId) return;
  const input = document.getElementById('newSticker');
  const text = (input?.value || '').trim();
  if (!text) return;
  const found = findTask(currentTaskId);
  if (!found) return;
  if (!found.task.stickers) found.task.stickers = [];
  if (!found.task.stickers.includes(text)) found.task.stickers.push(text);
  if (input) input.value = '';
  saveState();
  renderStickers(found.task);
  renderBoard();
});

document.getElementById('btnAddSubtask').addEventListener('click', async () => {
  if (!currentTaskId) return;
  const input = document.getElementById('newSubtask');
  const title = input.value.trim();
  if (!title) return;
  const found = findTask(currentTaskId);
  if (found) {
    if (!found.task.subtasks) found.task.subtasks = [];
    const sub = { id: uid(), title, done: false, children: [], assigneeIds: [] };
    found.task.subtasks.push(sub);
    input.value = '';
    saveState(); renderSubtasks(found.task); render();
    await persistSubtask(sub, found.task.id);
  }
});

document.getElementById('newSubtask').addEventListener('keydown', e => {
  if (e.key === 'Enter') document.getElementById('btnAddSubtask').click();
});

document.getElementById('btnSendMessage').addEventListener('click', async () => {
  const input = document.getElementById('chatMessage');
  const text = (input?.value || '').trim();
  if (!text && !chatPendingFile) return;

  // Общий чат
  if (chatContext?.type === 'general') {
    ensureChatState();
    const time = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    state.generalChat.push({
      id: uid(),
      authorId: state.currentUserId,
      authorName: getCurrentUser()?.name || '',
      text,
      time
    });
    if (state.generalChat.length > 200) state.generalChat = state.generalChat.slice(-200);
    input.value = '';
    clearChatComposer();
    saveState();
    renderGeneralChat();
    return;
  }

  const taskId = chatContext?.taskId || currentTaskId;
  if (!taskId) return;
  const found = findTask(taskId);
  if (!found) return;
  if (!found.task.messages) found.task.messages = [];

  if (chatEditId) {
    const msg = findMessage(found.task, chatEditId);
    if (msg && msg.authorId === state.currentUserId) {
      msg.text = text;
      msg.edited = true;
      if (chatPendingFile) msg.file = chatPendingFile;
      input.value = '';
      clearChatComposer();
      saveState();
      renderChat(found.task);
      await persistMessage(msg, found.task.id);
    }
    return;
  }

  const time = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  const parent = chatReplyToId ? findMessage(found.task, chatReplyToId) : null;
  const msg = {
    id: uid(),
    authorId: state.currentUserId,
    text,
    time,
    replyToId: chatReplyToId || null,
    replyPreview: parent ? (parent.text || parent.file?.name || '') : null,
    file: chatPendingFile || null
  };
  found.task.messages.push(msg);
  input.value = '';
  clearChatComposer();
  saveState();
  renderChat(found.task);
  await persistMessage(msg, found.task.id);
  for (const id of getTaskAssigneeIds(found.task)) {
    if (id === state.currentUserId) continue;
    const user = getUser(id);
    console.log('[Уведомление] Новый ответ в задаче "' + found.task.title + '" → ' + user.email);
    notifyTask({ type: 'comment', userId: id, taskTitle: found.task.title, message: text || ('Файл: ' + (msg.file?.name || '')), taskId: found.task.id });
  }
});

document.getElementById('chatMessage').addEventListener('keydown', e => {
  if (e.key === 'Enter') document.getElementById('btnSendMessage').click();
});

document.getElementById('searchInput').addEventListener('input', e => {
  searchQuery = e.target.value;
  renderBoard();
});

function openCompanyModal() {
  const modal = document.getElementById('companyModal');
  const input = document.getElementById('companyNameInput');
  if (input) input.value = state.company.name || '';
  renderCompanyUsers();
  if (modal) modal.classList.add('open');
}

function closeCompanyModal() {
  document.getElementById('companyModal')?.classList.remove('open');
}

function renderCompanyUsers() {
  const list = document.getElementById('companyUsersList');
  if (!list) return;
  const canEdit = isAdminOrOwner();
  list.innerHTML = (state.users || []).map(u => {
    const canDelete = canEdit && u.role !== 'owner' && u.id !== state.currentUserId;
    const canEditRole = canEdit && u.role !== 'owner' && u.id !== state.currentUserId;
    return `
    <tr data-id="${u.id}">
      <td>
        <div style="display:flex;align-items:center;gap:8px">
          <span class="av" style="width:28px;height:28px;font-size:11px;background:var(--primary)">${escapeHtml((u.name||'?')[0].toUpperCase())}</span>
          <input type="text" class="form-input cu-name" value="${escapeHtml(u.name || '')}" ${canEdit ? '' : 'disabled'} style="min-width:110px" />
        </div>
      </td>
      <td><span style="color:var(--text-muted)">${escapeHtml(u.email || '')}</span></td>
      <td><input type="text" class="form-input cu-position" value="${escapeHtml(u.position || '')}" ${canEdit ? '' : 'disabled'} placeholder="—" /></td>
      <td><input type="text" class="form-input cu-department" value="${escapeHtml(u.department || '')}" ${canEdit ? '' : 'disabled'} placeholder="—" /></td>
      <td>
        ${canEditRole ? `
          <select class="form-input cu-role">
            ${roleOptionsHtml(u.role)}
          </select>
        ` : `<span>${roleLabel(u.role)}</span>`}
      </td>
      <td>
        <div class="cu-actions">
          ${canEdit ? `<button type="button" class="btn-icon-sm cu-save" title="Сохранить" aria-label="Сохранить">${ICONS.save}</button>` : ''}
          ${canDelete ? `<button type="button" class="btn-icon-sm cu-del" title="Удалить" aria-label="Удалить">${ICONS.trash}</button>` : ''}
        </div>
      </td>
    </tr>`;
  }).join('') || '<tr><td colspan="6" style="color:var(--text-muted);padding:16px">Нет сотрудников</td></tr>';

  list.querySelectorAll('.cu-save').forEach(btn => {
    btn.addEventListener('click', async () => {
      const row = btn.closest('tr');
      const id = row?.dataset.id;
      if (!id) return;
      const name = row.querySelector('.cu-name')?.value.trim() || '';
      const position = row.querySelector('.cu-position')?.value.trim() || '';
      const department = row.querySelector('.cu-department')?.value.trim() || '';
      const roleSel = row.querySelector('.cu-role');
      const role = roleSel ? roleSel.value : null;
      const u = state.users.find(x => x.id === id);
      if (!u) return;
      if (name) u.name = name;
      u.position = position;
      u.department = department;
      if (role) u.role = role;
      saveState();
      render();
      if (isCloudMode && supabase) {
        const patch = {
          full_name: u.name,
          position: position || null,
          department: department || null
        };
        if (role) patch.role = role;
        const { error } = await supabase.from('profiles').update(patch).eq('id', id);
        if (error) {
          console.warn('[YouGile] update profile org', error);
          alert('Не удалось сохранить: ' + error.message);
        } else {
          btn.innerHTML = ICONS.check;
          setTimeout(() => { btn.innerHTML = ICONS.save; }, 800);
        }
      }
      renderCompanyUsers();
    });
  });
  list.querySelectorAll('.cu-del').forEach(btn => {
    btn.addEventListener('click', async () => {
      const row = btn.closest('tr');
      const id = row?.dataset.id;
      if (!id) return;
      await deleteUser(id);
      renderCompanyUsers();
    });
  });
}

document.getElementById('companySelect')?.addEventListener('click', openCompanyModal);
document.getElementById('btnCompanySettings')?.addEventListener('click', openCompanyModal);
document.getElementById('closeCompanyModal')?.addEventListener('click', closeCompanyModal);
document.getElementById('companyModal')?.addEventListener('click', (e) => {
  if (e.target === document.getElementById('companyModal')) closeCompanyModal();
});
document.getElementById('btnCompanyAddUser')?.addEventListener('click', () => {
  closeCompanyModal();
  document.getElementById('btnAddUser')?.click();
});

// Активация кнопки "Сохранить" при вводе названия компании
const companyNameInput = document.getElementById('companyNameInput');
const saveCompanyBtn = document.getElementById('btnSaveCompanyName');
if (companyNameInput && saveCompanyBtn) {
  companyNameInput.addEventListener('input', () => {
    saveCompanyBtn.disabled = false; 
  });
}
document.getElementById('btnSaveCompanyName')?.addEventListener('click', async () => {
  const name = document.getElementById('companyNameInput')?.value.trim();
  if (!name) return;
  state.company.name = name;
  saveState();
  render();
  if (isCloudMode && supabase && state.company.id) {
    const { error } = await supabase.from('companies').update({ name }).eq('id', state.company.id);
    if (error) console.warn('[YouGile] company rename', error);
  }
});


document.getElementById('btnLogout')?.addEventListener('click', async () => {
  if (!confirm('Выйти из аккаунта и сменить пользователя?')) return;
  
  if (typeof isCloudMode !== 'undefined' && isCloudMode && supabase) {
    await supabase.auth.signOut();
    // Приложение автоматически перезагрузится и покажет экран входа
  } else {
    // Локальный режим
    state.currentUserId = null;
    saveState();
    location.reload();
  }
});


// ===================== NOTIFICATIONS =====================

// ===================== IN-APP NOTIFICATIONS =====================
function loadAllNotifStore() {
  try { return JSON.parse(localStorage.getItem(NOTIF_KEY) || '{}'); } catch { return {}; }
}
function saveAllNotifStore(store) {
  try { localStorage.setItem(NOTIF_KEY, JSON.stringify(store)); } catch (e) { console.warn(e); }
}
function getUserNotifications(userId) {
  if (!userId) return [];
  const store = loadAllNotifStore();
  return Array.isArray(store[userId]) ? store[userId] : [];
}
function setUserNotifications(userId, list) {
  if (!userId) return;
  const store = loadAllNotifStore();
  store[userId] = (list || []).slice(0, 100);
  saveAllNotifStore(store);
}

function pushInAppNotification(userId, { type, title, text, taskId }) {
  if (!userId || userId === state.currentUserId) return;
  const id = uid();
  const item = {
    id,
    type: type || 'info',
    title: title || 'Уведомление',
    text: text || '',
    taskId: taskId || null,
    read: false,
    time: new Date().toLocaleString('ru-RU', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }),
    ts: Date.now()
  };
  const list = getUserNotifications(userId);
  list.unshift(item);
  setUserNotifications(userId, list);
  if (userId === state.currentUserId) renderNotificationBell();
  // облако — чтобы другой сотрудник увидел на своём устройстве
  if (isCloudMode && supabase) {
    supabase.from('notifications').upsert({
      id,
      user_id: userId,
      type: item.type,
      title: item.title,
      body: item.text,
      task_id: item.taskId,
      read: false
    }, { onConflict: 'id' }).then(({ error }) => {
      if (error) console.warn('[YouGile] notif upsert', error.message || error);
    });
  }
}

function pushNotifToSelf({ type, title, text, taskId }) {
  const uid_ = state.currentUserId;
  if (!uid_) return;
  const list = getUserNotifications(uid_);
  list.unshift({
    id: uid(),
    type: type || 'info',
    title: title || 'Уведомление',
    text: text || '',
    taskId: taskId || null,
    read: false,
    time: new Date().toLocaleString('ru-RU', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }),
    ts: Date.now()
  });
  setUserNotifications(uid_, list);
  renderNotificationBell();
}


async function loadNotificationsFromCloud() {
  if (!isCloudMode || !supabase || !state.currentUserId) return;
  try {
    const { data, error } = await supabase
      .from('notifications')
      .select('id, type, title, body, task_id, read, created_at')
      .eq('user_id', state.currentUserId)
      .order('created_at', { ascending: false })
      .limit(50);
    if (error) {
      console.warn('[YouGile] load notifications', error.message || error);
      return;
    }
    if (!data) return;
    const mapped = data.map(n => ({
      id: n.id,
      type: n.type || 'info',
      title: n.title || 'Уведомление',
      text: n.body || '',
      taskId: n.task_id || null,
      read: !!n.read,
      time: n.created_at
        ? new Date(n.created_at).toLocaleString('ru-RU', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
        : '',
      ts: n.created_at ? new Date(n.created_at).getTime() : Date.now()
    }));
    setUserNotifications(state.currentUserId, mapped);
    renderNotificationBell();
  } catch (e) {
    console.warn('[YouGile] loadNotificationsFromCloud', e);
  }
}

function renderNotificationBell() {
  const badge = document.getElementById('notifBadge');
  const listEl = document.getElementById('notifList');
  const list = getUserNotifications(state.currentUserId);
  const unread = list.filter(n => !n.read).length;
  if (badge) {
    if (unread > 0) {
      badge.style.display = 'block';
      badge.textContent = unread > 99 ? '99+' : String(unread);
    } else {
      badge.style.display = 'none';
    }
  }
  if (!listEl) return;
  if (!list.length) {
    listEl.innerHTML = '<div class="notif-empty">Нет уведомлений</div>';
    return;
  }
  listEl.innerHTML = list.map(n => `
    <div class="notif-item ${n.read ? '' : 'unread'}" data-id="${n.id}" data-task="${n.taskId || ''}">
      <div class="notif-title">${escapeHtml(n.title)}</div>
      <div class="notif-text">${escapeHtml(n.text)}</div>
      <div class="notif-time">${escapeHtml(n.time || '')}</div>
    </div>
  `).join('');
  listEl.querySelectorAll('.notif-item').forEach(el => {
    el.addEventListener('click', () => {
      const id = el.dataset.id;
      const taskId = el.dataset.task;
      const list2 = getUserNotifications(state.currentUserId);
      const item = list2.find(x => x.id === id);
      if (item) item.read = true;
      setUserNotifications(state.currentUserId, list2);
      renderNotificationBell();
      document.getElementById('notifDropdown').style.display = 'none';
      if (isCloudMode && supabase && id) {
        supabase.from('notifications').update({ read: true }).eq('id', id).then(() => {});
      }
      if (taskId) {
        openTaskChatPanel(taskId);
      }
    });
  });
}

function toggleNotifDropdown() {
  const dd = document.getElementById('notifDropdown');
  if (!dd) return;
  const open = dd.style.display !== 'none';
  dd.style.display = open ? 'none' : 'block';
  if (!open) renderNotificationBell();
}


let realtimeChannel = null;
function setupRealtime() {
  if (!isCloudMode || !supabase || realtimeChannel) return;
  try {
    realtimeChannel = supabase
      .channel('worktrek-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks' }, async () => {
        console.log('[YouGile] realtime tasks change');
        try {
          await loadFromCloud();
          render();
        } catch (e) { console.warn(e); }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'columns' }, async () => {
        try { await loadFromCloud(); render(); } catch (e) { console.warn(e); }
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, payload => {
        const row = payload.new;
        if (!row || row.user_id !== state.currentUserId) return;
        const item = {
          id: row.id,
          type: row.type || 'info',
          title: row.title || 'Уведомление',
          text: row.body || '',
          taskId: row.task_id || null,
          read: !!row.read,
          time: new Date().toLocaleString('ru-RU', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }),
          ts: Date.now()
        };
        const list = getUserNotifications(state.currentUserId);
        if (!list.some(x => x.id === item.id)) {
          list.unshift(item);
          setUserNotifications(state.currentUserId, list);
        }
        renderNotificationBell();
        playNotifySound();
        showToast({ title: item.title, text: item.text, type: item.type, taskId: item.taskId });
      })
      .subscribe((status) => console.log('[YouGile] realtime', status));
  } catch (e) {
    console.warn('[YouGile] realtime setup', e);
  }
}

async function notifyTask({ type, userId, taskTitle, message, taskId }) {
  if (!userId || userId === state.currentUserId) return;
  const user = getUser(userId);
  const from = getCurrentUser();
  const titleMap = {
    assigned: 'Новая задача',
    comment: 'Комментарий в задаче',
    update: 'Обновление задачи'
  };
  const textMap = {
    assigned: (from?.name || 'Коллега') + ' назначил(а) вам «' + (taskTitle || 'задачу') + '»',
    comment: (from?.name || 'Коллега') + ' в «' + (taskTitle || 'задаче') + '»: ' + (message || '').slice(0, 120),
    update: message || ('Обновлена задача «' + (taskTitle || '') + '»')
  };
  pushInAppNotification(userId, {
    type: type || 'info',
    title: titleMap[type] || 'Уведомление',
    text: textMap[type] || (taskTitle || ''),
    taskId: taskId || null
  });

  if (!isCloudMode || !supabase) return;
  if (!user?.email) {
    console.warn('[YouGile] notify: нет email у пользователя', userId);
    return;
  }
  try {
    const { data, error } = await supabase.functions.invoke('notify-task', {
      body: {
        type,
        to_email: String(user.email || '').trim().toLowerCase(),
        to_name: user.name,
        task_title: taskTitle,
        from_name: from?.name || from?.email || 'Коллега',
        message: message || '',
        company_name: state.company?.name || ''
      }
    });
    if (error) {
      console.warn('[YouGile] notify error', error);
      return;
    }
    if (data && data.error) {
      console.warn('[YouGile] notify failed:', data.error, data.hint || '');
      return;
    }
    console.log('[YouGile] notify sent', type, '→', user.email, data);
  } catch (e) {
    console.warn('[YouGile] notify exception', e);
  }
}

// ===================== PERSIST (Supabase) =====================
async function persistProject(project) {
  if (!isCloudMode || !supabase || !project) return;
  try {
    const { error } = await supabase.from('projects').upsert({ id: project.id, company_id: state.company.id, name: project.name }, { onConflict: 'id' });
    if (error) console.warn('[YouGile] persist project', error);
    for (const board of project.boards) await persistBoard(board, project.id);
  } catch (e) { console.warn('[YouGile] persistProject', e); }
}

async function persistBoard(board, projectId) {
  if (!isCloudMode || !supabase || !board) return;
  try {
    const pid = projectId || getCurrentProject().id;
    const { error } = await supabase.from('boards').upsert({ id: board.id, project_id: pid, name: board.name }, { onConflict: 'id' });
    if (error) console.warn('[YouGile] persist board', error);
    for (const col of board.columns) await persistColumn(col, board.id);
  } catch (e) { console.warn('[YouGile] persistBoard', e); }
}

async function persistColumn(col, boardId) {
  if (!isCloudMode || !supabase || !col) return;
  try {
    const bid = boardId || getCurrentBoard().id;
    const board = getCurrentBoard();
    const pos = board?.columns ? board.columns.findIndex(c => c.id === col.id) : 0;
    const { error } = await supabase.from('columns').upsert({ id: col.id, board_id: bid, title: col.title, position: pos < 0 ? 0 : pos }, { onConflict: 'id' });
    if (error) console.warn('[YouGile] persist column', error);
    for (const task of col.tasks) await persistTask(task, col.id);
  } catch (e) { console.warn('[YouGile] persistColumn', e); }
}

async function resolveAssigneeId(assigneeId) {
  if (!assigneeId || !isCloudMode || !supabase) return assigneeId || null;
  // Уже есть в локальном списке и похож на UUID из auth
  const local = state.users.find(u => u.id === assigneeId);
  // Проверяем profiles
  try {
    const { data } = await supabase.from('profiles').select('id').eq('id', assigneeId).maybeSingle();
    if (data && data.id) return data.id;
    // Пробуем найти по email локального пользователя
    if (local && local.email) {
      const { data: byEmail } = await supabase.from('profiles').select('id').eq('email', local.email).maybeSingle();
      if (byEmail && byEmail.id) {
        // чиним локальный id
        local.id = byEmail.id;
        saveState();
        return byEmail.id;
      }
    }
  } catch (e) {
    console.warn('[YouGile] resolveAssigneeId', e);
  }
  // Нельзя писать чужой UUID в FK — сохраняем задачу без исполнителя в облаке
  return null;
}

async function persistTaskAssignees(task) {
  if (!isCloudMode || !supabase || !task) return;
  const ids = getTaskAssigneeIds(task);
  const resolved = [];
  for (const id of ids) {
    const rid = await resolveAssigneeId(id);
    if (rid) resolved.push(rid);
  }
  try {
    await supabase.from('task_assignees').delete().eq('task_id', task.id);
    if (resolved.length) {
      const rows = resolved.map(user_id => ({ task_id: task.id, user_id }));
      const { error } = await supabase.from('task_assignees').insert(rows);
      if (error) console.warn('[YouGile] persist assignees', error);
    }
  } catch (e) {
    console.warn('[YouGile] persistTaskAssignees', e);
  }
  return resolved[0] || null;
}

async function persistTask(task, columnId) {
  if (!isCloudMode || !supabase || !task) return;
  try {
    const assignee_id = await persistTaskAssignees(task);
    task.assigneeId = assignee_id;
    const { error } = await supabase.from('tasks').upsert({
      id: task.id,
      column_id: columnId,
      title: task.title,
      description: task.description || '',
      assignee_id,
      deadline: task.deadline || null,
      priority: task.priority || 'normal',
      position: 0
    }, { onConflict: 'id' });
    if (error) console.warn('[YouGile] persist task', error);
    for (const sub of (task.subtasks || [])) await persistSubtask(sub, task.id);
    for (const msg of (task.messages || [])) await persistMessage(msg, task.id);
    for (const att of (task.attachments || [])) await persistAttachment(att, task.id);
  } catch (e) { console.warn('[YouGile] persistTask', e); }
}

async function persistSubtask(sub, taskId) {
  if (!isCloudMode || !supabase || !sub) return;
  try {
    const { error } = await supabase.from('subtasks').upsert({ id: sub.id, task_id: taskId, title: sub.title, done: sub.done, position: 0 }, { onConflict: 'id' });
    if (error) console.warn('[YouGile] persist subtask', error);
  } catch (e) { console.warn('[YouGile] persistSubtask', e); }
}

async function persistMessage(msg, taskId) {
  if (!isCloudMode || !supabase || !msg) return;
  try {
    const row = {
      id: msg.id,
      task_id: taskId,
      author_id: msg.authorId,
      text: msg.text || '',
      reply_to: msg.replyToId || null,
      edited_at: msg.edited ? new Date().toISOString() : null,
      file_name: msg.file?.name || null,
      file_size: msg.file?.size || null,
      file_path: msg.file?.storage_path || null,
      file_data: msg.file?.data || null
    };
    const { error } = await supabase.from('task_messages').upsert(row, { onConflict: 'id' });
    if (error) console.warn('[YouGile] persist message', error);
  } catch (e) { console.warn('[YouGile] persistMessage', e); }
}

async function persistAttachment(att, taskId) {
  if (!isCloudMode || !supabase || !att) return;
  try {
    const { error } = await supabase.from('attachments').upsert({ id: att.id, task_id: taskId, name: att.name, size: att.size, mime_type: att.type, storage_path: att.storage_path || '' }, { onConflict: 'id' });
    if (error) console.warn('[YouGile] persist attachment', error);
  } catch (e) { console.warn('[YouGile] persistAttachment', e); }
}

async function supabaseDelete(table, id) {
  if (!isCloudMode || !supabase || !id) return;
  try { await supabase.from(table).delete().eq('id', id); } catch (e) { console.warn('[YouGile] delete', e); }
}

// ===================== SUPABASE / AUTH LAYER =====================
let isCloudMode = false;
let authMode = 'login';
let cloudUser = null;
let supabase = null;
let cloudReadyLock = false;
let cloudReadyDone = false;

async function ensureCompany() {
  if (!isCloudMode || !supabase) return;
  if (!state.company) state.company = { id: null, name: 'Моя компания' };

  try {
    const { data: profile, error: pErr } = await supabase
      .from('profiles')
      .select('company_id')
      .eq('id', state.currentUserId)
      .maybeSingle();
    if (pErr) console.warn('[YouGile] ensureCompany profile', pErr);

    if (profile && profile.company_id) {
      state.company.id = profile.company_id;
      return;
    }

    const newCompanyId = crypto.randomUUID();
    const { data: created, error } = await supabase
      .from('companies')
      .insert({ id: newCompanyId, name: state.company.name || 'Моя компания' })
      .select('id, name')
      .maybeSingle();

    if (error) {
      console.warn('[YouGile] Ошибка создания компании:', error);
      // fallback: попробуем найти любую компанию профиля повторно
      return;
    }
    if (created && created.id) {
      state.company.id = created.id;
      if (created.name) state.company.name = created.name;
      await supabase.from('profiles').update({ company_id: created.id }).eq('id', state.currentUserId);
    }
  } catch (e) {
    console.warn('[YouGile] ensureCompany exception', e);
  }
}

// Пакетная выборка: один запрос на порцию id вместо запроса на каждую сущность
async function fetchIn(table, cols, col, ids, orderCol) {
  if (!ids.length) return [];
  const CHUNK = 100; // ограничение длины URL у PostgREST
  const parts = [];
  for (let i = 0; i < ids.length; i += CHUNK) parts.push(ids.slice(i, i + CHUNK));
  const results = await Promise.all(parts.map(async part => {
    const { data, error } = await supabase.from(table).select(cols).in(col, part);
    if (error) throw error;
    return data || [];
  }));
  const rows = results.flat();
  if (orderCol) rows.sort((a, b) => (a[orderCol] > b[orderCol] ? 1 : a[orderCol] < b[orderCol] ? -1 : 0));
  return rows;
}

function groupBy(rows, key) {
  const map = new Map();
  for (const r of rows) {
    const k = r[key];
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(r);
  }
  return map;
}

async function loadFromCloud() {
  if (!isCloudMode || !supabase) return;
  try {
    const { data: projects, error: pErr } = await supabase.from('projects').select('id, name, created_at').eq('company_id', state.company.id).order('created_at');
    if (pErr) throw pErr;
    if (!projects || !projects.length) return false;

    const boards = await fetchIn('boards', 'id, name, project_id, created_at', 'project_id', projects.map(p => p.id), 'created_at');
    const columns = await fetchIn('columns', 'id, title, board_id, position', 'board_id', boards.map(b => b.id), 'position');
    const tasks = await fetchIn('tasks', 'id, title, description, assignee_id, deadline, priority, column_id, position', 'column_id', columns.map(c => c.id), 'position');
    const taskIds = tasks.map(t => t.id);

    // подзадачи, сообщения, вложения и исполнители грузятся параллельно
    const [subtasks, messages, attachments, assignees] = await Promise.all([
      fetchIn('subtasks', 'id, title, done, task_id, position', 'task_id', taskIds, 'position'),
      fetchIn('task_messages', 'id, author_id, text, created_at, reply_to, edited_at, file_name, file_size, file_path, file_data, task_id', 'task_id', taskIds, 'created_at'),
      fetchIn('attachments', 'id, name, size, mime_type, storage_path, task_id, created_at', 'task_id', taskIds, 'created_at'),
      fetchIn('task_assignees', 'user_id, task_id', 'task_id', taskIds).catch(() => [])
    ]);

    const subsBy = groupBy(subtasks, 'task_id');
    const msgsBy = groupBy(messages, 'task_id');
    const attsBy = groupBy(attachments, 'task_id');
    const asgBy = groupBy(assignees, 'task_id');
    const tasksBy = groupBy(tasks, 'column_id');
    const colsBy = groupBy(columns, 'board_id');
    const boardsBy = groupBy(boards, 'project_id');

    for (const t of tasks) {
      t.subtasks = (subsBy.get(t.id) || []).map(s => ({ id: s.id, title: s.title, done: s.done }));
      t.messages = (msgsBy.get(t.id) || []).map(m => ({
        id: m.id,
        authorId: m.author_id,
        text: m.text,
        time: new Date(m.created_at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
        replyToId: m.reply_to || null,
        edited: !!m.edited_at,
        file: m.file_name ? { name: m.file_name, size: m.file_size, data: m.file_data, storage_path: m.file_path } : null
      }));
      t.attachments = (attsBy.get(t.id) || []).map(a => ({ id: a.id, name: a.name, size: a.size, type: a.mime_type, storage_path: a.storage_path }));
      t.assigneeId = t.assignee_id || null;
      t.assigneeIds = (asgBy.get(t.id) || []).map(x => x.user_id);
      if (!t.assigneeIds.length && t.assigneeId) t.assigneeIds = [t.assigneeId];
      delete t.position; delete t.column_id;
    }
    for (const c of columns) { c.tasks = tasksBy.get(c.id) || []; delete c.position; delete c.board_id; }
    for (const b of boards) { b.columns = colsBy.get(b.id) || []; delete b.project_id; delete b.created_at; }
    for (const p of projects) { p.boards = boardsBy.get(p.id) || []; delete p.created_at; }

    // убрать дубликаты по id (на случай повторной загрузки)
    const byId = new Map();
    for (const p of projects) {
      if (p && p.id && !byId.has(p.id)) byId.set(p.id, p);
    }
    state.projects = Array.from(byId.values());
    if (state.projects.length) {
      const still = state.projects.find(p => p.id === state.currentProjectId) || state.projects[0];
      state.currentProjectId = still.id;
      state.currentBoardId = still.boards?.[0]?.id || state.currentBoardId;
    }
    return true;
  } catch (e) {
    console.error('[YouGile] loadFromCloud error', e);
    return false;
  }
}

async function loadCompanyUsers() {
  if (!isCloudMode || !supabase || !state.company.id) return;
  try {
    const { data: profiles, error } = await supabase
      .from('profiles')
      .select('id, email, full_name, role, position, department')
      .eq('company_id', state.company.id);
    if (error) {
      console.warn('[YouGile] loadCompanyUsers', error);
      return;
    }
    const map = new Map((state.users || []).map(u => [u.id, u]));
    for (const p of profiles || []) {
      map.set(p.id, {
        id: p.id,
        name: p.full_name || p.email || 'Пользователь',
        email: p.email || '',
        role: p.role || 'member',
        position: p.position || '',
        department: p.department || ''
      });
    }
    // текущий пользователь в списке только как member, если профиля ещё нет
    if (cloudUser && !map.has(cloudUser.id)) {
      map.set(cloudUser.id, {
        id: cloudUser.id,
        name: cloudUser.user_metadata?.full_name || splitEmail(cloudUser.email),
        email: cloudUser.email,
        role: 'member'
      });
    }
    state.users = Array.from(map.values());
  } catch (e) {
    console.warn('[YouGile] loadCompanyUsers', e);
  }
}

async function onCloudReady() {
  if (!cloudUser) return;
  if (cloudReadyLock) {
    console.log('[YouGile] onCloudReady already running, skip');
    return;
  }
  cloudReadyLock = true;
  try {
    console.log('[YouGile] onCloudReady start', cloudUser.email);
    if (!state.company) state.company = { id: null, name: 'Моя компания' };
    if (!Array.isArray(state.users)) state.users = [];
    if (!Array.isArray(state.projects)) state.projects = [];
    state.currentUserId = cloudUser.id;

    const metaCompanyId = cloudUser.user_metadata?.company_id || null;
    if (metaCompanyId && !state.company.id) state.company.id = metaCompanyId;

    let profile = null;
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('full_name, role, company_id, position, department')
        .eq('id', cloudUser.id)
        .maybeSingle();
      if (error) console.warn('[YouGile] profile select', error);
      profile = data;
    } catch (e) {
      console.warn('[YouGile] profile select exception', e);
    }

    if (profile) {
      if (profile.company_id) state.company.id = profile.company_id;
      if (!profile.company_id && metaCompanyId) {
        await supabase.from('profiles').update({
          company_id: metaCompanyId,
          role: profile.role || 'member'
        }).eq('id', cloudUser.id);
        state.company.id = metaCompanyId;
        profile.company_id = metaCompanyId;
      }
      const name = profile.full_name || cloudUser.email;
      const role = profile.role || 'member';
      const existing = state.users.find(u => u.id === cloudUser.id);
      if (!existing) {
        state.users.push({
          id: cloudUser.id,
          name,
          email: cloudUser.email,
          role,
          position: profile.position || '',
          department: profile.department || ''
        });
      } else {
        existing.name = name;
        existing.email = cloudUser.email;
        existing.role = role;
      }
    } else {
      let role = 'member';
      const companyId = state.company.id || metaCompanyId;
      if (companyId) {
        try {
          const { count } = await supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('company_id', companyId);
          if (!count) role = 'owner';
        } catch (_) {}
      } else {
        role = 'owner';
      }
      try {
        await supabase.from('profiles').upsert({
          id: cloudUser.id,
          email: cloudUser.email,
          full_name: cloudUser.user_metadata?.full_name || splitEmail(cloudUser.email),
          company_id: companyId,
          role
        }, { onConflict: 'id' });
      } catch (e) {
        console.warn('[YouGile] profile upsert', e);
      }
      state.users.push({
        id: cloudUser.id,
        name: cloudUser.user_metadata?.full_name || splitEmail(cloudUser.email),
        email: cloudUser.email,
        role
      });
    }

    await ensureCompany();
    try { await loadCompanyUsers(); } catch (e) { console.warn('[YouGile] loadCompanyUsers', e); }
    try {
      const loaded = await loadFromCloud();
      if (!loaded && state.projects && state.projects.length) {
        const me = state.users.find(u => u.id === cloudUser.id);
        if (me && (me.role === 'owner' || me.role === 'administrator' || me.role === 'admin')) {
          await persistProject(state.projects[0]);
        }
      }
    } catch (e) {
      console.warn('[YouGile] loadFromCloud', e);
    }

    try { processRecurringTasks(); } catch (e) { console.warn(e); }
    hideAuth();
    try { render(); } catch (e) { console.error('[YouGile] render after login', e); }
    try { await loadNotificationsFromCloud(); } catch (e) { console.warn(e); }
    cloudReadyDone = true;
    hideLoader();
    console.log('[YouGile] onCloudReady done');
    setupRealtime();
  } finally {
    cloudReadyLock = false;
  }
}

function splitEmail(email) {
  return (email || '').split('@')[0] || 'Пользователь';
}


// ===================== TIME / TEMPLATES / MIRROR / ACTIVITY =====================
function renderTimeTracking(task) {
  if (!task.timeEntries) task.timeEntries = [];
  const totalEl = document.getElementById('timeTotal');
  const log = document.getElementById('timeLog');
  const btn = document.getElementById('btnTimerToggle');
  const disp = document.getElementById('timerDisplay');
  const running = activeTimer && activeTimer.taskId === task.id;
  if (btn) btn.innerHTML = (running ? ICONS.stop + 'Стоп' : ICONS.play + 'Старт');
  if (totalEl) totalEl.textContent = 'Всего: ' + formatDuration(taskTimeTotal(task));
  if (log) {
    log.innerHTML = (task.timeEntries || []).slice().reverse().slice(0, 8).map(e => {
      const u = getUser(e.userId);
      return `<div>${formatDuration(e.seconds)} · ${escapeHtml(u?.name || '—')} · ${e.time || ''}</div>`;
    }).join('') || '<div>Записей пока нет</div>';
  }
  if (disp) {
    if (running) {
      const tick = () => {
        if (!activeTimer || activeTimer.taskId !== task.id) return;
        disp.textContent = formatDuration((Date.now() - activeTimer.startedAt) / 1000);
        requestAnimationFrame(() => setTimeout(tick, 500));
      };
      tick();
    } else {
      disp.textContent = '00:00:00';
    }
  }
}

function renderTaskActivity(task) {
  const box = document.getElementById('taskActivity');
  if (!box) return;
  const list = task.activity || [];
  box.innerHTML = list.length
    ? list.map(a => `<div class="activity-item"><strong>${escapeHtml(a.userName)}</strong> — ${escapeHtml(a.text)} <span style="opacity:.7">· ${a.time}</span></div>`).join('')
    : '<div>История пуста</div>';
}

function renderMirrorControls(task) {
  const sel = document.getElementById('mirrorBoardSelect');
  const info = document.getElementById('mirrorInfo');
  if (!sel) return;
  const options = [];
  for (const p of state.projects || []) {
    for (const b of p.boards || []) {
      if (b.id === state.currentBoardId) continue;
      options.push({ id: b.id, label: p.name + ' / ' + b.name });
    }
  }
  sel.innerHTML = '<option value="">Выберите доску…</option>' +
    options.map(o => `<option value="${o.id}">${escapeHtml(o.label)}</option>`).join('');
  if (info) {
    const n = (task.mirrorIds || []).length;
    info.textContent = n ? ('Связано копий: ' + n) : 'Зеркало создаёт связанную копию задачи на другой доске';
  }
}

document.getElementById('btnTimerToggle')?.addEventListener('click', () => {
  if (!currentTaskId) return;
  const found = findTask(currentTaskId);
  if (!found) return;
  if (!found.task.timeEntries) found.task.timeEntries = [];

  if (activeTimer && activeTimer.taskId === currentTaskId) {
    const seconds = Math.floor((Date.now() - activeTimer.startedAt) / 1000);
    if (seconds > 0) {
      found.task.timeEntries.push({
        id: uid(),
        userId: state.currentUserId,
        seconds,
        time: new Date().toLocaleString('ru-RU', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
      });
      logActivity(found.task, 'Учтено время ' + formatDuration(seconds));
    }
    activeTimer = null;
  } else {
    if (activeTimer) {
      // stop previous on another task
      const prev = findTask(activeTimer.taskId);
      if (prev) {
        const seconds = Math.floor((Date.now() - activeTimer.startedAt) / 1000);
        if (seconds > 0) {
          if (!prev.task.timeEntries) prev.task.timeEntries = [];
          prev.task.timeEntries.push({
            id: uid(), userId: state.currentUserId, seconds,
            time: new Date().toLocaleString('ru-RU', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
          });
        }
      }
    }
    activeTimer = { taskId: currentTaskId, startedAt: Date.now() };
    logActivity(found.task, 'Таймер запущен');
  }
  saveState();
  renderTimeTracking(found.task);
  renderTaskActivity(found.task);
});

document.getElementById('btnSaveTemplate')?.addEventListener('click', () => {
  if (!currentTaskId) return;
  const found = findTask(currentTaskId);
  if (!found) return;
  const list = loadTemplates();
  list.unshift({
    id: uid(),
    title: found.task.title,
    description: found.task.description || '',
    priority: found.task.priority || 'normal',
    stickers: found.task.stickers || [],
    subtasks: JSON.parse(JSON.stringify(found.task.subtasks || [])),
    recurrence: found.task.recurrence || '',
    createdAt: Date.now()
  });
  saveTemplates(list.slice(0, 30));
  alert('Шаблон сохранён: ' + found.task.title);
});

document.getElementById('btnMirrorTask')?.addEventListener('click', async () => {
  if (!currentTaskId) return;
  const found = findTask(currentTaskId);
  if (!found) return;
  const boardId = document.getElementById('mirrorBoardSelect')?.value;
  if (!boardId) { alert('Выберите доску'); return; }
  let targetBoard = null;
  let targetProject = null;
  for (const p of state.projects) {
    const b = (p.boards || []).find(x => x.id === boardId);
    if (b) { targetBoard = b; targetProject = p; break; }
  }
  if (!targetBoard || !targetBoard.columns?.length) {
    alert('На целевой доске нет колонок');
    return;
  }
  const mirrorId = uid();
  const mirror = {
    id: mirrorId,
    title: found.task.title,
    description: found.task.description || '',
    assigneeId: found.task.assigneeId,
    assigneeIds: [...getTaskAssigneeIds(found.task)],
    deadline: found.task.deadline || '',
    priority: found.task.priority || 'normal',
    stickers: [...(found.task.stickers || [])],
    color: found.task.color || '',
    subtasks: JSON.parse(JSON.stringify(found.task.subtasks || [])),
    attachments: [],
    messages: [],
    timeEntries: [],
    activity: [],
    recurrence: '',
    mirrorOf: found.task.id,
    mirrorIds: [found.task.id]
  };
  if (!found.task.mirrorIds) found.task.mirrorIds = [];
  found.task.mirrorIds.push(mirrorId);
  logActivity(found.task, 'Создано зеркало на «' + targetBoard.name + '»');
  logActivity(mirror, 'Зеркало задачи «' + found.task.title + '»');
  targetBoard.columns[0].tasks.unshift(mirror);
  saveState();
  renderMirrorControls(found.task);
  renderTaskActivity(found.task);
  await persistTask(mirror, targetBoard.columns[0].id);
  alert('Зеркальная задача создана на доске «' + targetBoard.name + '»');
});

// Sync title/status to mirrors on closeModal - patch after setTaskAssignees block
function syncMirrors(sourceTask) {
  if (!sourceTask.mirrorIds || !sourceTask.mirrorIds.length) return;
  for (const mid of sourceTask.mirrorIds) {
    const m = findTask(mid);
    if (!m) continue;
    m.task.title = sourceTask.title;
    m.task.description = sourceTask.description;
    m.task.priority = sourceTask.priority;
    m.task.deadline = sourceTask.deadline;
    m.task.stickers = [...(sourceTask.stickers || [])];
    setTaskAssignees(m.task, getTaskAssigneeIds(sourceTask));
    logActivity(m.task, 'Синхронизировано с оригиналом');
    persistTask(m.task, m.column.id);
  }
}

function openTimeReport() {
  const body = document.getElementById('timeReportBody');
  const modal = document.getElementById('timeReportModal');
  if (!body || !modal) return;
  const byUser = {};
  for (const p of state.projects || []) {
    for (const b of p.boards || []) {
      for (const c of b.columns || []) {
        for (const t of c.tasks || []) {
          for (const e of (t.timeEntries || [])) {
            if (!byUser[e.userId]) byUser[e.userId] = { seconds: 0, tasks: {} };
            byUser[e.userId].seconds += e.seconds || 0;
            byUser[e.userId].tasks[t.id] = (byUser[e.userId].tasks[t.id] || 0) + (e.seconds || 0);
          }
        }
      }
    }
  }
  const rows = Object.entries(byUser).map(([uid, data]) => {
    const u = getUser(uid);
    const top = Object.entries(data.tasks).sort((a,b)=>b[1]-a[1]).slice(0,3)
      .map(([tid, sec]) => {
        const f = findTask(tid);
        return (f?.task.title || tid) + ' (' + formatDuration(sec) + ')';
      }).join(', ');
    return `<tr>
      <td>${escapeHtml(u?.name || uid)}</td>
      <td>${formatDuration(data.seconds)}</td>
      <td style="font-size:12px;color:var(--text-muted)">${escapeHtml(top)}</td>
    </tr>`;
  });
  body.innerHTML = rows.length ? `
    <table class="company-table">
      <thead><tr><th>Сотрудник</th><th>Всего</th><th>Задачи</th></tr></thead>
      <tbody>${rows.join('')}</tbody>
    </table>` : '<div style="color:var(--text-muted)">Пока нет записей времени</div>';
  modal.classList.add('open');
}

function openTemplatesModal() {
  const body = document.getElementById('templatesBody');
  const modal = document.getElementById('templatesModal');
  if (!body || !modal) return;
  const list = loadTemplates();
  body.innerHTML = list.length ? list.map(t => `
    <div class="myday-item" style="display:flex;justify-content:space-between;align-items:center;gap:8px">
      <div>
        <strong>${escapeHtml(t.title)}</strong>
        <div style="font-size:12px;color:var(--text-muted)">${t.recurrence ? 'Повтор: ' + t.recurrence : 'Разовый шаблон'} · ${(t.subtasks||[]).length} подзадач</div>
      </div>
      <div style="display:flex;gap:6px">
        <button type="button" class="btn primary tpl-use" data-id="${t.id}">Создать</button>
        <button type="button" class="btn tpl-del" data-id="${t.id}">×</button>
      </div>
    </div>
  `).join('') : '<div style="color:var(--text-muted)">Нет шаблонов. Откройте задачу и нажмите «В шаблоны».</div>';
  body.querySelectorAll('.tpl-use').forEach(btn => {
    btn.addEventListener('click', async () => {
      const tpl = loadTemplates().find(x => x.id === btn.dataset.id);
      if (!tpl) return;
      const board = getCurrentBoard();
      if (!board.columns?.length) return alert('Нет колонок');
      const task = {
        id: uid(),
        title: tpl.title,
        description: tpl.description || '',
        assigneeId: null,
        assigneeIds: [],
        deadline: '',
        priority: tpl.priority || 'normal',
        subtasks: JSON.parse(JSON.stringify(tpl.subtasks || [])),
        stickers: [...(tpl.stickers || [])],
        attachments: [],
        messages: [],
        timeEntries: [],
        activity: [],
        recurrence: tpl.recurrence || '',
        color: '',
        mirrorIds: []
      };
      logActivity(task, 'Создано из шаблона');
      board.columns[0].tasks.unshift(task);
      saveState();
      render();
      await persistTask(task, board.columns[0].id);
      modal.classList.remove('open');
      openTask(task.id);
    });
  });
  body.querySelectorAll('.tpl-del').forEach(btn => {
    btn.addEventListener('click', () => {
      saveTemplates(loadTemplates().filter(x => x.id !== btn.dataset.id));
      openTemplatesModal();
    });
  });
  modal.classList.add('open');
}

// Recurring tasks: on load, spawn due copies
function processRecurringTasks() {
  const today = new Date().toISOString().slice(0, 10);
  let changed = false;
  for (const p of state.projects || []) {
    for (const b of p.boards || []) {
      for (const c of b.columns || []) {
        for (const t of [...(c.tasks || [])]) {
          if (!t.recurrence) continue;
          const last = t.lastSpawned || t.createdAt || '';
          const lastDay = String(last).slice(0, 10);
          let due = false;
          if (t.recurrence === 'daily' && lastDay !== today) due = true;
          if (t.recurrence === 'weekly') {
            const ld = lastDay ? new Date(lastDay) : null;
            if (!ld || (Date.now() - ld.getTime()) > 6 * 86400000) due = true;
          }
          if (t.recurrence === 'monthly') {
            const ld = lastDay ? new Date(lastDay) : null;
            if (!ld || (Date.now() - ld.getTime()) > 27 * 86400000) due = true;
          }
          if (!due) continue;
          // spawn only if original is in "Готово"-like column or always? spawn into first column as new open task
          const clone = {
            id: uid(),
            title: t.title,
            description: t.description || '',
            assigneeId: t.assigneeId,
            assigneeIds: [...getTaskAssigneeIds(t)],
            deadline: '',
            priority: t.priority,
            subtasks: JSON.parse(JSON.stringify(t.subtasks || [])).map(s => ({ ...s, done: false, children: (s.children||[]).map(ch => ({...ch, done:false})) })),
            stickers: [...(t.stickers || [])],
            attachments: [],
            messages: [],
            timeEntries: [],
            activity: [],
            recurrence: t.recurrence,
            color: t.color || '',
            mirrorIds: [],
            lastSpawned: today
          };
          logActivity(clone, 'Создано по расписанию (' + t.recurrence + ')');
          const firstCol = b.columns[0];
          if (firstCol) firstCol.tasks.unshift(clone);
          t.lastSpawned = today;
          changed = true;
        }
      }
    }
  }
  if (changed) saveState();
}

document.getElementById('menuTimeReport')?.addEventListener('click', () => {
  document.getElementById('boardMenu').style.display = 'none';
  openTimeReport();
});
document.getElementById('menuFromTemplate')?.addEventListener('click', () => {
  document.getElementById('boardMenu').style.display = 'none';
  openTemplatesModal();
});
document.getElementById('closeTimeReport')?.addEventListener('click', () => {
  document.getElementById('timeReportModal')?.classList.remove('open');
});
document.getElementById('closeTemplatesModal')?.addEventListener('click', () => {
  document.getElementById('templatesModal')?.classList.remove('open');
});

async function initApp() {
  console.log('[YouGile] initApp start');
  showLoader('Подключение…');
  try {
    supabase = typeof getSupabase === 'function' ? getSupabase() : null;
    isCloudMode = !!(typeof USE_SUPABASE !== 'undefined' && USE_SUPABASE && supabase);
  } catch (e) {
    console.error('[YouGile] init error', e);
    isCloudMode = false;
  }

  console.log('[YouGile] isCloudMode =', isCloudMode);

  if (!isCloudMode) {
    hideLoader();
    if (typeof USE_SUPABASE !== 'undefined' && USE_SUPABASE) {
      showAuth();
      setAuthError('Не удалось подключить Supabase. Проверьте интернет и что открыто через http://localhost (не file://).');
    } else {
      hideAuth();
      render();
      console.log('[YouGile] Локальный режим');
    }
    return;
  }

  const { data: { session }, error } = await supabase.auth.getSession();
  if (error) console.warn('[YouGile] getSession error', error);

  if (session) {
    cloudUser = session.user;
    showLoader('Загрузка данных…');
    await onCloudReady();
  } else {
    hideLoader();
    showAuth();
  }

  supabase.auth.onAuthStateChange(async (event, session) => {
    console.log('[YouGile] auth event', event);
    if (event === 'SIGNED_IN' && session) {
      cloudUser = session.user;
      if (!cloudReadyDone && !cloudReadyLock) {
        try { await onCloudReady(); } catch (e) { console.error(e); hideAuth(); }
      } else {
        hideAuth();
      }
    } else if (event === 'SIGNED_OUT') {
      cloudUser = null;
      cloudReadyDone = false;
      showAuth();
    }
  });
}

function showAuth() {
  console.log('[YouGile] showAuth');
  const overlay = document.getElementById('authOverlay');
  const appEl = document.getElementById('app');
  if (overlay) overlay.classList.add('visible');
  if (appEl) appEl.style.display = 'none';
  updateAuthUI();
}

function hideAuth() {
  const overlay = document.getElementById('authOverlay');
  const appEl = document.getElementById('app');
  if (overlay) overlay.classList.remove('visible');
  if (appEl) appEl.style.display = 'flex';
}

function setAuthError(msg) {
  const el = document.getElementById('authError');
  if (!el) return;
  if (msg) {
    el.textContent = msg;
    el.classList.add('visible');
  } else {
    el.classList.remove('visible');
  }
}

function updateAuthUI() {
  const isReg = authMode === 'register';
  const title = document.getElementById('authTitle');
  const sub = document.getElementById('authSub');
  const submit = document.getElementById('authSubmit');
  const switchText = document.getElementById('authSwitchText');
  const switchBtn = document.getElementById('authSwitchBtn');
  const nameField = document.getElementById('authNameField');
  const companyField = document.getElementById('authCompanyField'); // Новое поле

  if (title) title.textContent = isReg ? 'Регистрация' : 'Вход';
  if (sub) sub.textContent = isReg ? 'Создайте аккаунт для команды' : 'Войдите, чтобы синхронизировать данные команды';
  if (submit) submit.textContent = isReg ? 'Зарегистрироваться' : 'Войти';
  if (switchText) switchText.textContent = isReg ? 'Уже есть аккаунт?' : 'Нет аккаунта?';
  if (switchBtn) switchBtn.textContent = isReg ? 'Войти' : 'Зарегистрироваться';
  
  if (nameField) nameField.style.display = isReg ? 'block' : 'none';
  if (companyField) companyField.style.display = isReg ? 'block' : 'none'; // Показываем при регистрации
  
  setAuthError(null);
}


// ===================== APPEARANCE =====================
const APPEARANCE_KEY = 'worktrek-appearance-v1';

function loadAppearance() {
  try {
    return JSON.parse(localStorage.getItem(APPEARANCE_KEY) || '{}');
  } catch {
    return {};
  }
}

function saveAppearance(cfg) {
  localStorage.setItem(APPEARANCE_KEY, JSON.stringify(cfg));
}

function applyAppearance(cfg) {
  const theme = cfg.theme || 'light';
  const wall = cfg.wall || 'none';
  if (theme === 'light') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', theme);

  if (!wall || wall === 'none') {
    document.documentElement.removeAttribute('data-wall');
    document.documentElement.style.removeProperty('--custom-wall-image');
  } else {
    document.documentElement.setAttribute('data-wall', wall);
    if (wall === 'custom' && cfg.customWall) {
      document.documentElement.style.setProperty('--custom-wall-image', 'url("' + cfg.customWall.replace(/"/g, '%22') + '")');
    } else {
      document.documentElement.style.removeProperty('--custom-wall-image');
    }
  }

  document.querySelectorAll('.theme-opt').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.theme === theme);
  });
  document.querySelectorAll('.wall-opt').forEach(btn => {
    btn.classList.toggle('active', (btn.dataset.wall || 'none') === wall);
  });
  const box = document.getElementById('customWallBox');
  if (box) box.style.display = wall === 'custom' ? 'block' : 'none';
  const urlInput = document.getElementById('customWallUrl');
  if (urlInput && cfg.customWall && String(cfg.customWall).startsWith('http')) {
    urlInput.value = cfg.customWall;
  }
}

function openAppearanceModal() {
  const cfg = loadAppearance();
  applyAppearance({ theme: cfg.theme || 'light', wall: cfg.wall || 'none' });
  document.getElementById('appearanceModal')?.classList.add('open');
}

function closeAppearanceModal() {
  document.getElementById('appearanceModal')?.classList.remove('open');
}

// apply on boot early
try { applyAppearance(loadAppearance()); } catch (_) {}

function setupAuthHandlers() {
  const switchBtn = document.getElementById('authSwitchBtn');
  const submitBtn = document.getElementById('authSubmit');
  const passInput = document.getElementById('authPassword');
  const overlay = document.getElementById('authOverlay');

  console.log('[YouGile] setupAuthHandlers', {
    switchBtn: !!switchBtn,
    submitBtn: !!submitBtn,
    passInput: !!passInput
  });

  if (switchBtn) {
    switchBtn.onclick = function (e) {
      e.preventDefault();
      e.stopPropagation();
      authMode = authMode === 'login' ? 'register' : 'login';
      console.log('[YouGile] switch auth mode ->', authMode);
      updateAuthUI();
    };
  }

  if (submitBtn) {
    submitBtn.onclick = function (e) {
      e.preventDefault();
      handleAuthSubmit();
    };
  }

  if (passInput) {
    passInput.onkeydown = function (e) {
      if (e.key === 'Enter') handleAuthSubmit();
    };
  }

  if (overlay) {
    overlay.addEventListener('click', function (e) {
      const t = e.target;
      if (t && t.id === 'authSwitchBtn') {
        e.preventDefault();
        authMode = authMode === 'login' ? 'register' : 'login';
        console.log('[YouGile] switch (delegation) ->', authMode);
        updateAuthUI();
      }
      if (t && t.id === 'authSubmit') {
        e.preventDefault();
        handleAuthSubmit();
      }
    });
  }
}

async function handleAuthSubmit() {
  console.log('[YouGile] auth submit, mode=', authMode);
  const submitBtn = document.getElementById('authSubmit');
  const setBusy = (busy) => {
    if (!submitBtn) return;
    submitBtn.disabled = !!busy;
    submitBtn.textContent = busy ? 'Подождите…' : (authMode === 'register' ? 'Зарегистрироваться' : 'Войти');
  };
  setBusy(true);
  setAuthError(null);
  showLoader(authMode === 'register' ? 'Регистрация…' : 'Вход…');

  try {
    if (!supabase) {
      supabase = typeof getSupabase === 'function' ? getSupabase() : null;
    }
    if (!supabase) {
      setAuthError('Supabase не подключён. Проверьте интернет, откройте сайт по https:// и Console.');
      return;
    }
    const email = (document.getElementById('authEmail')?.value || '').trim();
    const password = document.getElementById('authPassword')?.value || '';
    const name = (document.getElementById('authName')?.value || '').trim();
    if (!email || !password) { setAuthError('Укажите email и пароль'); return; }
    if (authMode === 'register' && !name) { setAuthError('Укажите имя'); return; }
    if (password.length < 6) { setAuthError('Пароль не менее 6 символов'); return; }

        if (authMode === 'register') {
      const companyId = (document.getElementById('authCompanyId')?.value || '').trim();

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { 
          data: { 
            full_name: name || splitEmail(email),
            company_id: companyId || null // Передаем ID компании, если он введен
          } 
        }
      });

      if (error) {
        setAuthError(error.message || 'Ошибка регистрации');
        return;
      }
      
      if (data.session && data.user) {
        cloudUser = data.user;
        await onCloudReady();
      } else {
        setAuthError('Аккаунт создан. Подтвердите email по письму, затем войдите.');
        authMode = 'login';
        updateAuthUI();
      }
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        const msg = error.message || 'Неверный email или пароль';
        if (/confirm|verified|email not confirmed/i.test(msg)) {
          setAuthError('Email не подтверждён. Откройте письмо или отключите Confirm email в Supabase Auth.');
        } else if (/invalid/i.test(msg)) {
          setAuthError('Неверный email или пароль');
        } else {
          setAuthError(msg);
        }
        return;
      }
      cloudUser = data.user;
      await onCloudReady();
    }
  } catch (e) {
    console.error('[YouGile] auth exception', e);
    setAuthError('Ошибка входа: ' + (e && e.message ? e.message : e));
  } finally {
    setBusy(false);
    if (!cloudReadyDone) hideLoader();
  }
}

window.__authSwitch = function () { authMode = authMode === 'login' ? 'register' : 'login'; updateAuthUI(); };
window.__authSubmit = handleAuthSubmit;


// Board switch / add / rename

function updateMassBar() {
  const bar = document.getElementById('massBar');
  const count = document.getElementById('massCount');
  if (!bar) return;
  if (selectedTaskIds.size === 0) {
    bar.style.display = 'none';
    return;
  }
  bar.style.display = 'flex';
  if (count) count.textContent = selectedTaskIds.size + ' выбрано';
  const asg = document.getElementById('massAssignee');
  if (asg) {
    asg.innerHTML = '<option value="">Назначить…</option>' +
      (state.users || []).map(u => `<option value="${u.id}">${escapeHtml(u.name)}</option>`).join('');
  }
  const col = document.getElementById('massColumn');
  if (col) {
    const board = getCurrentBoard();
    col.innerHTML = '<option value="">В колонку…</option>' +
      (board.columns || []).map(c => `<option value="${c.id}">${escapeHtml(c.title)}</option>`).join('');
  }
}

function setView(view) {
  currentView = view;
  document.querySelectorAll('.view-tab').forEach(t => {
    t.classList.toggle('active', t.dataset.view === view);
  });
  const map = {
    board: 'viewBoard',
    myday: 'viewMyday',
    calendar: 'viewCalendar',
    gantt: 'viewGantt'
  };
  Object.entries(map).forEach(([k, id]) => {
    const el = document.getElementById(id);
    if (el) el.style.display = k === view ? (k === 'board' ? 'flex' : 'block') : 'none';
  });
  if (view === 'board') renderBoard();
  if (view === 'myday') renderMyDay();
  if (view === 'calendar') renderCalendar();
  if (view === 'gantt') renderGanttView();
}

function allVisibleTasks() {
  const out = [];
  const board = getCurrentBoard();
  for (const col of board.columns || []) {
    for (const t of col.tasks || []) {
      if (canViewTask(t)) out.push({ task: t, column: col });
    }
  }
  return out;
}

function renderMyDay() {
  const box = document.getElementById('viewMyday');
  if (!box) return;
  const today = new Date(); today.setHours(0,0,0,0);
  const mine = allVisibleTasks().filter(({ task }) => getTaskAssigneeIds(task).includes(state.currentUserId));
  const overdue = [];
  const todayList = [];
  const later = [];
  for (const item of mine) {
    if (!item.task.deadline) { later.push(item); continue; }
    const d = new Date(item.task.deadline); d.setHours(0,0,0,0);
    if (d < today) overdue.push(item);
    else if (d.getTime() === today.getTime()) todayList.push(item);
    else later.push(item);
  }
  function block(title, items) {
    if (!items.length) return '';
    return `<div class="myday-section"><h3>${title} (${items.length})</h3>${items.map(({ task, column }) =>
      `<div class="myday-item ${isOverdueDate(task.deadline) ? 'overdue' : ''}" data-id="${task.id}">
        <strong>${escapeHtml(task.title)}</strong>
        <div style="font-size:12px;color:var(--text-muted);margin-top:4px">${escapeHtml(column.title)}${task.deadline ? ' · ' + formatDate(task.deadline) : ''}</div>
      </div>`
    ).join('')}</div>`;
  }
  box.innerHTML = `<h2 style="margin:0 0 16px;font-size:18px">Мой день</h2>` +
    (mine.length ? block('Просрочено', overdue) + block('Сегодня', todayList) + block('Без срока / позже', later)
      : '<div style="color:var(--text-muted)">Нет назначенных вам задач</div>');
  box.querySelectorAll('.myday-item').forEach(el => {
    el.addEventListener('click', () => openTaskChatPanel(el.dataset.id));
  });
}

function renderCalendar() {
  const box = document.getElementById('viewCalendar');
  if (!box) return;
  const start = new Date();
  start.setHours(0,0,0,0);
  const day = start.getDay() || 7;
  start.setDate(start.getDate() - day + 1);
  const tasks = allVisibleTasks();
  let html = '<h2 style="margin:0 0 12px;font-size:18px">Календарь (неделя)</h2><div class="cal-grid">';
  for (let i = 0; i < 7; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    const isToday = new Date().toISOString().slice(0, 10) === key;
    const dayTasks = tasks.filter(({ task }) => task.deadline && task.deadline.slice(0, 10) === key);
    html += `<div class="cal-day ${isToday ? 'today' : ''}">
      <div class="cal-day-head">${d.toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'short' })}</div>
      ${dayTasks.map(({ task }) => `<div class="cal-task" data-id="${task.id}">${escapeHtml(task.title)}</div>`).join('') || '<div style="font-size:11px;color:var(--text-muted)">—</div>'}
    </div>`;
  }
  html += '</div>';
  box.innerHTML = html;
  box.querySelectorAll('.cal-task').forEach(el => el.addEventListener('click', () => openTaskChatPanel(el.dataset.id)));
}

function renderGanttView() {
  const box = document.getElementById('viewGantt');
  if (!box) return;
  const items = allVisibleTasks();
  if (!items.length) {
    box.innerHTML = '<div style="color:var(--text-muted)">Нет задач</div>';
    return;
  }
  const now = new Date(); now.setHours(0,0,0,0);
  const rangeStart = new Date(now); rangeStart.setDate(rangeStart.getDate() - 7);
  let rangeEnd = new Date(now); rangeEnd.setDate(rangeEnd.getDate() + 45);
  for (const { task } of items) {
    if (task.deadline) {
      const d = new Date(task.deadline);
      if (d > rangeEnd) rangeEnd = d;
    }
  }
  const range = Math.max(1, (rangeEnd - rangeStart) / 86400000);
  box.innerHTML = '<h2 style="margin:0 0 12px;font-size:18px">Диаграмма Ганта</h2><div class="gantt-view timeline-chart">' +
    items.map(({ task, column }) => {
      const has = !!task.deadline;
      const end = has ? new Date(task.deadline) : new Date(now.getTime() + 7 * 86400000);
      const startT = task.startDate ? new Date(task.startDate) : new Date(end.getTime() - 5 * 86400000);
      const left = Math.max(0, ((startT - rangeStart) / 86400000) / range * 100);
      const width = Math.max(3, ((end - startT) / 86400000) / range * 100);
      const cls = task.priority === 'urgent' ? 'urgent' : task.priority === 'high' ? 'high' : '';
      return `<div class="tl-row" data-id="${task.id}" style="cursor:pointer">
        <div class="tl-label">${escapeHtml(task.title)}</div>
        <div>
          <div class="tl-bar-track"><div class="tl-bar ${cls}" style="left:${left}%;width:${width}%"></div></div>
          <div class="tl-meta">${escapeHtml(column.title)}${has ? ' · до ' + formatDate(task.deadline) : ''}</div>
        </div>
      </div>`;
    }).join('') + '</div>';
  box.querySelectorAll('.tl-row').forEach(el => el.addEventListener('click', () => openTaskChatPanel(el.dataset.id)));
}

document.querySelectorAll('.view-tab').forEach(tab => {
  tab.addEventListener('click', () => setView(tab.dataset.view));
});

document.getElementById('btnMassClear')?.addEventListener('click', () => {
  selectedTaskIds.clear();
  updateMassBar();
  renderBoard();
});

document.getElementById('btnMassApply')?.addEventListener('click', async () => {
  if (!selectedTaskIds.size) return;
  const asg = document.getElementById('massAssignee')?.value || '';
  const colId = document.getElementById('massColumn')?.value || '';
  const pri = document.getElementById('massPriority')?.value || '';
  for (const id of Array.from(selectedTaskIds)) {
    const found = findTask(id);
    if (!found) continue;
    if (asg) {
      const ids = getTaskAssigneeIds(found.task);
      if (!ids.includes(asg)) {
        ids.push(asg);
        setTaskAssignees(found.task, ids);
        notifyTask({ type: 'assigned', userId: asg, taskTitle: found.task.title, taskId: found.task.id });
      }
    }
    if (pri) found.task.priority = pri;
    if (colId && colId !== found.column.id) {
      moveTask(id, colId);
    } else {
      await persistTask(found.task, found.column.id);
    }
  }
  saveState();
  selectedTaskIds.clear();
  updateMassBar();
  render();
});

const boardSelectEl = document.getElementById('boardSelect');
if (boardSelectEl) {
  boardSelectEl.addEventListener('change', () => {
    state.currentBoardId = boardSelectEl.value;
    saveState();
    render();
  });
}

const btnAddBoard = document.getElementById('btnAddBoard');
if (btnAddBoard) {
  btnAddBoard.addEventListener('click', async () => {
    const name = prompt('Название новой доски:');
    if (!name || !name.trim()) return;
    const project = getCurrentProject();
    if (!project.id) return;
    const board = {
      id: uid(),
      name: name.trim(),
      columns: [
        { id: uid(), title: 'Нужно сделать', tasks: [] },
        { id: uid(), title: 'В работе', tasks: [] },
        { id: uid(), title: 'Готово', tasks: [] }
      ]
    };
    project.boards.push(board);
    state.currentBoardId = board.id;
    saveState();
    render();
    await persistBoard(board, project.id);
  });
}

async function renameCurrentBoard() {
  const board = getCurrentBoard();
  if (!board?.id) return;
  const name = prompt('Название доски:', board.name);
  if (!name || !name.trim()) return;
  board.name = name.trim();
  saveState();
  render();
  await persistBoard(board, getCurrentProject().id);
}

async function deleteCurrentBoard() {
  const project = getCurrentProject();
  const board = getCurrentBoard();
  if (!project || !board?.id) return;
  if ((project.boards || []).length <= 1) {
    alert('Нельзя удалить единственную доску проекта');
    return;
  }
  if (!confirm('Удалить доску «' + board.name + '» и все задачи на ней?')) return;
  project.boards = project.boards.filter(b => b.id !== board.id);
  state.currentBoardId = project.boards[0].id;
  saveState();
  render();
  if (isCloudMode && supabase) {
    try {
      await supabase.from('boards').delete().eq('id', board.id);
    } catch (e) { console.warn(e); }
  }
}

const btnBoardMenu = document.getElementById('btnBoardMenu');
const boardMenu = document.getElementById('boardMenu');
if (btnBoardMenu && boardMenu) {
  btnBoardMenu.addEventListener('click', (e) => {
    e.stopPropagation();
    boardMenu.style.display = boardMenu.style.display === 'none' ? 'block' : 'none';
  });
  document.addEventListener('click', () => { boardMenu.style.display = 'none'; });
  boardMenu.addEventListener('click', (e) => e.stopPropagation());
}
const menuRenameBoard = document.getElementById('menuRenameBoard');
if (menuRenameBoard) menuRenameBoard.addEventListener('click', async () => {
  if (boardMenu) boardMenu.style.display = 'none';
  await renameCurrentBoard();
});
const menuDeleteBoard = document.getElementById('menuDeleteBoard');
if (menuDeleteBoard) menuDeleteBoard.addEventListener('click', async () => {
  if (boardMenu) boardMenu.style.display = 'none';
  await deleteCurrentBoard();
});

// legacy id support
const btnRenameBoard = document.getElementById('btnRenameBoard');
if (btnRenameBoard) btnRenameBoard.addEventListener('click', () => renameCurrentBoard());

const filterAssignee = document.getElementById('filterAssignee');
if (filterAssignee) {
  filterAssignee.addEventListener('change', () => {
    boardFilter.assigneeId = filterAssignee.value || '';
    renderBoard();
  });
}

function collectBoardTasks() {
  const board = getCurrentBoard();
  const list = [];
  for (const col of board.columns || []) {
    for (const t of col.tasks || []) {
      if (!canViewTask(t)) continue;
      list.push({ task: t, column: col.title });
    }
  }
  return list;
}

function openTimeline() {
  const box = document.getElementById('timelineChart');
  const modal = document.getElementById('timelineModal');
  if (!box || !modal) return;
  const items = collectBoardTasks();
  if (!items.length) {
    box.innerHTML = '<div style="color:var(--text-muted);padding:20px">Нет задач для отображения</div>';
    modal.classList.add('open');
    return;
  }
  // ось: от сегодня-7д до max deadline или +30д
  const now = new Date();
  now.setHours(0,0,0,0);
  const start = new Date(now); start.setDate(start.getDate() - 7);
  let end = new Date(now); end.setDate(end.getDate() + 30);
  for (const { task } of items) {
    if (task.deadline) {
      const d = new Date(task.deadline);
      if (d > end) end = d;
    }
  }
  const range = Math.max(1, (end - start) / 86400000);
  box.innerHTML = items.map(({ task, column }) => {
    const hasDl = !!task.deadline;
    const dl = hasDl ? new Date(task.deadline) : new Date(now.getTime() + 7*86400000);
    const offset = Math.max(0, Math.min(100, ((dl - start) / 86400000) / range * 100));
    const width = hasDl ? Math.max(4, 8) : 6;
    const left = Math.max(0, offset - width / 2);
    const cls = (task.priority === 'urgent' ? 'urgent' : task.priority === 'high' ? 'high' : '') +
      (column === 'Готово' ? ' done' : '');
    const assignees = getTaskAssigneeIds(task).map(id => getUser(id)?.name).filter(Boolean).join(', ');
    return `<div class="tl-row">
      <div class="tl-label" title="${escapeHtml(task.title)}">${escapeHtml(task.title)}</div>
      <div>
        <div class="tl-bar-track">
          <div class="tl-bar ${cls}" style="left:${left}%;width:${width}%"></div>
        </div>
        <div class="tl-meta">${escapeHtml(column)}${task.deadline ? ' · до ' + formatDate(task.deadline) : ' · без срока'}${assignees ? ' · ' + escapeHtml(assignees) : ''}</div>
      </div>
    </div>`;
  }).join('');
  modal.classList.add('open');
}

document.getElementById('btnTimeline')?.addEventListener('click', openTimeline);
document.getElementById('closeTimelineModal')?.addEventListener('click', () => {
  document.getElementById('timelineModal')?.classList.remove('open');
});
document.getElementById('timelineModal')?.addEventListener('click', (e) => {
  if (e.target === document.getElementById('timelineModal'))
    document.getElementById('timelineModal')?.classList.remove('open');
});

const filterDepartment = document.getElementById('filterDepartment');
if (filterDepartment) {
  filterDepartment.addEventListener('change', () => {
    boardFilter.department = filterDepartment.value || '';
    renderBoard();
  });
}

const filterPriority = document.getElementById('filterPriority');
if (filterPriority) {
  filterPriority.addEventListener('change', () => {
    boardFilter.priority = filterPriority.value || '';
    renderBoard();
  });
}
const btnClearFilters = document.getElementById('btnClearFilters');
if (btnClearFilters) {
  btnClearFilters.addEventListener('click', () => {
    boardFilter = { assigneeId: '', priority: '', department: '', mine: false, overdue: false };
    const bm = document.getElementById('btnFilterMine');
    if (bm) bm.classList.remove('active');
    const bo = document.getElementById('btnFilterOverdue');
    if (bo) bo.classList.remove('active');
    searchQuery = '';
    const si = document.getElementById('searchInput');
    if (si) si.value = '';
    renderFilters();
    renderBoard();
  });
}




const chatReplyCancel = document.getElementById('chatReplyCancel');
if (chatReplyCancel) {
  chatReplyCancel.addEventListener('click', () => {
    clearChatComposer();
    const input = document.getElementById('chatMessage');
    if (input) input.value = '';
  });
}
const chatFileInput = document.getElementById('chatFileInput');
if (chatFileInput) {
  chatFileInput.addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      alert('Файл в чате до 100 МБ');
      e.target.value = '';
      return;
    }
    const data = await readFileAsDataURL(file);
    chatPendingFile = { name: file.name, size: file.size, type: file.type, data };
    const prev = document.getElementById('chatFilePreview');
    if (prev) {
      prev.style.display = 'block';
      prev.textContent = file.name;
    }
  });
}


document.getElementById('btnMinimizeChat')?.addEventListener('click', (e) => {
  e.stopPropagation();
  minimizeChatPanel();
});
document.getElementById('chatMinimized')?.addEventListener('click', () => expandChatPanel());
document.getElementById('btnGeneralChat')?.addEventListener('click', () => openGeneralChat());
document.getElementById('btnPersonalChats')?.addEventListener('click', () => {
  alert('Личные чаты — в следующей версии. Пока доступны общий чат и чат задачи.');
});


document.getElementById('btnSaveSubtask')?.addEventListener('click', saveSubtaskEditor);
document.getElementById('closeSubtaskModal')?.addEventListener('click', closeSubtaskEditor);
document.getElementById('subtaskModal')?.addEventListener('click', (e) => {
  if (e.target === document.getElementById('subtaskModal')) closeSubtaskEditor();
});


document.getElementById('btnNotifications')?.addEventListener('click', (e) => {
  e.stopPropagation();
  toggleNotifDropdown();
});
document.getElementById('btnNotifReadAll')?.addEventListener('click', (e) => {
  e.stopPropagation();
  const list = getUserNotifications(state.currentUserId).map(n => ({ ...n, read: true }));
  setUserNotifications(state.currentUserId, list);
  renderNotificationBell();
  if (isCloudMode && supabase && state.currentUserId) {
    supabase.from('notifications').update({ read: true }).eq('user_id', state.currentUserId).eq('read', false).then(() => {});
  }
});
document.addEventListener('click', (e) => {
  const wrap = document.querySelector('.notif-wrap');
  const dd = document.getElementById('notifDropdown');
  if (!dd || dd.style.display === 'none') return;
  if (wrap && wrap.contains(e.target)) return;
  dd.style.display = 'none';
});


document.getElementById('btnAppearance')?.addEventListener('click', openAppearanceModal);
document.getElementById('closeAppearanceModal')?.addEventListener('click', closeAppearanceModal);
document.getElementById('appearanceModal')?.addEventListener('click', (e) => {
  if (e.target === document.getElementById('appearanceModal')) closeAppearanceModal();
});
document.getElementById('themeOptions')?.addEventListener('click', (e) => {
  const btn = e.target.closest('.theme-opt');
  if (!btn) return;
  const cfg = loadAppearance();
  cfg.theme = btn.dataset.theme || 'light';
  saveAppearance(cfg);
  applyAppearance(cfg);
});
document.getElementById('wallOptions')?.addEventListener('click', (e) => {
  const btn = e.target.closest('.wall-opt');
  if (!btn) return;
  const cfg = loadAppearance();
  cfg.wall = btn.dataset.wall || 'none';
  saveAppearance(cfg);
  applyAppearance(cfg);
});


function collectExportRows() {
  const rows = [];
  const project = getCurrentProject();
  const board = getCurrentBoard();
  for (const col of board.columns || []) {
    for (const t of col.tasks || []) {
      if (!canViewTask(t)) continue;
      const assignees = getTaskAssigneeIds(t).map(id => getUser(id)?.name).filter(Boolean).join('; ');
      rows.push({
        project: project?.name || '',
        board: board?.name || '',
        column: col.title || '',
        title: t.title || '',
        priority: t.priority || 'normal',
        deadline: t.deadline || '',
        overdue: isOverdueDate(t.deadline) ? 'да' : '',
        assignees,
        stickers: (t.stickers || []).join('; '),
        subtasksDone: countSubtasks(t.subtasks || []).done,
        subtasksTotal: countSubtasks(t.subtasks || []).total,
        description: (t.description || '').replace(/\r?\n/g, ' ')
      });
    }
  }
  return rows;
}

function exportBoardToExcel() {
  const rows = collectExportRows();
  if (!rows.length) {
    alert('Нет задач для экспорта');
    return;
  }
  const headers = ['Проект','Доска','Колонка','Задача','Приоритет','Срок','Просрочено','Исполнители','Теги','Подзадачи готово','Подзадач всего','Описание'];
  const keys = ['project','board','column','title','priority','deadline','overdue','assignees','stickers','subtasksDone','subtasksTotal','description'];
  const esc = (v) => {
    const s = String(v ?? '');
    if (/[;"\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  };
  const lines = [headers.join(';')];
  for (const r of rows) {
    lines.push(keys.map(k => esc(r[k])).join(';'));
  }
  // BOM for Excel UTF-8
  const bom = '\uFEFF';
  const blob = new Blob([bom + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  const name = (getCurrentBoard()?.name || 'board').replace(/[\\/:*?"<>|]/g, '_') + '.csv';
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
  showToast({ title: 'Экспорт', text: 'Файл ' + name + ' (' + rows.length + ' задач)' });
}

document.getElementById('btnFilterOverdue')?.addEventListener('click', () => {
  boardFilter.overdue = !boardFilter.overdue;
  const btn = document.getElementById('btnFilterOverdue');
  if (btn) btn.classList.toggle('active', boardFilter.overdue);
  renderBoard();
});

document.getElementById('btnExportExcel')?.addEventListener('click', exportBoardToExcel);

document.getElementById('btnApplyCustomWall')?.addEventListener('click', () => {
  const url = (document.getElementById('customWallUrl')?.value || '').trim();
  if (!url) { alert('Укажите ссылку на изображение'); return; }
  const cfg = loadAppearance();
  cfg.wall = 'custom';
  cfg.customWall = url;
  saveAppearance(cfg);
  applyAppearance(cfg);
});

document.getElementById('customWallFile')?.addEventListener('change', (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  if (file.size > 2.5 * 1024 * 1024) {
    alert('Файл больше 2.5 МБ — выберите изображение меньше или используйте ссылку');
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    const cfg = loadAppearance();
    cfg.wall = 'custom';
    cfg.customWall = reader.result; // data URL
    saveAppearance(cfg);
    applyAppearance(cfg);
  };
  reader.readAsDataURL(file);
});

// when choosing "Свои" preset, show box
document.getElementById('wallOptions')?.addEventListener('click', (e) => {
  const btn = e.target.closest('.wall-opt');
  if (!btn) return;
  if (btn.dataset.wall === 'custom') {
    const box = document.getElementById('customWallBox');
    if (box) box.style.display = 'block';
  }
}, true);

const btnOpenTaskChat = document.getElementById('btnOpenTaskChat');
if (btnOpenTaskChat) {
  btnOpenTaskChat.addEventListener('click', (e) => {
    e.preventDefault();
    openTaskChatPanel(currentTaskId);
  });
}
const btnCloseChatPanel = document.getElementById('btnCloseChatPanel');
if (btnCloseChatPanel) {
  btnCloseChatPanel.addEventListener('click', closeTaskChatPanel);
}
const chatPanelOverlay = document.getElementById('chatPanelOverlay');
if (chatPanelOverlay) {
  chatPanelOverlay.addEventListener('click', (e) => {
    if (e.target === chatPanelOverlay) minimizeChatPanel();
  });
}

try {
  // ранние заглушки на случай ошибки до привязки обработчиков
  if (typeof window.__authSubmit !== 'function') {
    window.__authSubmit = function () { console.warn('[YouGile] auth not ready'); };
  }
  if (typeof window.__authSwitch !== 'function') {
    window.__authSwitch = function () {};
  }
  setupAuthHandlers();
  initApp().catch(function (e) {
    console.error('[YouGile] initApp failed', e);
    try {
      showAuth();
      setAuthError('Ошибка запуска: ' + (e && e.message ? e.message : e));
    } catch (_) {}
  });
} catch (e) {
  console.error('[YouGile] boot failed', e);
  window.__authSubmit = function () { alert('Ошибка загрузки приложения. Обновите страницу (Ctrl+Shift+R).'); };
}
})();// Активация кнопки "Сохранить" при вводе названия компании
document.addEventListener('DOMContentLoaded', () => {
  const companyNameInput = document.getElementById('companyNameInput');
  const saveBtn = document.getElementById('btnSaveCompanyName');
  
  if (companyNameInput && saveBtn) {
    // Изначально кнопка может быть неактивна (зависит от HTML)
    // Если она должна быть активна всегда, этот код не нужен. 
    // Но если она блокируется, этот обработчик её разблокирует.
    companyNameInput.addEventListener('input', () => {
      saveBtn.disabled = false;
    });
  }
});
