use serde_json::{json, Value};
use std::{
    collections::HashMap,
    io::{self, Read, Write},
    net::{Ipv4Addr, TcpListener, TcpStream},
    sync::{
        atomic::{AtomicBool, Ordering},
        mpsc, Arc, Mutex,
    },
    thread,
    time::{Duration, Instant},
};
use tauri::{State, Url, WebviewWindow};

const CALLBACK_PATH: &str = "/oauth/callback";
const EXPIRY: Duration = Duration::from_secs(300);
const MAX_REQUEST_BYTES: usize = 8192;
const MAX_BROWSER_URL_BYTES: usize = 4096;
const CANCELLED: &str = "Authentication was cancelled.";
const EXPIRED: &str = "The authentication request expired.";
const INVALID: &str = "Invalid native authentication request.";
const UNAVAILABLE: &str = "Native authentication is unavailable.";

#[derive(Default)]
pub struct NativeOAuth {
    pending: Mutex<Option<Attempt>>,
}

struct Attempt {
    port: u16,
    expires: Instant,
    cancelled: Arc<AtomicBool>,
    start: Option<mpsc::SyncSender<Authorization>>,
}

struct Authorization {
    expected_state: String,
    issuer: String,
    reply: mpsc::SyncSender<Result<String, &'static str>>,
}

struct Provider {
    issuer: Url,
    client_id: String,
}

impl Provider {
    fn configured() -> Result<Self, &'static str> {
        Self::new(
            option_env!("SKILLCHECK_NATIVE_OIDC_AUTHORITY").unwrap_or_default(),
            option_env!("SKILLCHECK_NATIVE_OIDC_CLIENT_ID").unwrap_or_default(),
            option_env!("SKILLCHECK_NATIVE_OIDC_ENV") == Some("DEV"),
        )
    }

    fn new(issuer: &str, client_id: &str, allow_http: bool) -> Result<Self, &'static str> {
        let configured = issuer;
        let issuer = Url::parse(configured).map_err(|_| UNAVAILABLE)?;
        let local_http = allow_http
            && issuer.scheme() == "http"
            && matches!(issuer.host_str(), Some("127.0.0.1" | "localhost" | "[::1]"));
        if (issuer.scheme() != "https" && !local_http)
            || issuer.host().is_none()
            || !issuer.username().is_empty()
            || issuer.password().is_some()
            || issuer.query().is_some()
            || issuer.fragment().is_some()
            || issuer.as_str() != configured
            || !valid_realm_path(issuer.path())
            || client_id.is_empty()
            || client_id.len() > 200
            || client_id.chars().any(char::is_whitespace)
        {
            return Err(UNAVAILABLE);
        }
        Ok(Self { issuer, client_id: client_id.to_owned() })
    }

    fn endpoint(&self, value: &str, name: &str) -> Result<Url, &'static str> {
        if value.len() > MAX_BROWSER_URL_BYTES || value.chars().any(char::is_control) {
            return Err(INVALID);
        }
        let url = Url::parse(value).map_err(|_| INVALID)?;
        let expected_path = format!("{}/protocol/openid-connect/{name}", self.issuer.path());
        if url.origin() != self.issuer.origin()
            || url.path() != expected_path
            || !url.username().is_empty()
            || url.password().is_some()
            || url.fragment().is_some()
        {
            return Err(INVALID);
        }
        Ok(url)
    }

    fn authorize(&self, value: &str, expected_state: &str, redirect: &str) -> Result<Url, &'static str> {
        let url = self.endpoint(value, "auth")?;
        let query = query_parameters(&url).ok_or(INVALID)?;
        const SUPPORTED: &[&str] = &[
            "client_id", "redirect_uri", "state", "response_type", "response_mode", "scope",
            "code_challenge", "code_challenge_method", "nonce", "prompt", "login_hint",
        ];
        if query.keys().any(|name| !SUPPORTED.contains(&name.as_str()))
            || query.get("client_id").map(String::as_str) != Some(&self.client_id)
            || query.get("redirect_uri").map(String::as_str) != Some(redirect)
            || query.get("state").map(String::as_str) != Some(expected_state)
            || !identifier(expected_state, 16, 256)
            || query.get("response_type").map(String::as_str) != Some("code")
            || query.get("response_mode").is_some_and(|value| value != "query")
            || !query.get("scope").is_some_and(|value| value.split_ascii_whitespace().any(|scope| scope == "openid"))
            || query.get("code_challenge_method").map(String::as_str) != Some("S256")
            || !query.get("code_challenge").is_some_and(|value| identifier(value, 43, 43))
            || !query.get("nonce").is_some_and(|value| identifier(value, 16, 256))
        {
            return Err(INVALID);
        }
        Ok(url)
    }

    fn logout(&self, value: &str) -> Result<Url, &'static str> {
        let url = self.endpoint(value, "logout")?;
        let query = query_parameters(&url).ok_or(INVALID)?;
        if query.len() != 1 || query.get("client_id").map(String::as_str) != Some(&self.client_id) {
            return Err(INVALID);
        }
        Ok(url)
    }
}

