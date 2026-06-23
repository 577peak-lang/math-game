# 每日待处理任务插件实现计划

> **面向 AI 代理的工作者：** 必需子技能：使用 superpowers:subagent-driven-development（推荐）或 superpowers:executing-plans 逐任务实现此计划。步骤使用复选框（`- [ ]`）语法来跟踪进度。

**目标：** 创建一个 Windows 桌面应用，用于管理每日待处理任务，支持任务添加、完成、自动归类和视觉突出显示。

**架构：** 使用 Electron 框架创建桌面应用，主进程负责窗口管理和文件操作，渲染进程负责 UI 显示和交互，数据存储在本地 JSON 文件。

**技术栈：** Electron, HTML/CSS/JavaScript, Node.js

---

## 文件结构

| 文件 | 职责 |
|------|------|
| `daily-task-plugin/package.json` | 项目配置和依赖 |
| `daily-task-plugin/main.js` | Electron 主进程 |
| `daily-task-plugin/preload.js` | 预加载脚本，安全桥接主进程和渲染进程 |
| `daily-task-plugin/renderer/index.html` | 主界面 HTML |
| `daily-task-plugin/renderer/styles.css` | 样式文件 |
| `daily-task-plugin/renderer/app.js` | 前端逻辑 |
| `daily-task-plugin/data/tasks.json` | 任务数据存储 |

---

## 任务 1：初始化 Electron 项目

**文件：**
- 创建：`daily-task-plugin/package.json`
- 创建：`daily-task-plugin/main.js`
- 创建：`daily-task-plugin/preload.js`

- [ ] **步骤 1：创建项目目录和 package.json**

```json
{
  "name": "daily-task-plugin",
  "version": "1.0.0",
  "description": "每日待处理任务管理插件",
  "main": "main.js",
  "scripts": {
    "start": "electron .",
    "build": "electron-builder build --win --publish never"
  },
  "build": {
    "appId": "com.dailytask.plugin",
    "productName": "每日任务插件",
    "win": {
      "target": "nsis",
      "icon": "build/icon.ico"
    },
    "nsis": {
      "oneClick": false,
      "allowToChangeInstallationDirectory": true
    }
  },
  "devDependencies": {
    "electron": "^28.0.0",
    "electron-builder": "^24.0.0"
  }
}
```

- [ ] **步骤 2：创建 Electron 主进程 main.js**

```javascript
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

// 数据文件路径
const dataDir = path.join(app.getPath('userData'), 'data');
const dataFile = path.join(dataDir, 'tasks.json');

// 确保数据目录存在
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// 初始化数据文件
if (!fs.existsSync(dataFile)) {
  fs.writeFileSync(dataFile, JSON.stringify({ tasks: {} }, null, 2));
}

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 400,
    height: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    },
    resizable: false,
    title: '每日任务插件'
  });

  mainWindow.loadFile('renderer/index.html');
}

app.whenReady().then(() => {
  createWindow();
  
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC 处理程序
ipcMain.handle('get-tasks', async (event, date) => {
  try {
    const data = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
    return data.tasks[date] || [];
  } catch (error) {
    console.error('读取任务失败:', error);
    return [];
  }
});

ipcMain.handle('save-tasks', async (event, date, tasks) => {
  try {
    const data = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
    data.tasks[date] = tasks;
    fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));
    return true;
  } catch (error) {
    console.error('保存任务失败:', error);
    return false;
  }
});

ipcMain.handle('get-all-dates', async () => {
  try {
    const data = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
    return Object.keys(data.tasks);
  } catch (error) {
    console.error('获取日期列表失败:', error);
    return [];
  }
});
```

- [ ] **步骤 3：创建预加载脚本 preload.js**

```javascript
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  getTasks: (date) => ipcRenderer.invoke('get-tasks', date),
  saveTasks: (date, tasks) => ipcRenderer.invoke('save-tasks', date, tasks),
  getAllDates: () => ipcRenderer.invoke('get-all-dates')
});
```

- [ ] **步骤 4：安装依赖并测试启动**

