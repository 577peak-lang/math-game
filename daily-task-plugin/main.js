const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

let dataDir;
let dataFile;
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
  // 数据文件路径
  dataDir = path.join(app.getPath('userData'), 'data');
  dataFile = path.join(dataDir, 'tasks.json');

  // 确保数据目录存在
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  // 初始化数据文件
  if (!fs.existsSync(dataFile)) {
    fs.writeFileSync(dataFile, JSON.stringify({ tasks: {} }, null, 2));
  }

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

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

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
      // 检查可选字段的类型（如果存在）
      if (task.createdAt !== undefined && typeof task.createdAt !== 'string') {
        throw new Error('createdAt 字段类型错误');
      }
      if (task.completedAt !== undefined && task.completedAt !== null && typeof task.completedAt !== 'string') {
        throw new Error('completedAt 字段类型错误');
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

ipcMain.handle('get-all-dates', async () => {
  try {
    const data = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
    return Object.keys(data.tasks);
  } catch (error) {
    console.error('获取日期列表失败:', error.message);
    return [];
  }
});

// 自动归类未完成任务到第二天
function autoCarryOverTasks() {
  try {
    const data = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
    const now = new Date();
    const today = formatDate(now);
    
    // 使用更健壮的日期计算方式，避免夏令时问题
    const tomorrowDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const tomorrow = formatDate(tomorrowDate);
    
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
    console.error('自动归类任务失败:', error.message);
    return false;
  }
}

// 格式化日期函数
function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// 定时检查函数
function scheduleDailyCheck() {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  
  const timeUntilMidnight = midnight - now;
  
  // 边界条件处理：如果 timeUntilMidnight <= 0，立即执行并设置下一个定时器
  if (timeUntilMidnight <= 0) {
    autoCarryOverTasks();
    // 重新设置定时器
    scheduleDailyCheck();
    return;
  }
  
  setTimeout(() => {
    autoCarryOverTasks();
    // 重新设置定时器，24小时后再次执行
    scheduleDailyCheck();
  }, timeUntilMidnight);
}