package edu.uce.skillcheck.mobile;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "SkillCheckNativeOAuth")
public class SkillCheckNativeOAuth extends Plugin {
    // Plugin calls and callback delivery mutate this slot only on the main looper.
    private static final Handler MAIN = new Handler(Looper.getMainLooper());
    private static Pending pending;

    private static final class Pending {
        private final SkillCheckNativeOAuth owner;
        private final PluginCall call;
        private final NativeOAuthRequest request;
        private final Runnable expiry;

        private Pending(SkillCheckNativeOAuth owner, PluginCall call, NativeOAuthRequest request) {
            this.owner = owner;
            this.call = call;
            this.request = request;
            this.expiry = () -> fail(this, "OAuth browser request expired.", "OAUTH_TIMEOUT");
        }
    }

    @PluginMethod
    public void prepare(PluginCall call) {
        if (BuildConfig.SKILLCHECK_OIDC_ISSUER.isEmpty() || BuildConfig.SKILLCHECK_OIDC_CLIENT_ID.isEmpty()) {
            call.reject("OAuth is unavailable.", "OAUTH_UNAVAILABLE");
            return;
        }
        call.resolve(new JSObject().put("redirectUri", NativeOAuthRequest.REDIRECT_URI));
    }

    @PluginMethod
    public void authorize(PluginCall call) {
        String url = call.getString("url");
        String state = call.getString("state");
        MAIN.post(() -> {
            if (getActivity() == null || getActivity().isFinishing() || getActivity().isDestroyed()) {
                call.reject("OAuth is unavailable.", "OAUTH_UNAVAILABLE");
                return;
            }
            if (pending != null) {
                call.reject("An OAuth browser request is already in progress.", "OAUTH_BUSY");
                return;
            }
            NativeOAuthRequest request = NativeOAuthRequest.parse(
                    url, state, BuildConfig.SKILLCHECK_OIDC_ISSUER, BuildConfig.SKILLCHECK_OIDC_CLIENT_ID,
                    SystemClock.elapsedRealtime());
            if (request == null) {
                call.reject("Invalid OAuth browser request.", "OAUTH_INVALID");
                return;
            }
            Pending transaction = new Pending(this, call, request);
            pending = transaction;
            MAIN.postDelayed(transaction.expiry, NativeOAuthRequest.TIMEOUT_MS);
            try {
                openBrowser(url);
            } catch (ActivityNotFoundException | SecurityException exception) {
                fail(transaction, "Could not open the system browser.", "OAUTH_BROWSER");
            }
        });
    }

    @PluginMethod
    public void cancel(PluginCall call) {
        MAIN.post(() -> {
            cancelPending();
            call.resolve();
        });
    }

    @PluginMethod
    public void openLogout(PluginCall call) {
        String url = call.getString("url");
        MAIN.post(() -> {
            if (!NativeOAuthRequest.isSafeLogout(
                    url, BuildConfig.SKILLCHECK_OIDC_ISSUER, BuildConfig.SKILLCHECK_OIDC_CLIENT_ID)) {
                call.reject("Invalid OAuth logout request.", "OAUTH_INVALID");
                return;
            }
            if (getActivity() == null || getActivity().isFinishing() || getActivity().isDestroyed()) {
                call.reject("OAuth is unavailable.", "OAUTH_UNAVAILABLE");
                return;
            }
            try {
                openBrowser(url);
                call.resolve();
            } catch (ActivityNotFoundException | SecurityException exception) {
                call.reject("Could not open the system browser.", "OAUTH_BROWSER");
            }
        });
    }

    static boolean deliverCallback(String url) {
        Pending transaction = pending;
        if (transaction == null || !transaction.request.consume(url, SystemClock.elapsedRealtime())) {
            return false;
        }
        release(transaction);
        transaction.call.resolve(new JSObject().put("url", url));
        return true;
    }

    @Override
    protected void handleOnDestroy() {
        cancelPending();
    }

    private void cancelPending() {
        if (pending != null && pending.owner == this) {
            fail(pending, "OAuth browser request cancelled.", "OAUTH_CANCELLED");
        }
    }

    private void openBrowser(String url) {
        Intent browser = Intent.makeMainSelectorActivity(Intent.ACTION_MAIN, Intent.CATEGORY_APP_BROWSER);
        browser.setAction(Intent.ACTION_VIEW);
        browser.setData(Uri.parse(url));
        getActivity().startActivity(browser);
    }

    private static void fail(Pending transaction, String message, String code) {
        if (pending == transaction) {
            release(transaction);
            transaction.call.reject(message, code);
        }
    }

    private static void release(Pending transaction) {
        pending = null;
        transaction.request.cancel();
        MAIN.removeCallbacks(transaction.expiry);
    }
}
