// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

#[tauri::command]
async fn search_deezer(query: String) -> Result<serde_json::Value, String> {
    let mut url = reqwest::Url::parse("https://api.deezer.com/search")
        .map_err(|error| error.to_string())?;

    url.query_pairs_mut().append_pair("q", &query);

    let response = reqwest::get(url)
        .await
        .map_err(|error| error.to_string())?;

    let data = response
        .json::<serde_json::Value>()
        .await
        .map_err(|error| error.to_string())?;

    Ok(data)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
    .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_opener::init())
    .invoke_handler(tauri::generate_handler![greet, search_deezer])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
