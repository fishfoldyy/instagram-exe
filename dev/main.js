const { app, BrowserWindow, Tray, Menu, session, nativeImage, shell } = require('electron');
const path = require('path');

app.setName('Instagram Desktop');
app.setAppUserModelId('com.local.instagram');

let mainWindow = null;
let tray = null;
let isQuitting = false;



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

	mainWindow.loadURL('https://www.instagram.com');
	
  mainWindow.once('ready-to-show', () => {
    mainWindow.maximize();
    mainWindow.show();
  });

  // force window name
  mainWindow.on('page-title-updated', (e) => {
    e.preventDefault();
    mainWindow.setTitle('Instagram Desktop');
  });

  // open external links in your browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    const isInstagram = url.startsWith('https://www.instagram.com') || url.startsWith('https://instagram.com');
    if (!isInstagram && (url.startsWith('https://') || url.startsWith('http://'))) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  // x - hide to system tray
  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });
}

function createTray() {
	const iconPath = path.join(__dirname, 'favicon.ico');
	const fallbackIcon = nativeImage.createFromDataURL(
  	'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
	);
  tray = new Tray(iconPath).addListener('error', () => {
		console.error('Failed to load tray icon, using fallback icon.');
		tray = new Tray(fallbackIcon);
	});
  tray.setToolTip('Instagram Desktop');

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Open Instagram',
      click: () => {
        mainWindow.show();
        mainWindow.focus();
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
    if (mainWindow.isVisible()) {
      mainWindow.hide();
    } else {
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

app.whenReady().then(() => {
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