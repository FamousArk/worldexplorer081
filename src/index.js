const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

let mainWindow;

function clearAllItems() {
    if (mainWindow) {
        mainWindow.webContents.send("item:clear"); 
    }
}

function createMainWindow() {
    mainWindow = new BrowserWindow({
        title: 'Global Itinerary Planner',
        width: 1000,
        height: 700,
        minWidth: 800,
        minHeight: 600,
        // Remove the menu bar
        autoHideMenuBar: true,
        // Optional: Remove window frame for even cleaner look (uncomment if desired)
        // frame: false,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        }
    });

    mainWindow.loadFile(path.join(__dirname, 'index.html'));

    // Optional: Uncomment to completely remove menu
    // mainWindow.setMenu(null);

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

app.whenReady().then(() => {
    createMainWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createMainWindow();
        }
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

// Keep the IPC handler for clearing items
ipcMain.on("item:clear", () => {
    clearAllItems();
});