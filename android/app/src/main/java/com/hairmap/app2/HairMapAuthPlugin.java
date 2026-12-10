package com.hairmap.app2;

import android.content.Intent;
import android.net.Uri;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "HairMapAuth")
public class HairMapAuthPlugin extends Plugin {
    @PluginMethod
    public void openOAuth(PluginCall call) {
        String value = call.getString("url");
        if (value == null) { call.reject("Missing sign-in URL"); return; }
        Uri uri = Uri.parse(value);
        if (!"https".equals(uri.getScheme()) ||
            !"ydhszuftunqqyoqppoeq.supabase.co".equals(uri.getHost()) ||
            !"/auth/v1/authorize".equals(uri.getPath()) || uri.getUserInfo() != null || uri.getPort() != -1 ||
            !"google".equals(uri.getQueryParameter("provider")) ||
            !"com.hairmap.app2://auth/callback".equals(uri.getQueryParameter("redirect_to"))) {
            call.reject("Invalid sign-in URL"); return;
        }
        try {
            getActivity().startActivity(new Intent(Intent.ACTION_VIEW, uri));
            call.resolve();
        } catch (Exception ignored) { call.reject("No browser is available for Google sign-in"); }
    }
}
