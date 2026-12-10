use super::*;
use std::net::TcpStream;

const IDP: &str = "https://identity.example.test/realms/skillcheck";
const CLIENT: &str = "skillcheck-windows";
const STATE: &str = "a39f1c842f8d380bdf4d9b7cb88b0e5d";

fn authorization_request() -> Url {
    let mut url = Url::parse(&format!("{IDP}/protocol/openid-connect/auth")).unwrap();
    url.query_pairs_mut().extend_pairs([
        ("client_id", CLIENT),
        ("redirect_uri", "http://127.0.0.1:4900/oauth/callback"),
        ("state", STATE),
        ("response_type", "code"),
        ("code_challenge_method", "S256"),
        ("code_challenge", "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"),
        ("nonce", "a64c3c5aa21e45478a233b488a163d15"),
        ("scope", "openid profile email"),
    ]);
    url
}

#[test]
fn opens_only_the_registered_code_flow() {
    let provider = Provider::new(IDP, CLIENT, false).unwrap();
    let url = authorization_request();
    let redirect = "http://127.0.0.1:4900/oauth/callback";
    assert!(provider.authorize(url.as_str(), STATE, redirect).is_ok());
    assert!(provider.authorize(url.as_str(), STATE, "http://127.0.0.1:4901/oauth/callback").is_err());
    let foreign = url.as_str().replace("identity.example.test", "untrusted.example.test");
    assert!(provider.authorize(&foreign, STATE, redirect).is_err());
    let mut duplicated = url.clone();
    duplicated.query_pairs_mut().append_pair("state", STATE);
    assert!(provider.authorize(duplicated.as_str(), STATE, redirect).is_err());
    let mut override_request = url.clone();
    override_request.query_pairs_mut().append_pair("request_uri", "urn:external");
    assert!(provider.authorize(override_request.as_str(), STATE, redirect).is_err());
    let mut without_nonce = url.clone();
    let query = without_nonce.query_pairs().find(|(key, _)| key == "nonce").unwrap().1.into_owned();
    without_nonce.set_query(Some(&url.query().unwrap().replace(&format!("&nonce={query}"), "")));
    assert!(provider.authorize(without_nonce.as_str(), STATE, redirect).is_err());
}

#[test]
fn provider_logout_never_opens_a_token_bearing_url() {
    let provider = Provider::new(IDP, CLIENT, false).unwrap();
    let logout = format!("{IDP}/protocol/openid-connect/logout?client_id={CLIENT}");
    assert!(provider.logout(&logout).is_ok());
    assert!(provider.logout(&format!("{logout}&id_token_hint=secret")).is_err());
}

#[test]
fn accepts_approved_keycloak_context_paths_without_normalizing_dot_segments() {
    let issuer = "https://identity.example.test/auth/realms/skillcheck";
    let provider = Provider::new(issuer, CLIENT, false).unwrap();
    assert!(provider.logout(&format!("{issuer}/protocol/openid-connect/logout?client_id={CLIENT}")).is_ok());
    assert!(Provider::new("https://identity.example.test/auth/../realms/skillcheck", CLIENT, false).is_err());
}

#[test]
fn local_http_issuer_is_development_only() {
    assert!(Provider::new("http://127.0.0.1:8180/realms/skillcheck", CLIENT, true).is_ok());
    assert!(Provider::new("http://127.0.0.1:8180/realms/skillcheck", CLIENT, false).is_err());
    assert!(Provider::new("http://foreign.example.test/realms/skillcheck", CLIENT, true).is_err());
}

#[test]
fn loopback_accepts_only_the_first_valid_callback() {
    let listener = TcpListener::bind((Ipv4Addr::LOCALHOST, 0)).unwrap();
    listener.set_nonblocking(true).unwrap();
    let address = listener.local_addr().unwrap();
    let (send, receive) = mpsc::sync_channel(1);
    let cancelled = Arc::new(AtomicBool::new(false));
    let worker = std::thread::spawn({
        let cancelled = cancelled.clone();
        move || send.send(receive_callback(listener, address.port(), STATE, IDP, Instant::now() + Duration::from_secs(3), &cancelled)).unwrap()
    });
    let send_request = |path: &str, host: &str| {
        let mut connection = TcpStream::connect(address).unwrap();
        connection.set_read_timeout(Some(Duration::from_secs(2))).unwrap();
        write!(connection, "GET {path} HTTP/1.1\r\nHost: {host}\r\n\r\n").unwrap();
        let mut response = String::new();
        connection.read_to_string(&mut response).unwrap();
        response
    };
    let host = address.to_string();
    let incorrect = send_request(&format!("/oauth/callback?code=invalid&state=wrong&iss={IDP}"), &host);
    assert!(incorrect.starts_with("HTTP/1.1 400"));
    let foreign_host = send_request(&format!("/oauth/callback?code=invalid&state={STATE}&iss={IDP}"), "untrusted.test");
    assert!(foreign_host.starts_with("HTTP/1.1 400"));
    let duplicate_state = send_request(&format!("/oauth/callback?code=invalid&state={STATE}&state={STATE}&iss={IDP}"), &host);
    assert!(duplicate_state.starts_with("HTTP/1.1 400"));
    let missing_issuer = send_request(&format!("/oauth/callback?code=invalid&state={STATE}"), &host);
    assert!(missing_issuer.starts_with("HTTP/1.1 400"));
    let wrong_issuer = send_request(&format!("/oauth/callback?code=invalid&state={STATE}&iss=https://untrusted.test"), &host);
    assert!(wrong_issuer.starts_with("HTTP/1.1 400"));
    let unknown_parameter = send_request(&format!("/oauth/callback?code=invalid&state={STATE}&iss={IDP}&extra=1"), &host);
    assert!(unknown_parameter.starts_with("HTTP/1.1 400"));
    let accepted = send_request(&format!("/oauth/callback?code=single-use&state={STATE}&iss={IDP}"), &host);
    assert!(accepted.starts_with("HTTP/1.1 200"));
    assert!(!accepted.contains("single-use"));
    assert_eq!(receive.recv().unwrap().unwrap(), format!("http://{host}/oauth/callback?code=single-use&state={STATE}&iss={IDP}"));
    worker.join().unwrap();
    assert!(TcpStream::connect(address).is_err());
}

#[test]
fn listener_accepts_valid_provider_cancellation() {
    let uri = format!("http://127.0.0.1:4900/oauth/callback?error=access_denied&state={STATE}&iss={IDP}");
    let request = format!("GET /oauth/callback?error=access_denied&state={STATE}&iss={IDP} HTTP/1.1\r\nHost: 127.0.0.1:4900\r\n\r\n");
    assert_eq!(parse_callback(request.as_bytes(), 4900, STATE, IDP).unwrap(), uri);
}

#[test]
fn listener_respects_cancelled_and_expired_attempts() {
    let listener = || {
        let listener = TcpListener::bind((Ipv4Addr::LOCALHOST, 0)).unwrap();
        listener.set_nonblocking(true).unwrap();
        listener
    };
    for (cancelled, expires, error) in [
        (true, Instant::now() + Duration::from_secs(3), CANCELLED),
        (false, Instant::now(), EXPIRED),
    ] {
        assert_eq!(receive_callback(listener(), 4900, STATE, IDP, expires, &AtomicBool::new(cancelled)).unwrap_err(), error);
    }
}
