use serde::Serialize;
use tauri::{
    plugin::{Builder, TauriPlugin},
    Error, Runtime, WebviewWindow,
};

mod windows_snap;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PlatformInfo {
    pub os: &'static str,
    pub traffic_light_left_inset: f64,
    pub native_controls_on_left: bool,
    pub snap_layout_enabled: bool,
}

#[tauri::command]
fn get_platform_info() -> PlatformInfo {
    let snap_layout_enabled = cfg!(all(target_os = "windows", feature = "snap-layout"));
    #[cfg(target_os = "macos")]
    {
        PlatformInfo {
            os: "macos",
            traffic_light_left_inset: 78.0,
            native_controls_on_left: true,
            snap_layout_enabled,
        }
    }
    #[cfg(target_os = "windows")]
    {
        PlatformInfo {
            os: "windows",
            traffic_light_left_inset: 0.0,
            native_controls_on_left: false,
            snap_layout_enabled,
        }
    }
    #[cfg(not(any(target_os = "macos", target_os = "windows")))]
    {
        PlatformInfo {
            os: "linux",
            traffic_light_left_inset: 0.0,
            native_controls_on_left: false,
            snap_layout_enabled,
        }
    }
}

pub trait WebviewWindowTitlebarExt {
    fn setup_titlebar(&self) -> Result<&Self, Error>;
}

impl<R: Runtime> WebviewWindowTitlebarExt for WebviewWindow<R> {
    fn setup_titlebar(&self) -> Result<&Self, Error> {
        #[cfg(target_os = "windows")]
        {
            self.set_decorations(false)?;
        }
        Ok(self)
    }
}

pub fn init<R: Runtime>() -> TauriPlugin<R> {
    Builder::new("titlebar")
        .invoke_handler(tauri::generate_handler![
            windows_snap::sync_maximize_overlay,
            get_platform_info
        ])
        .build()
}
