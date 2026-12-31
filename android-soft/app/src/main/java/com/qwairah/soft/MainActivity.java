package com.qwairah.soft;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(QwairahNativePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
