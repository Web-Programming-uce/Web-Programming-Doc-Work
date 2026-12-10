import { ApiClientError, NetworkError, TimeoutError, getSessionSignal, getSessionToken, protectedApiUrl } from "./http";

export async function uploadWithProgress<T>(
  path: string, body: FormData, requestSignal: AbortSignal, onProgress: (progress: number) => void,
): Promise<T> {
  const session = getSessionSignal();
  const signal = session ? AbortSignal.any([requestSignal, session]) : requestSignal;
  const url = protectedApiUrl(path);
  signal.throwIfAborted();
  const token = await getSessionToken();
  signal.throwIfAborted();
  if (!token) throw new ApiClientError(401, "Authentication required");
  return new Promise<T>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const abort = () => xhr.abort();
    xhr.open("PUT", url);
    xhr.timeout = 30_000;
    xhr.responseType = "json";
    xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) onProgress(Math.round(100 * event.loaded / event.total));
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve(xhr.response as T);
      else reject(new ApiClientError(xhr.status, `HTTP ${xhr.status}`));
    };
    xhr.onerror = () => reject(new NetworkError());
    xhr.ontimeout = () => reject(new TimeoutError());
    xhr.onabort = () => reject(signal.reason ?? new DOMException("Upload cancelled", "AbortError"));
    xhr.onloadend = () => signal.removeEventListener("abort", abort);
    signal.addEventListener("abort", abort, { once: true });
    try {
      xhr.send(body);
    } catch (error) {
      signal.removeEventListener("abort", abort);
      reject(error);
    }
  });
}
