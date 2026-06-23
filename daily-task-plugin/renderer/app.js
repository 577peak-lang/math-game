// 全局错误处理
window.onerror = function(msg, url, line, col, error) {
  console.error('JavaScript 错误:', error);
  showNotification('发生了一个错误，请重试', 'error');
  return false;
};

// 通知函数
function showNotification(message, type = 'info') {
  const notification = document.createElement('div');
  notification.className = `notification ${type}`;
  notification.textContent = message;
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    padding: 12px 20px;
    border-radius: 8px;
    color: white;
    font-weight: 500;
    z-index: 1000;
    animation: slideIn 0.3s ease;
  `;
  
  if (type === 'error') {
    notification.style.backgroundColor = '#F44336';
  } else if (type === 'success') {
    notification.style.backgroundColor = '#4CAF50';
  } else {
    notification.style.backgroundColor = '#2196F3';
  }
  
  document.body.appendChild(notification);
  
  setTimeout(() => {
    notification.style.animation = 'slideOut 0.3s ease';
    setTimeout(() => notification.remove(), 300);
  }, 3000);
}

// 添加 CSS 动画
const style = document.createElement('style');
style.textContent = `
  @keyframes slideIn {
    from { transform: translateX(100%); opacity: 0; }
    to { transform: translateX(0); opacity: 1; }
  }
  @keyframes slideOut {
    from { transform: translateX(0); opacity: 1; }
    to { transform: translateX(100%); opacity: 0; }
  }
`;
document.head.appendChild(style);

// 全局变量
let currentDate = new Date();
let tasks = [];

// DOM 元素
const currentDateElement = document.getElementById('current-date');
const taskInput = document.getElementById('task-input');
const addBtn = document.getElementById('add-btn');
const taskList = document.getElementById('task-list');
const totalCount = document.getElementById('total-count');
const completedCount = document.getElementById('completed-count');
const pendingCount = document.getElementById('pending-count');
const clearBtn = document.getElementById('clear-btn');

// 初始化
document.addEventListener('DOMContentLoaded', () => {
  updateDateDisplay();
  loadTasks();
  setupEventListeners();
});

// 更新日期显示
function updateDateDisplay() {
  const options = { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' };
  currentDateElement.textContent = currentDate.toLocaleDateString('zh-CN', options);
}

// 设置事件监听
function setupEventListeners() {
  addBtn.addEventListener('click', addTask);
  taskInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addTask();
  });
  clearBtn.addEventListener('click', clearCompletedTasks);
}

// 加载任务
async function loadTasks() {
  const dateStr = formatDate(currentDate);
  try {
    tasks = await window.electronAPI.getTasks(dateStr);
    renderTasks();
  } catch (error) {
    console.error('加载任务失败:', error.message || error);
    tasks = [];
    renderTasks();
    showNotification('任务加载失败，已重置为空白', 'error');
  }
}

// 保存任务
async function saveTasks() {
  const dateStr = formatDate(currentDate);
  try {
    await window.electronAPI.saveTasks(dateStr, tasks);
  } catch (error) {
    console.error('保存任务失败:', error.message || error);
    showNotification('任务保存失败，数据可能丢失', 'error');
  }
}

// 添加任务
function addTask() {
  const text = taskInput.value.trim();
  if (!text) return;

  const newTask = {
    id: `task_${Date.now()}`,
    text: text,
    completed: false,
    createdAt: new Date().toISOString(),
    completedAt: null
  };

  tasks.push(newTask);
  taskInput.value = '';
  saveTasks();
  renderTasks();
}

// 切换任务状态
function toggleTask(taskId) {
  const task = tasks.find(t => t.id === taskId);
  if (!task) return;

  task.completed = !task.completed;
  task.completedAt = task.completed ? new Date().toISOString() : null;
  saveTasks();
  renderTasks();
}

// 清空已完成任务
function clearCompletedTasks() {
  const completedCount = tasks.filter(task => task.completed).length;
  if (completedCount === 0) return;
  
  if (!confirm('确定清空所有已完成任务？此操作不可撤销。')) {
    return;
  }
  
  tasks = tasks.filter(task => !task.completed);
  saveTasks();
  renderTasks();
}

// 渲染任务列表
function renderTasks() {
  if (tasks.length === 0) {
    taskList.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📝</div>
        <div class="empty-state-text">暂无任务，添加一个吧！</div>
      </div>
    `;
  } else {
    taskList.innerHTML = tasks.map(task => `
      <div class="task-item ${task.completed ? 'completed' : 'pending'}">
        <div class="task-icon">${task.completed ? '✅' : '⚠️'}</div>
        <div class="task-text">${escapeHtml(task.text)}</div>
        <button class="task-btn complete-btn"
                onclick="toggleTask('${task.id}')"
                ${task.completed ? 'disabled' : ''}>
          ${task.completed ? '已完成' : '完成'}
        </button>
      </div>
    `).join('');
  }

  updateStats();
}

// 更新统计信息
function updateStats() {
  const total = tasks.length;
  const completed = tasks.filter(t => t.completed).length;
  const pending = total - completed;

  totalCount.textContent = total;
  completedCount.textContent = completed;
  pendingCount.textContent = pending;
}

// 格式化日期
function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// HTML 转义
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// 暴露函数到全局作用域
window.toggleTask = toggleTask;