运行：
```bash
cd daily-task-plugin
npm install
npm start
```

预期：Electron 窗口打开，显示空白页面（因为还没有渲染进程界面）

- [ ] **步骤 5：Commit**

```bash
git add daily-task-plugin/
git commit -m "feat: 初始化 Electron 项目框架"
```

---

## 任务 2：创建基础 UI 界面

**文件：**
- 创建：`daily-task-plugin/renderer/index.html`
- 创建：`daily-task-plugin/renderer/styles.css`
- 创建：`daily-task-plugin/renderer/app.js`

- [ ] **步骤 1：创建 HTML 界面 renderer/index.html**

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'">
  <title>每日任务插件</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <div class="container">
    <!-- 顶部区域 -->
    <header class="header">
      <div class="date-display" id="current-date"></div>
      <div class="input-group">
        <input type="text" id="task-input" placeholder="输入新任务..." maxlength="100">
        <button id="add-btn" class="btn btn-primary">添加</button>
      </div>
    </header>

    <!-- 任务列表区域 -->
    <main class="task-list" id="task-list">
      <!-- 任务项将通过 JavaScript 动态生成 -->
    </main>

    <!-- 底部区域 -->
    <footer class="footer">
      <div class="stats">
        <span>总计: <span id="total-count">0</span></span>
        <span>已完成: <span id="completed-count">0</span></span>
        <span>未完成: <span id="pending-count">0</span></span>
      </div>
      <button id="clear-btn" class="btn btn-secondary">清空已完成</button>
    </footer>
  </div>

  <script src="app.js"></script>
</body>
</html>
```

- [ ] **步骤 2：创建样式文件 renderer/styles.css**

```css
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  background-color: #f5f5f5;
  color: #333;
  line-height: 1.6;
}

.container {
  max-width: 400px;
  margin: 0 auto;
  padding: 20px;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

/* 头部样式 */
.header {
  margin-bottom: 20px;
}

.date-display {
  font-size: 24px;
  font-weight: bold;
  color: #2196F3;
  margin-bottom: 15px;
  text-align: center;
}

.input-group {
  display: flex;
  gap: 10px;
}

#task-input {
  flex: 1;
  padding: 12px 15px;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  font-size: 16px;
  transition: border-color 0.3s;
}

#task-input:focus {
  outline: none;
  border-color: #2196F3;
}

/* 按钮样式 */
.btn {
  padding: 12px 20px;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s;
}

.btn-primary {
  background-color: #2196F3;
  color: white;
}

.btn-primary:hover {
  background-color: #1976D2;
  transform: translateY(-1px);
}

.btn-secondary {
  background-color: #9e9e9e;
  color: white;
}

.btn-secondary:hover {
  background-color: #757575;
}

/* 任务列表样式 */
.task-list {
  flex: 1;
  overflow-y: auto;
  margin-bottom: 20px;
}

.task-item {
  background: white;
  border-radius: 8px;
  padding: 15px;
  margin-bottom: 10px;
  display: flex;
  align-items: center;
  gap: 12px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  transition: all 0.3s;
}

.task-item.pending {
  border-left: 4px solid #FF9800;
  animation: pulse 2s infinite;
}

.task-item.completed {
  border-left: 4px solid #4CAF50;
  opacity: 0.7;
}

.task-item.completed .task-text {
  text-decoration: line-through;
  color: #9e9e9e;
}

.task-icon {
  font-size: 20px;
  width: 24px;
  text-align: center;
}

.task-text {
  flex: 1;
  font-size: 16px;
}

.task-btn {
  padding: 8px 12px;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s;
}

.complete-btn {
  background-color: #4CAF50;
  color: white;
}

.complete-btn:hover {
  background-color: #388E3C;
}

.complete-btn:disabled {
  background-color: #c8e6c9;
  cursor: not-allowed;
}

/* 底部样式 */
.footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 15px;
  border-top: 1px solid #e0e0e0;
}

.stats {
  display: flex;
  gap: 15px;
  font-size: 14px;
  color: #666;
}

