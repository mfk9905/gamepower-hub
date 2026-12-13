#![cfg_attr(target_os = "windows", windows_subsystem = "windows")]

use rust_embed::RustEmbed;
use std::io::{Read, Write};
use std::net::TcpStream;
use std::process::Command;
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::Arc;
use std::time::{Duration, SystemTime, UNIX_EPOCH};
use tiny_http::{Header, Method, Request, Response, Server, StatusCode};

const PREFERRED_PORT: u16 = 18765;
const APP_VERSION: &str = env!("CARGO_PKG_VERSION");

const UDEV_RULES_PATH: &str = "/etc/udev/rules.d/50-gamepower-hub.rules";
const UDEV_RULES_CONTENT: &str = "\
KERNEL==\"hidraw*\", SUBSYSTEM==\"hidraw\", ATTRS{idVendor}==\"249a\", ATTRS{idProduct}==\"5c2f\", TAG+=\"uaccess\"\n\
KERNEL==\"hidraw*\", SUBSYSTEM==\"hidraw\", ATTRS{idVendor}==\"248a\", ATTRS{idProduct}==\"5c2f\", TAG+=\"uaccess\"\n\
KERNEL==\"hidraw*\", SUBSYSTEM==\"hidraw\", ATTRS{idVendor}==\"248a\", ATTRS{idProduct}==\"5c2e\", TAG+=\"uaccess\"\n\
KERNEL==\"hidraw*\", SUBSYSTEM==\"hidraw\", ATTRS{idVendor}==\"248a\", ATTRS{idProduct}==\"5d2e\", TAG+=\"uaccess\"\n\
KERNEL==\"hidraw*\", SUBSYSTEM==\"hidraw\", ATTRS{idVendor}==\"248a\", ATTRS{idProduct}==\"5e2e\", TAG+=\"uaccess\"\n\
KERNEL==\"hidraw*\", SUBSYSTEM==\"hidraw\", ATTRS{idVendor}==\"32c2\", ATTRS{idProduct}==\"0015\", TAG+=\"uaccess\"\n";

#[derive(RustEmbed)]
#[folder = "../dist"]
struct Assets;

fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

fn current_os() -> &'static str {
    if cfg!(target_os = "windows") {
        "windows"
    } else if cfg!(target_os = "macos") {
        "macos"
    } else {
        "linux"
    }
}

fn is_udev_installed() -> bool {
    if cfg!(not(target_os = "linux")) {
        return true;
    }
    match std::fs::read_to_string(UDEV_RULES_PATH) {
        Ok(content) => {
            content.contains("249a")
                && content.contains("248a")
                && content.contains("5c2f")
                && content.contains("32c2")
                && content.contains("\"248a\", ATTRS{idProduct}==\"5c2f\"")
        }
        Err(_) => false,
    }
}

fn check_existing_instance(port: u16) -> bool {
    let addr = match format!("127.0.0.1:{port}").parse() {
        Ok(a) => a,
        Err(_) => return false,
    };
    let mut stream = match TcpStream::connect_timeout(&addr, Duration::from_millis(200)) {
        Ok(s) => s,
        Err(_) => return false,
    };
    let _ = stream.set_read_timeout(Some(Duration::from_millis(300)));
    let _ = stream.set_write_timeout(Some(Duration::from_millis(300)));
    let req = format!(
        "GET /api/launcher/info HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nConnection: close\r\n\r\n"
    );
    if stream.write_all(req.as_bytes()).is_err() {
        return false;
    }
    let mut buf = String::new();
    let _ = stream.read_to_string(&mut buf);
    buf.contains("\"gamepower-hub\"")
}

