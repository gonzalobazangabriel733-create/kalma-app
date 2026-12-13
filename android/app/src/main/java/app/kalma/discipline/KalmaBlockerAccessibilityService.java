package app.kalma.discipline;

import android.accessibilityservice.AccessibilityService;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.view.accessibility.AccessibilityEvent;

import java.util.HashSet;
import java.util.Set;

/**
 * Privacy-first AccessibilityService for Kalma Bloqueo Negro de Foco.
 * Only inspects the foreground package name during an active user-initiated focus lock
 * to redirect away from blocked social apps (e.g. Instagram, TikTok) back into Kalma.
 */
public class KalmaBlockerAccessibilityService extends AccessibilityService {

    public static final String PREFS_NAME = "kalma_native_prefs";
    public static final String KEY_BLOCKER_UNTIL = "blocker_until_ms";
    public static final String KEY_BLOCKED_PACKAGES = "blocked_packages";
    public static final String KEY_INTERCEPTION_COUNT = "interception_count";

    private long lastRedirectTime = 0L;

    @Override
    public void onAccessibilityEvent(AccessibilityEvent event) {
        if (event == null || event.getEventType() != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) {
            return;
        }
        CharSequence pkgSeq = event.getPackageName();
        if (pkgSeq == null) return;
        String pkg = pkgSeq.toString();

        // Never block Kalma itself or Android system UI / settings
        if (pkg.equals(getPackageName())
                || pkg.equals("com.android.systemui")
                || pkg.equals("com.android.settings")
                || pkg.equals("com.sec.android.app.launcher")) {
            return;
        }

        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        long untilMs = prefs.getLong(KEY_BLOCKER_UNTIL, 0L);
        long now = System.currentTimeMillis();
        if (untilMs <= now) {
            return;
        }

        Set<String> blocked = prefs.getStringSet(KEY_BLOCKED_PACKAGES, new HashSet<>());
        if (blocked == null || blocked.isEmpty()) {
            return;
        }

        if (blocked.contains(pkg)) {
            // Debounce rapid window transition events
            if (now - lastRedirectTime < 1200L) {
                return;
            }
            lastRedirectTime = now;

            int count = prefs.getInt(KEY_INTERCEPTION_COUNT, 0);
            prefs.edit().putInt(KEY_INTERCEPTION_COUNT, count + 1).apply();

            performGlobalAction(GLOBAL_ACTION_HOME);

            Intent intent = new Intent(this, MainActivity.class);
            intent.addFlags(
                    Intent.FLAG_ACTIVITY_NEW_TASK
                            | Intent.FLAG_ACTIVITY_SINGLE_TOP
                            | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT
            );
            intent.putExtra("kalma_intercepted_pkg", pkg);
            startActivity(intent);
        }
    }

    @Override
    public void onInterrupt() {
        // No-op
    }
}
