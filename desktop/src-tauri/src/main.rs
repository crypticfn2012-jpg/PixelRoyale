#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::{fs, io::Read, net::SocketAddr, path::{Component, PathBuf}, thread};
use tauri::{Manager, WebviewUrl, WebviewWindowBuilder};
use tiny_http::{Header, Response, Server};

fn content_type(path: &std::path::Path) -> String {
    mime_guess::from_path(path)
        .first_or_octet_stream()
        .essence_str()
        .to_string()
}

fn safe_file(root: &PathBuf, request_path: &str) -> Option<PathBuf> {
    let decoded = request_path.split('?').next().unwrap_or("/");
    let relative = decoded.trim_start_matches('/');
    let relative = if relative.is_empty() { "index.html" } else { relative };
    let candidate = std::path::Path::new(relative);
    if candidate.components().any(|part| !matches!(part, Component::Normal(_))) {
        return None;
    }
    let mut path = root.join(candidate);
    if path.is_dir() {
        path.push("index.html");
    }
    path.starts_with(root).then_some(path)
}

fn start_local_game_server(game_dir: PathBuf) -> Result<SocketAddr, String> {
    if !game_dir.join("index.html").is_file() {
        return Err(format!("Bundled game files are missing: {}", game_dir.display()));
    }
    let server = Server::http("127.0.0.1:0").map_err(|e| e.to_string())?;
    let address = server.server_addr().to_ip().ok_or("Could not determine local game server address")?;
    thread::spawn(move || {
        for request in server.incoming_requests() {
            let Some(path) = safe_file(&game_dir, request.url()) else {
                let _ = request.respond(Response::from_string("Forbidden").with_status_code(403));
                continue;
            };
            let mut bytes = Vec::new();
            match fs::File::open(&path).and_then(|mut file| file.read_to_end(&mut bytes)) {
                Ok(_) => {
                    let mime = content_type(&path);
                    let header = Header::from_bytes("Content-Type", mime).expect("valid MIME header");
                    let response = Response::from_data(bytes)
                        .with_header(header)
                        .with_header(Header::from_bytes("Cache-Control", "no-cache").unwrap());
                    let _ = request.respond(response);
                }
                Err(_) => {
                    let _ = request.respond(Response::from_string("Not found").with_status_code(404));
                }
            }
        }
    });
    Ok(address)
}

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            let resource_dir = app.path().resource_dir()?;
            let game_dir = resource_dir.join("game");
            let address = start_local_game_server(game_dir)
                .map_err(std::io::Error::other)?;
            let url = format!("http://{}:{}/?desktop=1", address.ip(), address.port());
            let parsed = url.parse().map_err(std::io::Error::other)?;
            WebviewWindowBuilder::new(app, "main", WebviewUrl::External(parsed))
                .title("PixelRoyale")
                .inner_size(1440.0, 900.0)
                .min_inner_size(800.0, 450.0)
                .resizable(true)
                .build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running PixelRoyale");
}