/* 动画效果 */
@keyframes pulse {
  0% {
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  }
  50% {
    box-shadow: 0 4px 8px rgba(255, 152, 0, 0.3);
  }
  100% {
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  }
}

/* 空状态 */
.empty-state {
  text-align: center;
  padding: 40px 20px;
  color: #9e9e9e;
}

.empty-state-icon {
  font-size: 48px;
  margin-bottom: 15px;
}

.empty-state-text {
  font-size: 16px;
}
```

- [ ] **步骤 3：创建前端逻辑 renderer/app.js**

```javascript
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
    console.error('加载任务失败:', error);
    tasks = [];
    renderTasks();
  }
}

// 保存任务
async function saveTasks() {
  const dateStr = formatDate(currentDate);
  try {
    await window.electronAPI.saveTasks(dateStr, tasks);
  } catch (error) {
    console.error('保存任务失败:', error);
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
```

- [ ] **步骤 4：测试基础 UI 功能**

运行：
```bash
cd daily-task-plugin
npm start
```

预期：窗口显示完整的任务管理界面，可以添加任务、完成任务、查看统计信息

- [ ] **步骤 5：Commit**

```bash
git add daily-task-plugin/renderer/
git commit -m "feat: 添加基础 UI 界面和交互逻辑"
```

---

## 任务 3：实现未完成任务自动归类

**文件：**
- 修改：`daily-task-plugin/main.js:1-50` (添加自动归类逻辑)

- [ ] **步骤 1：在 main.js 中添加自动归类函数**

在 `main.js` 文件末尾添加以下代码：

```javascript
// 自动归类未完成任务到第二天
function autoCarryOverTasks() {
  try {
    const data = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
    const today = formatDate(new Date());
    const tomorrow = formatDate(new Date(Date.now() + 86400000));
    
    // 获取今天的任务
    const todayTasks = data.tasks[today] || [];
    
    // 筛选未完成任务
    const pendingTasks = todayTasks.filter(task => !task.completed);
    
    if (pendingTasks.length > 0) {
      // 获取明天的任务（如果不存在则初始化）
      if (!data.tasks[tomorrow]) {
        data.tasks[tomorrow] = [];
      }
      
      // 将未完成任务添加到明天的任务列表
      // 避免重复添加
      const existingTaskIds = new Set(data.tasks[tomorrow].map(t => t.id));
      const newTasks = pendingTasks.filter(task => !existingTaskIds.has(task.id));
      
      data.tasks[tomorrow] = [...data.tasks[tomorrow], ...newTasks];
      
      // 保存更新后的数据
      fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));
      
      console.log(`已将 ${newTasks.length} 个未完成任务归类到明天`);
    }
    
    return true;
  } catch (error) {
    console.error('自动归类任务失败:', error);
    return false;
  }
}

