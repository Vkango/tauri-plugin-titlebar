const COMMANDS: &[&str] = &["sync_maximize_overlay", "get_platform_info"];

fn main() {
    tauri_plugin::Builder::new(COMMANDS).build();
}
