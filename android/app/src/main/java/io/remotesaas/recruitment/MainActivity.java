package io.remotesaas.recruitment;

import com.getcapacitor.BridgeActivity;
import android.os.Bundle;

public class MainActivity extends BridgeActivity {
    @Override public void onCreate(Bundle state) {
        registerPlugin(RecruitmentNativePlugin.class);
        super.onCreate(state);
    }
}
