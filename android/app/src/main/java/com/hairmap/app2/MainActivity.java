package com.hairmap.app2;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(android.os.Bundle savedInstanceState) {
        registerPlugin(HairMapBillingPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