// 格式化日期函数（在 main.js 中也需要）
function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// 应用启动时执行自动归类
app.whenReady().then(() => {
  createWindow();
  autoCarryOverTasks(); // 启动时检查并归类
  
  // 设置定时器，每天午夜检查一次
  scheduleDailyCheck();
  
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// 定时检查函数
function scheduleDailyCheck() {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  
  const timeUntilMidnight = midnight - now;
  
  setTimeout(() => {
    autoCarryOverTasks();
    // 重新设置定时器，24小时后再次执行
    scheduleDailyCheck();
  }, timeUntilMidnight);
}
```

- [ ] **步骤 2：测试自动归类功能**

1. 启动应用：`npm start`
2. 添加几个任务，只完成一部分
3. 关闭应用
4. 修改系统时间到第二天（或等待午夜）
5. 重新启动应用
6. 验证未完成任务是否出现在第二天的列表中

- [ ] **步骤 3：Commit**

```bash
git add daily-task-plugin/main.js
git commit -m "feat: 实现未完成任务自动归类功能"
```

---

## 任务 4：添加错误处理和边界情况

**文件：**
- 修改：`daily-task-plugin/renderer/app.js:1-50` (增强错误处理)
- 修改：`daily-task-plugin/main.js:1-50` (增强文件操作错误处理)

- [ ] **步骤 1：增强 app.js 的错误处理**

在 `app.js` 文件开头添加全局错误处理：

```javascript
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
```

- [ ] **步骤 2：增强 main.js 的文件操作错误处理**

修改 `main.js` 中的 IPC 处理程序，添加更详细的错误处理：

```javascript
// IPC 处理程序（增强版）
ipcMain.handle('get-tasks', async (event, date) => {
  try {
    if (!date || typeof date !== 'string') {
      throw new Error('无效的日期参数');
    }
    
    const data = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
    return data.tasks[date] || [];
  } catch (error) {
    console.error('读取任务失败:', error.message);
    return [];
  }
});

ipcMain.handle('save-tasks', async (event, date, tasks) => {
  try {
    if (!date || typeof date !== 'string') {
      throw new Error('无效的日期参数');
    }
    
    if (!Array.isArray(tasks)) {
      throw new Error('任务数据格式错误');
    }
    
    // 验证任务结构
    for (const task of tasks) {
      if (!task.id || !task.text || typeof task.completed !== 'boolean') {
        throw new Error('任务结构不完整');
      }
    }
    
    const data = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
    data.tasks[date] = tasks;
    fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));
    return true;
  } catch (error) {
    console.error('保存任务失败:', error.message);
    return false;
  }
});
```

- [ ] **步骤 3：测试错误处理**

1. 测试无效输入：尝试添加空任务
2. 测试数据损坏：手动修改 tasks.json 文件使其格式错误
3. 测试文件权限：尝试将数据文件设为只读

- [ ] **步骤 4：Commit**

```bash
git add daily-task-plugin/renderer/app.js daily-task-plugin/main.js
git commit -m "feat: 增强错误处理和边界情况处理"
```

---

## 任务 5：添加视觉增强和动画效果

**文件：**
- 修改：`daily-task-plugin/renderer/styles.css:1-50` (添加动画效果)
- 修改：`daily-task-plugin/renderer/app.js:1-50` (添加动画交互)

- [ ] **步骤 1：增强 CSS 动画效果**

在 `styles.css` 文件末尾添加更多动画效果：

```css
/* 任务完成动画 */
.task-item.completing {
  animation: completeAnimation 0.5s ease;
}

@keyframes completeAnimation {
  0% {
    transform: scale(1);
    background-color: white;
  }
  50% {
    transform: scale(1.02);
    background-color: #e8f5e9;
  }
  100% {
    transform: scale(1);
    background-color: white;
  }
}

/* 任务添加动画 */
.task-item.adding {
  animation: addAnimation 0.3s ease;
}

@keyframes addAnimation {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 按钮点击效果 */
.btn:active {
  transform: scale(0.98);
}

/* 输入框聚焦效果 */
#task-input:focus {
  box-shadow: 0 0 0 3px rgba(33, 150, 243, 0.2);
}

/* 统计数字动画 */
.stat-number {
  transition: transform 0.3s ease;
}

.stat-number.changed {
  animation: numberChange 0.5s ease;
}

@keyframes numberChange {
  0% { transform: scale(1); }
  50% { transform: scale(1.2); }
  100% { transform: scale(1); }
}

/* 空状态动画 */
.empty-state-icon {
  animation: bounce 2s infinite;
}

@keyframes bounce {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-10px); }
}
```

- [ ] **步骤 2：增强 app.js 的动画交互**

修改 `app.js` 中的 `toggleTask` 函数，添加动画效果：

```javascript
// 切换任务状态（带动画）
function toggleTask(taskId) {
  const taskElement = document.querySelector(`[onclick="toggleTask('${taskId}')"]`).closest('.task-item');
  
  // 添加完成动画
  taskElement.classList.add('completing');
  
  // 延迟更新状态，让动画完成
  setTimeout(() => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    task.completed = !task.completed;
    task.completedAt = task.completed ? new Date().toISOString() : null;
    saveTasks();
    renderTasks();
    
    // 显示通知
    if (task.completed) {
      showNotification('任务已完成！', 'success');
    }
  }, 300);
}