fn valid_realm_path(path: &str) -> bool {
    let Some((prefix, realm)) = path.rsplit_once("/realms/") else {
        return false;
    };
    let valid_segment = |segment: &str| {
        segment.as_bytes().first().is_some_and(u8::is_ascii_alphanumeric)
            && segment.bytes().all(|ch| ch.is_ascii_alphanumeric() || b"._~-".contains(&ch))
    };
    valid_segment(realm)
        && (prefix.is_empty() || prefix.strip_prefix('/').is_some_and(|prefix| prefix.split('/').all(valid_segment)))
}

fn identifier(value: &str, minimum: usize, maximum: usize) -> bool {
    (minimum..=maximum).contains(&value.len())
        && value.bytes().all(|ch| ch.is_ascii_alphanumeric() || ch == b'-' || ch == b'_')
}

fn query_parameters(url: &Url) -> Option<HashMap<String, String>> {
    let mut parameters = HashMap::new();
    for (name, value) in url.query_pairs() {
        if parameters.insert(name.into_owned(), value.into_owned()).is_some() {
            return None;
        }
    }
    Some(parameters)
}

fn redirect_uri(port: u16) -> String {
    format!("http://127.0.0.1:{port}{CALLBACK_PATH}")
}

fn check_window(window: &WebviewWindow) -> Result<(), &'static str> {
    let url = window.url().map_err(|_| INVALID)?;
    let trusted = matches!(
        (url.scheme(), url.host_str(), url.port()),
        ("tauri", Some("localhost"), None) | ("http" | "https", Some("tauri.localhost"), None)
    );
    if window.label() != "main" || !trusted || !url.username().is_empty() || url.password().is_some() {
        return Err(INVALID);
    }
    Ok(())
}

#[tauri::command]
pub fn native_oauth_prepare(window: WebviewWindow, transport: State<'_, NativeOAuth>) -> Result<Value, &'static str> {
    check_window(&window)?;
    Provider::configured()?;
    let mut pending = transport.pending.lock().map_err(|_| UNAVAILABLE)?;
    if pending.as_ref().is_some_and(|attempt| Instant::now() < attempt.expires) {
        return Err("An authentication request is already active.");
    }
    let listener = TcpListener::bind((Ipv4Addr::LOCALHOST, 0)).map_err(|_| UNAVAILABLE)?;
    listener.set_nonblocking(true).map_err(|_| UNAVAILABLE)?;
    let port = listener.local_addr().map_err(|_| UNAVAILABLE)?.port();
    let expires = Instant::now() + EXPIRY;
    let cancelled = Arc::new(AtomicBool::new(false));
    let (start, authorization) = mpsc::sync_channel::<Authorization>(1);
    let worker_cancelled = cancelled.clone();
    thread::Builder::new()
        .name("skillcheck-oauth-loopback".to_owned())
        .spawn(move || {
            if let Ok(attempt) = authorization.recv_timeout(expires.saturating_duration_since(Instant::now())) {
                let result = receive_callback(listener, port, &attempt.expected_state, &attempt.issuer, expires, &worker_cancelled);
                let _ = attempt.reply.send(result);
            }
        })
        .map_err(|_| UNAVAILABLE)?;
    *pending = Some(Attempt { port, expires, cancelled, start: Some(start) });
    Ok(json!({ "redirectUri": redirect_uri(port) }))
}

#[tauri::command]
pub async fn native_oauth_authorize(
    window: WebviewWindow,
    transport: State<'_, NativeOAuth>,
    url: String,
    state: String,
) -> Result<Value, &'static str> {
    check_window(&window)?;
    let provider = Provider::configured()?;
    let (checked_url, expires, cancelled, start) = {
        let mut pending = transport.pending.lock().map_err(|_| UNAVAILABLE)?;
        let attempt = pending.as_mut().ok_or(INVALID)?;
        if Instant::now() >= attempt.expires {
            return Err(EXPIRED);
        }
        let url = provider.authorize(&url, &state, &redirect_uri(attempt.port))?;
        let start = attempt.start.take().ok_or(INVALID)?;
        (url, attempt.expires, attempt.cancelled.clone(), start)
    };
    let worker_cancelled = cancelled.clone();
    let issuer = provider.issuer.to_string();
    let result = tauri::async_runtime::spawn_blocking(move || {
        if worker_cancelled.load(Ordering::Acquire) {
            return Err(CANCELLED);
        }
        open_system_browser(&checked_url)?;
        let (reply, callback) = mpsc::sync_channel(1);
        start.send(Authorization { expected_state: state, issuer, reply }).map_err(|_| EXPIRED)?;
        callback
            .recv_timeout(expires.saturating_duration_since(Instant::now()))
            .map_err(|_| EXPIRED)?
    })
    .await
    .map_err(|_| UNAVAILABLE)
    .and_then(|result| result);
    let mut pending = transport.pending.lock().map_err(|_| UNAVAILABLE)?;
    if pending.as_ref().is_some_and(|attempt| Arc::ptr_eq(&attempt.cancelled, &cancelled)) {
        pending.take();
    }
    result.map(|url| json!({ "url": url }))
}