fn open_app_window(url: &str) {
    let app_arg = format!("--app={url}");

    #[cfg(target_os = "linux")]
    {
        let browsers = [
            "google-chrome",
            "google-chrome-stable",
            "brave-browser",
            "chromium",
            "chromium-browser",
            "microsoft-edge",
            "vivaldi",
        ];
        for bin in browsers {
            if Command::new(bin).arg(&app_arg).spawn().is_ok() {
                return;
            }
        }
        let _ = Command::new("xdg-open").arg(url).spawn();
    }

    #[cfg(target_os = "windows")]
    {
        let mut candidates: Vec<String> = Vec::new();
        for env_key in ["ProgramFiles", "ProgramFiles(x86)", "LOCALAPPDATA"] {
            if let Ok(base) = std::env::var(env_key) {
                candidates.push(format!("{base}\\Google\\Chrome\\Application\\chrome.exe"));
                candidates.push(format!("{base}\\BraveSoftware\\Brave-Browser\\Application\\brave.exe"));
                candidates.push(format!("{base}\\Microsoft\\Edge\\Application\\msedge.exe"));
            }
        }
        for exe in candidates {
            if std::path::Path::new(&exe).exists() && Command::new(&exe).arg(&app_arg).spawn().is_ok() {
                return;
            }
        }
        let _ = Command::new("cmd").args(["/C", "start", "", url]).spawn();
    }

    #[cfg(target_os = "macos")]
    {
        let candidates = [
            "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
            "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
            "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
            "/Applications/Chromium.app/Contents/MacOS/Chromium",
        ];
        for app in candidates {
            if std::path::Path::new(app).exists() && Command::new(app).arg(&app_arg).spawn().is_ok() {
                return;
            }
        }
        let _ = Command::new("open").arg(url).spawn();
    }
}

fn json_escape(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    for ch in input.chars() {
        match ch {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            _ => out.push(ch),
        }
    }
    out
}

fn install_udev_linux() -> Result<(), String> {
    #[cfg(target_os = "linux")]
    {
        let tmp_path = format!("/tmp/50-gamepower-hub-{}.rules", std::process::id());
        std::fs::write(&tmp_path, UDEV_RULES_CONTENT)
            .map_err(|e| format!("Geçici dosya yazılamadı: {e}"))?;

        let script = format!(
            "install -m 0644 '{tmp_path}' '{UDEV_RULES_PATH}' && udevadm control --reload-rules && udevadm trigger && rm -f '{tmp_path}'"
        );
        let output = Command::new("pkexec")
            .args(["/bin/sh", "-c", &script])
            .output()
            .map_err(|e| {
                let _ = std::fs::remove_file(&tmp_path);
                format!("pkexec başlatılamadı: {e}")
            })?;

        let _ = std::fs::remove_file(&tmp_path);
        if output.status.success() {
            Ok(())
        } else {
            let stderr = String::from_utf8_lossy(&output.stderr).trim().to_string();
            if stderr.is_empty() {
                Err("Yetkilendirme iptal edildi.".to_string())
            } else {
                Err(stderr)
            }
        }
    }
    #[cfg(not(target_os = "linux"))]
    {
        Ok(())
    }
}

fn header(name: &str, value: &str) -> Header {
    Header::from_bytes(name.as_bytes(), value.as_bytes()).expect("valid header")
}

fn respond_json(req: Request, status: u16, body: String) {
    let res = Response::from_string(body)
        .with_status_code(StatusCode(status))
        .with_header(header("Content-Type", "application/json; charset=utf-8"))
        .with_header(header("Cache-Control", "no-store"));
    let _ = req.respond(res);
}

fn respond_empty(req: Request, status: u16) {
    let res = Response::empty(StatusCode(status)).with_header(header("Cache-Control", "no-store"));
    let _ = req.respond(res);
}

fn serve_asset(req: Request, raw_url: &str) {
    let path_only = raw_url.split('?').next().unwrap_or("/");
    let trimmed = path_only.trim_start_matches('/');
    let key = if trimmed.is_empty() { "index.html" } else { trimmed };

    let (asset_key, file) = match Assets::get(key) {
        Some(f) => (key, f),
        None => match Assets::get("index.html") {
            Some(f) => ("index.html", f),
            None => {
                let _ = req.respond(Response::from_string("Not Found").with_status_code(404));
                return;
            }
        },
    };

    let mime = mime_guess::from_path(asset_key).first_or_octet_stream();
    let cache = if asset_key == "index.html" || asset_key == "sw.js" {
        "no-cache"
    } else {
        "public, max-age=3600"
    };

    let res = Response::from_data(file.data.into_owned())
        .with_status_code(200)
        .with_header(header("Content-Type", mime.as_ref()))
        .with_header(header("Cache-Control", cache));
    let _ = req.respond(res);
}