// 修改 addTask 函数，添加添加动画
function addTask() {
  const text = taskInput.value.trim();
  if (!text) {
    showNotification('请输入任务内容', 'error');
    return;
  }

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
  
  // 为新添加的任务添加动画
  const newTaskElement = taskList.lastElementChild;
  if (newTaskElement) {
    newTaskElement.classList.add('adding');
    setTimeout(() => newTaskElement.classList.remove('adding'), 300);
  }
  
  showNotification('任务已添加', 'success');
}
```

- [ ] **步骤 3：测试动画效果**

1. 添加任务，观察添加动画
2. 完成任务，观察完成动画和通知
3. 清空任务，观察清空效果

- [ ] **步骤 4：Commit**

```bash
git add daily-task-plugin/renderer/styles.css daily-task-plugin/renderer/app.js
git commit -m "feat: 添加视觉增强和动画效果"
```

---

## 任务 6：测试和打包

**文件：**
- 修改：`daily-task-plugin/package.json` (更新打包配置)

- [ ] **步骤 1：更新 package.json 打包配置**

```json
{
  "name": "daily-task-plugin",
  "version": "1.0.0",
  "description": "每日待处理任务管理插件",
  "main": "main.js",
  "scripts": {
    "start": "electron .",
    "build": "electron-builder build --win --publish never",
    "build:dir": "electron-builder build --win --dir",
    "postinstall": "electron-builder install-app-deps"
  },
  "build": {
    "appId": "com.dailytask.plugin",
    "productName": "每日任务插件",
    "directories": {
      "output": "dist"
    },
    "files": [
      "main.js",
      "preload.js",
      "renderer/**/*",
      "data/**/*"
    ],
    "win": {
      "target": [
        {
          "target": "nsis",
          "arch": ["x64"]
        }
      ],
      "icon": "build/icon.ico"
    },
    "nsis": {
      "oneClick": false,
      "allowToChangeInstallationDirectory": true,
      "createDesktopShortcut": true,
      "createStartMenuShortcut": true,
      "shortcutName": "每日任务插件"
    }
  },
  "devDependencies": {
    "electron": "^28.0.0",
    "electron-builder": "^24.0.0"
  }
}
```

- [ ] **步骤 2：创建构建目录和图标**

创建 `build` 目录，并添加一个简单的图标文件（或使用默认图标）

- [ ] **步骤 3：运行完整功能测试**

1. 启动应用：`npm start`
2. 测试所有功能：
   - 添加任务
   - 完成任务
   - 清空已完成任务
   - 验证统计信息更新
   - 验证数据持久化（重启应用后任务仍在）
   - 验证自动归类功能

- [ ] **步骤 4：构建 Windows 可执行文件**

运行：
```bash
npm run build
```

预期：在 `dist` 目录下生成 Windows 安装程序

- [ ] **步骤 5：Commit**

```bash
git add .
git commit -m "feat: 完成测试和打包配置"
```

---

## 自检清单

### 1. 规格覆盖度
- [x] 每天输入任务 - 任务 2
- [x] 完成任务按钮 - 任务 2
- [x] 显示已完成状态 - 任务 2
- [x] 未完成任务自动归类 - 任务 3
- [x] 视觉突出显示 - 任务 5
- [x] 数据持久化 - 任务 1
- [x] 错误处理 - 任务 4

### 2. 占位符扫描
- [x] 所有步骤都有具体代码
- [x] 所有命令都有预期输出
- [x] 没有"待定"、"TODO"等占位符

### 3. 类型一致性
- [x] 函数命名一致（toggleTask, addTask 等）
- [x] 数据结构一致（task 对象格式）
- [x] API 接口一致（electronAPI 方法）

---

**计划版本**：1.0  
**创建日期**：2026-06-23  
**基于规格**：`docs/superpowers/specs/2026-06-23-daily-task-plugin-design.md`