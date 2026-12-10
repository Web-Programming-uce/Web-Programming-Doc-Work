package edu.uce.skillcheck.mobile;

import android.os.Bundle;
import android.webkit.WebSettings;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(SkillCheckNativeOAuth.class);
        super.onCreate(savedInstanceState);
        if (BuildConfig.SKILLCHECK_EMULATOR_HTTP) {
            // The debug network policy permits cleartext only to 10.0.2.2.
            getBridge().getWebView().getSettings().setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        }
    }
}
