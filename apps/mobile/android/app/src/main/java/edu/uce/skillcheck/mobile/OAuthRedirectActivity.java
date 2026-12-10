package edu.uce.skillcheck.mobile;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;

/** Delivers an OAuth response without placing its URI in the Capacitor activity's intent. */
public class OAuthRedirectActivity extends Activity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Intent callback = getIntent();
        String url = callback != null && Intent.ACTION_VIEW.equals(callback.getAction())
                ? callback.getDataString() : null;
        setIntent(new Intent());
        if (SkillCheckNativeOAuth.deliverCallback(url)) {
            Intent app = new Intent(this, MainActivity.class);
            app.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            startActivity(app);
        }
        finish();
    }
}
