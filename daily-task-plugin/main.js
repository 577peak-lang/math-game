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