#[tauri::command]
pub fn native_oauth_cancel(window: WebviewWindow, transport: State<'_, NativeOAuth>) -> Result<(), &'static str> {
    check_window(&window)?;
    if let Some(attempt) = transport.pending.lock().map_err(|_| UNAVAILABLE)?.take() {
        attempt.cancelled.store(true, Ordering::Release);
    }
    Ok(())
}

#[tauri::command]
pub async fn native_oauth_open_logout(window: WebviewWindow, url: String) -> Result<(), &'static str> {
    check_window(&window)?;
    let url = Provider::configured()?.logout(&url)?;
    tauri::async_runtime::spawn_blocking(move || open_system_browser(&url))
        .await
        .map_err(|_| UNAVAILABLE)?
}

#[cfg(windows)]
fn open_system_browser(url: &Url) -> Result<(), &'static str> {
    use std::{os::windows::ffi::OsStrExt, ptr::null};
    use windows_sys::Win32::{
        System::Com::{CoInitializeEx, CoUninitialize, COINIT_APARTMENTTHREADED, COINIT_DISABLE_OLE1DDE},
        UI::{Shell::ShellExecuteW, WindowsAndMessaging::SW_SHOWNORMAL},
    };

    let target = std::ffi::OsStr::new(url.as_str())
        .encode_wide()
        .chain(std::iter::once(0))
        .collect::<Vec<_>>();
    let verb = [b'o' as u16, b'p' as u16, b'e' as u16, b'n' as u16, 0];
    // Run on a blocking worker thread. Shell delegates the verified HTTP(S) URL to its registered
    // handler. It is never passed to a command shell or written to the application's logs.
    unsafe {
        let initialized = CoInitializeEx(null(), COINIT_APARTMENTTHREADED as u32 | COINIT_DISABLE_OLE1DDE as u32);
        if initialized < 0 {
            return Err("Could not prepare the system browser.");
        }
        let result = ShellExecuteW(
            std::ptr::null_mut(),
            verb.as_ptr(),
            target.as_ptr(),
            null(),
            null(),
            SW_SHOWNORMAL,
        );
        CoUninitialize();
        if result as isize <= 32 {
            return Err("Could not open the system browser.");
        }
    }
    Ok(())
}

#[cfg(not(windows))]
fn open_system_browser(_: &Url) -> Result<(), &'static str> {
    Err(UNAVAILABLE)
}

