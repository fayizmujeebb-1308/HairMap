package com.hairmap.app2;

import com.getcapacitor.BridgeActivity;
import android.content.Intent;
import android.net.Uri;
import androidx.activity.OnBackPressedCallback;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(android.os.Bundle savedInstanceState) {
        registerPlugin(HairMapBillingPlugin.class);
        registerPlugin(HairMapAuthPlugin.class);
        registerPlugin(HairMapResultsPlugin.class);
        super.onCreate(savedInstanceState);
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (bridge != null && bridge.getWebView() != null && bridge.getWebView().canGoBack()) {
                    bridge.getWebView().goBack();
                    return;
                }
                // At the root, keep Android's normal activity Back behavior.
                setEnabled(false);
                getOnBackPressedDispatcher().onBackPressed();
                setEnabled(true);
            }
        });
        handleAuthReturn(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleAuthReturn(intent);
    }

    private void handleAuthReturn(Intent intent) {
        Uri uri = intent == null ? null : intent.getData();
        if (uri == null || !"com.hairmap.app2".equals(uri.getScheme()) ||
            !"auth".equals(uri.getHost()) || !"/callback".equals(uri.getPath()) ||
            uri.getUserInfo() != null || uri.getPort() != -1) return;
        String code = uri.getQueryParameter("code");
        Uri destination;
        if (code != null && !code.isEmpty() && code.length() <= 4096) {
            // Only an authorization code crosses the app link. PKCE's verifier
            // stays in this WebView's cookies; no tokens enter a deep-link URL.
            destination = Uri.parse("https://hair-map.vercel.app/auth/callback").buildUpon()
                .appendQueryParameter("code", code).build();
        } else {
            destination = Uri.parse("https://hair-map.vercel.app/login?error=auth_error");
        }
        final String target = destination.toString();
        intent.setData(null); // Do not replay a consumed one-time code on recreation.
        bridge.getWebView().post(() -> bridge.getWebView().loadUrl(target));
    }
}
