mod native_oauth;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(native_oauth::NativeOAuth::default())
        .invoke_handler(tauri::generate_handler![
            native_oauth::native_oauth_prepare,
            native_oauth::native_oauth_authorize,
            native_oauth::native_oauth_cancel,
            native_oauth::native_oauth_open_logout,
        ])
        .run(tauri::generate_context!())
        .expect("error while running the SkillCheck desktop application");
}
