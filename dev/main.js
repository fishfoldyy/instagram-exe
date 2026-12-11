const { app, BrowserWindow, Tray, Menu, session, nativeImage, shell } = require('electron');
const path = require('path');

app.setName('InstagramExe');
app.setAppUserModelId('com.local.instagramexe');

const DESKTOP_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const MOBILE_UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

const MOBILE_WIDTH_THRESHOLD = 600;
let isMobileUA = false;
let resizeTimer = null;

function syncUserAgentToWindowSize() {
  if (!mainWindow || mainWindow.isDestroyed()) return;

  const [width] = mainWindow.getSize();
  const shouldBeMobile = width <= MOBILE_WIDTH_THRESHOLD;

  if (shouldBeMobile !== isMobileUA) {
    isMobileUA = shouldBeMobile;
    const nextUA = shouldBeMobile ? MOBILE_UA : DESKTOP_UA;
    mainWindow.webContents.setUserAgent(nextUA);
    mainWindow.webContents.reload();
  }
}

let mainWindow = null;
let tray = null;
let isQuitting = false;

const fallbackIcon = nativeImage.createFromDataURL(
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
);

const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) {
        mainWindow.restore();
      }
      if (!mainWindow.isVisible()) {
        mainWindow.show();
      }
      mainWindow.focus();
    }
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 800,
    show: false,
    icon: path.join(__dirname, 'favicon.ico'),
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  mainWindow.loadURL('https://www.instagram.com/');

  mainWindow.once('ready-to-show', () => {
    // mainWindow.maximize();
    mainWindow.show();
  });

  mainWindow.on('page-title-updated', (e) => {
    e.preventDefault();
    mainWindow.setTitle('InstagramExe');
  });

  mainWindow.on('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(syncUserAgentToWindowSize, 350);
  });

  // Open external links in your default browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    try {
      const parsed = new URL(url);
      const isInstagram =
        parsed.hostname === 'instagram.com' ||
        parsed.hostname.endsWith('.instagram.com');

      if (!isInstagram && (parsed.protocol === 'https:' || parsed.protocol === 'http:')) {
        shell.openExternal(url);
        return { action: 'deny' };
      }
    } catch (_) {
      // Ignore malformed URLs
    }
    return { action: 'allow' };
  });

  // Hide to system tray instead of closing
  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });
}

function createTray() {
  const iconPath = path.join(__dirname, 'favicon.ico');
  let trayIcon = nativeImage.createFromPath(iconPath);

  if (trayIcon.isEmpty()) {
    console.error('Failed to load tray icon, using fallback icon.');
    trayIcon = fallbackIcon;
  }

  tray = new Tray(trayIcon);
  tray.setToolTip('InstagramExe');

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Open InstagramExe',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        }
      }
    },
    {
      label: 'Quit',
      click: () => {
        isQuitting = true;
        app.quit();
      }
    }
  ]);

  tray.setContextMenu(contextMenu);

  tray.on('click', () => {
    if (!mainWindow) return;
    if (mainWindow.isVisible()) {
      mainWindow.hide();
    } else {
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);

  session.defaultSession.setUserAgent(DESKTOP_UA);

  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
    const allowed = ['notifications', 'media'];
    callback(allowed.includes(permission));
  });

  createWindow();
  createTray();
});

app.on('before-quit', () => {
  isQuitting = true;
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' && isQuitting) {
    app.quit();
  }
});