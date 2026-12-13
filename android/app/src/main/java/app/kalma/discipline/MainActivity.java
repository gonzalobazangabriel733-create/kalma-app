package app.kalma.discipline;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(KalmaNativePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
