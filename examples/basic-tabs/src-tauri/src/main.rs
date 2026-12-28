#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::Manager;
use tauri_plugin_titlebar::WebviewWindowTitlebarExt;

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_titlebar::init())
        .setup(|app| {
            let window = app.get_webview_window("main").unwrap();
            window.setup_titlebar()?;
            window.show()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
