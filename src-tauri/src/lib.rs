// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod ai;

use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;

#[derive(Debug, Serialize, Deserialize)]
struct FileEntry {
    name: String,
    path: String,
    is_dir: bool,
    is_markdown: bool,
}

#[derive(Debug, Serialize, Deserialize)]
struct ProcessResponse {
    response: String,
}

// ==================== FILE SYSTEM COMMANDS ====================

#[tauri::command]
async fn select_directory(app: tauri::AppHandle) -> Result<String, String> {
    use tauri_plugin_dialog::DialogExt;
    
    let folder = app.dialog()
        .file()
        .blocking_pick_folder();
    
    folder
        .ok_or_else(|| "No directory selected".to_string())
        .map(|p| p.to_string())
}

#[tauri::command]
fn list_directory(path: String) -> Result<Vec<FileEntry>, String> {
    let dir_path = PathBuf::from(&path);
    
    if !dir_path.exists() {
        return Err("Directory does not exist".to_string());
    }

    let mut entries: Vec<FileEntry> = fs::read_dir(&dir_path)
        .map_err(|e| e.to_string())?
        .filter_map(|entry| entry.ok())
        .map(|entry| {
            let path = entry.path();
            let is_dir = path.is_dir();
            let is_markdown = path.extension()
                .and_then(|ext| ext.to_str())
                .map(|ext| ext == "md")
                .unwrap_or(false);
            
            FileEntry {
                name: entry.file_name().to_string_lossy().to_string(),
                path: path.to_string_lossy().to_string(),
                is_dir,
                is_markdown,
            }
        })
        .collect();

    entries.sort_by(|a, b| {
        match (a.is_dir, b.is_dir) {
            (true, false) => std::cmp::Ordering::Less,
            (false, true) => std::cmp::Ordering::Greater,
            _ => a.name.to_lowercase().cmp(&b.name.to_lowercase()),
        }
    });

    Ok(entries)
}

#[tauri::command]
fn read_file(path: String) -> Result<String, String> {
    fs::read_to_string(&path).map_err(|e| e.to_string())
}

#[tauri::command]
fn write_file(path: String, content: String) -> Result<bool, String> {
    fs::write(&path, content).map_err(|e| e.to_string())?;
    Ok(true)
}

// ==================== AI COMMAND ====================

#[tauri::command]
async fn process_instruction(
    instruction: String,
    document_path: Option<String>,
) -> Result<ProcessResponse, String> {
    let api_key = std::env::var("GEMINI_API_KEY")
        .map_err(|_| "GEMINI_API_KEY not set".to_string())?;

    let document_content = match document_path {
        Some(ref path) => fs::read_to_string(path).ok(),
        None => None,
    };

    let prompt = ai::context::build_prompt(
        &instruction,
        document_content.as_deref(),
    );

    println!("\n=== GEMINI REQUEST ===");
    println!("Prompt ({} chars):\n{}\n", prompt.len(), prompt);

    let client = reqwest::Client::new();
    let response = client
        .post("https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent")
        .header("Content-Type", "application/json")
        .query(&[("key", api_key)])
        .json(&serde_json::json!({
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                "temperature": 0.7,
                "maxOutputTokens": 8192
            }
        }))
        .send()
        .await
        .map_err(|e| e.to_string())?;

    let response_json: serde_json::Value = response.json().await.map_err(|e| e.to_string())?;
    
    let response_text = response_json["candidates"][0]["content"]["parts"][0]["text"]
        .as_str()
        .ok_or("No response from AI")?
        .to_string();

    println!("=== GEMINI RESPONSE ({} chars) ===\n{}\n", response_text.len(), response_text);

    Ok(ProcessResponse {
        response: response_text,
    })
}

// ==================== MAIN ====================

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let _ = dotenvy::dotenv();

    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            select_directory,
            list_directory,
            read_file,
            write_file,
            process_instruction,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
