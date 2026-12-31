package com.qwairahsoft.app;

import android.os.Bundle;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(QwairahAndroidPlugin.class);
        super.onCreate(savedInstanceState);

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (getBridge() != null && getBridge().getWebView() != null) {
                    getBridge().getWebView().post(() -> {
                        String js = "(function(){" +
                            "var ev = new CustomEvent('qwairah:smart-back',{cancelable:true});" +
                            "var handled = !document.dispatchEvent(ev);" +
                            "if(!handled && window.history && window.history.length > 1){ window.history.back(); handled = true; }" +
                            "if(!handled && window.QwairahNativeBackFallback){ window.QwairahNativeBackFallback(); }" +
                            "})();";
                        getBridge().getWebView().evaluateJavascript(js, null);
                    });
                } else {
                    setEnabled(false);
                    getOnBackPressedDispatcher().onBackPressed();
                    setEnabled(true);
                }
            }
        });
    }
}