fn main() {
    let no_browser = std::env::args().any(|a| a == "--no-browser");

    if !no_browser && check_existing_instance(PREFERRED_PORT) {
        let url = format!("http://127.0.0.1:{PREFERRED_PORT}");
        open_app_window(&url);
        return;
    }

    let server = match Server::http(format!("127.0.0.1:{PREFERRED_PORT}")) {
        Ok(s) => s,
        Err(_) => Server::http("127.0.0.1:0").expect("failed to bind local HTTP port"),
    };
    let server = Arc::new(server);
    let port = server
        .server_addr()
        .to_ip()
        .map(|a| a.port())
        .unwrap_or(PREFERRED_PORT);
    let url = format!("http://127.0.0.1:{port}");

    let start_ms = now_ms();
    let last_ping = Arc::new(AtomicU64::new(start_ms));
    let had_client = Arc::new(AtomicBool::new(false));
    let bye_at = Arc::new(AtomicU64::new(0));
    let shutdown = Arc::new(AtomicBool::new(false));

    // Watchdog for automatic clean shutdown when browser window closes
    {
        let server = Arc::clone(&server);
        let last_ping = Arc::clone(&last_ping);
        let had_client = Arc::clone(&had_client);
        let bye_at = Arc::clone(&bye_at);
        let shutdown = Arc::clone(&shutdown);
        std::thread::spawn(move || loop {
            std::thread::sleep(Duration::from_millis(500));
            let now = now_ms();
            let active = had_client.load(Ordering::Relaxed);
            if !active {
                if now.saturating_sub(start_ms) >= 20_000 {
                    shutdown.store(true, Ordering::Relaxed);
                    server.unblock();
                    break;
                }
                continue;
            }

            let bye = bye_at.load(Ordering::Relaxed);
            if bye > 0 && now.saturating_sub(bye) >= 2_500 {
                shutdown.store(true, Ordering::Relaxed);
                server.unblock();
                break;
            }

            let last = last_ping.load(Ordering::Relaxed);
            if now.saturating_sub(last) >= 10_000 {
                shutdown.store(true, Ordering::Relaxed);
                server.unblock();
                break;
            }
        });
    }

    if !no_browser {
        open_app_window(&url);
    }

    for req in server.incoming_requests() {
        if shutdown.load(Ordering::Relaxed) {
            break;
        }

        let method = req.method().clone();
        let raw_url = req.url().to_string();
        let path = raw_url.split('?').next().unwrap_or("/");

        match (method, path) {
            (Method::Get, "/api/launcher/info") => {
                let body = format!(
                    "{{\"app\":\"gamepower-hub\",\"local\":true,\"os\":\"{}\",\"udevInstalled\":{},\"version\":\"{}\"}}",
                    current_os(),
                    is_udev_installed(),
                    APP_VERSION
                );
                respond_json(req, 200, body);
            }
            (Method::Post, "/api/launcher/ping") => {
                had_client.store(true, Ordering::Relaxed);
                last_ping.store(now_ms(), Ordering::Relaxed);
                bye_at.store(0, Ordering::Relaxed);
                respond_empty(req, 204);
            }
            (Method::Post, "/api/launcher/bye") => {
                had_client.store(true, Ordering::Relaxed);
                bye_at.store(now_ms(), Ordering::Relaxed);
                respond_empty(req, 204);
            }
            (Method::Post, "/api/launcher/install-udev") => match install_udev_linux() {
                Ok(()) => respond_json(req, 200, "{\"ok\":true}".to_string()),
                Err(err) => {
                    let body = format!("{{\"ok\":false,\"error\":\"{}\"}}", json_escape(&err));
                    respond_json(req, 200, body);
                }
            },
            (Method::Get | Method::Head, _) => serve_asset(req, &raw_url),
            _ => respond_empty(req, 405),
        }

        if shutdown.load(Ordering::Relaxed) {
            break;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn embeds_frontend_index_html() {
        assert!(
            Assets::get("index.html").is_some(),
            "dist/index.html must be embedded in the launcher binary"
        );
    }

    #[test]
    fn udev_rules_cover_all_devices() {
        for needle in [
            "249a",
            "5c2f",
            "248a",
            "\"248a\", ATTRS{idProduct}==\"5c2f\"",
            "5c2e",
            "5d2e",
            "5e2e",
            "32c2",
            "0015",
        ] {
            assert!(
                UDEV_RULES_CONTENT.contains(needle),
                "missing {needle} in UDEV_RULES_CONTENT"
            );
        }
    }
}