fn receive_callback(
    listener: TcpListener,
    port: u16,
    state: &str,
    issuer: &str,
    expires: Instant,
    cancelled: &AtomicBool,
) -> Result<String, &'static str> {
    while Instant::now() < expires && !cancelled.load(Ordering::Acquire) {
        match listener.accept() {
            Ok((mut stream, peer)) if peer.ip().is_loopback() => {
                let result = read_request(&mut stream, expires, cancelled)
                    .and_then(|request| parse_callback(&request, port, state, issuer));
                let complete = Instant::now() < expires && !cancelled.load(Ordering::Acquire);
                if complete {
                    let _ = reply_to_browser(&mut stream, result.is_some());
                    if let Some(callback) = result {
                        return Ok(callback);
                    }
                }
            }
            Ok(_) => {}
            Err(error) if error.kind() == io::ErrorKind::WouldBlock => thread::sleep(Duration::from_millis(30)),
            Err(_) => return Err(UNAVAILABLE),
        }
    }
    Err(if cancelled.load(Ordering::Acquire) { CANCELLED } else { EXPIRED })
}

fn read_request(stream: &mut TcpStream, expires: Instant, cancelled: &AtomicBool) -> Option<Vec<u8>> {
    stream.set_read_timeout(Some(Duration::from_millis(200))).ok()?;
    let deadline = expires.min(Instant::now() + Duration::from_millis(600));
    let mut request = Vec::new();
    let mut buffer = [0_u8; 1024];
    while Instant::now() < deadline && !cancelled.load(Ordering::Acquire) {
        let read = stream.read(&mut buffer).ok()?;
        if read == 0 || request.len() + read > MAX_REQUEST_BYTES {
            return None;
        }
        request.extend_from_slice(&buffer[..read]);
        if request.windows(4).any(|bytes| bytes == b"\r\n\r\n") {
            return Some(request);
        }
    }
    None
}

fn parse_callback(request: &[u8], port: u16, expected_state: &str, issuer: &str) -> Option<String> {
    let request = std::str::from_utf8(request).ok()?;
    let (headers, body) = request.split_once("\r\n\r\n")?;
    if !body.is_empty() {
        return None;
    }
    let mut headers = headers.split("\r\n");
    let mut request_line = headers.next()?.split(' ');
    if request_line.next()? != "GET" {
        return None;
    }
    let target = request_line.next()?;
    if request_line.next()? != "HTTP/1.1" || request_line.next().is_some()
        || target.contains('#') || target.contains('\\')
        || target.chars().any(char::is_control)
    {
        return None;
    }
    let (path, query) = target.split_once('?')?;
    if path != CALLBACK_PATH || query.is_empty() {
        return None;
    }
    let mut host = None;
    for header in headers {
        let (name, value) = header.split_once(':')?;
        if name.eq_ignore_ascii_case("host") && host.replace(value.trim()).is_some() {
            return None;
        }
        if name.eq_ignore_ascii_case("content-length") || name.eq_ignore_ascii_case("transfer-encoding") {
            return None;
        }
    }
    if host != Some(&format!("127.0.0.1:{port}")) {
        return None;
    }
    let callback = format!("{}?{query}", redirect_uri(port));
    let query = query_parameters(&Url::parse(&callback).ok()?)?;
    let code = query.get("code").is_some_and(|value| !value.is_empty());
    let error = query.get("error").is_some_and(|value| !value.is_empty());
    const SUPPORTED: &[&str] = &["state", "session_state", "iss", "code", "error", "error_description", "error_uri"];
    if query.get("state").map(String::as_str) != Some(expected_state)
        || query.get("iss").map(String::as_str) != Some(issuer)
        || code == error
        || query.keys().any(|name| !SUPPORTED.contains(&name.as_str()))
        || (code && ["error", "error_description", "error_uri"].iter().any(|name| query.contains_key(*name)))
        || (error && query.contains_key("code"))
    {
        return None;
    }
    Some(callback)
}

fn reply_to_browser(stream: &mut TcpStream, received: bool) -> io::Result<()> {
    stream.set_write_timeout(Some(Duration::from_millis(200)))?;
    let (status, body) = if received {
        ("200 OK", "Authentication response received. Return to the SkillCheck window.")
    } else {
        ("400 Bad Request", "This authentication response could not be accepted.")
    };
    write!(
        stream,
        "HTTP/1.1 {status}\r\nContent-Type: text/plain; charset=utf-8\r\nCache-Control: no-store\r\nReferrer-Policy: no-referrer\r\nX-Content-Type-Options: nosniff\r\nContent-Security-Policy: default-src 'none'; frame-ancestors 'none'; base-uri 'none'\r\nConnection: close\r\nContent-Length: {}\r\n\r\n{body}",
        body.len()
    )
}

#[cfg(test)]
#[path = "native_oauth_tests.rs"]
mod tests;
