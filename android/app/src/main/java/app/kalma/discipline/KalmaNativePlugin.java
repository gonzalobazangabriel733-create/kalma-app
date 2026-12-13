package app.kalma.discipline;

import android.Manifest;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.provider.Settings;
import android.text.TextUtils;
import android.view.View;
import android.view.Window;

import androidx.core.content.ContextCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import org.json.JSONException;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

@CapacitorPlugin(
        name = "KalmaNative",
        permissions = {
                @Permission(
                        alias = "activity",
                        strings = {Manifest.permission.ACTIVITY_RECOGNITION}
                ),
                @Permission(
                        alias = "notifications",
                        strings = {Manifest.permission.POST_NOTIFICATIONS}
                )
        }
)
public class KalmaNativePlugin extends Plugin implements SensorEventListener {

    private static final String KEY_STEP_DATE = "hw_step_date";
    private static final String KEY_STEP_BASELINE = "hw_step_baseline";
    private static final String KEY_STEP_LAST_TODAY = "hw_step_last_today";

    private SensorManager sensorManager;
    private Sensor stepCounterSensor;
    private boolean sensorRegistered = false;

    @Override
    public void load() {
        super.load();
        sensorManager = (SensorManager) getContext().getSystemService(Context.SENSOR_SERVICE);
        if (sensorManager != null) {
            stepCounterSensor = sensorManager.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
        }
        tryStartStepSensorListener();
    }

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        tryStartStepSensorListener();
    }

    @Override
    protected void handleOnDestroy() {
        if (sensorManager != null && sensorRegistered) {
            sensorManager.unregisterListener(this);
            sensorRegistered = false;
        }
        super.handleOnDestroy();
    }

    private boolean hasActivityPermission() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return true;
        return ContextCompat.checkSelfPermission(
                getContext(),
                Manifest.permission.ACTIVITY_RECOGNITION
        ) == PackageManager.PERMISSION_GRANTED;
    }

    private boolean hasNotificationPermission() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) return true;
        return ContextCompat.checkSelfPermission(
                getContext(),
                Manifest.permission.POST_NOTIFICATIONS
        ) == PackageManager.PERMISSION_GRANTED;
    }

    private boolean isAccessibilityServiceEnabled() {
        Context ctx = getContext();
        ComponentName expected = new ComponentName(ctx, KalmaBlockerAccessibilityService.class);
        String enabled = Settings.Secure.getString(
                ctx.getContentResolver(),
                Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES
        );
        if (TextUtils.isEmpty(enabled)) return false;
        TextUtils.SimpleStringSplitter splitter = new TextUtils.SimpleStringSplitter(':');
        splitter.setString(enabled);
        while (splitter.hasNext()) {
            String item = splitter.next();
            ComponentName cn = ComponentName.unflattenFromString(item);
            if (cn != null && cn.equals(expected)) {
                return true;
            }
        }
        return false;
    }

    private void tryStartStepSensorListener() {
        if (sensorManager != null && stepCounterSensor != null && hasActivityPermission() && !sensorRegistered) {
            sensorManager.registerListener(this, stepCounterSensor, SensorManager.SENSOR_DELAY_UI);
            sensorRegistered = true;
        }
    }

    private String getTodayKey() {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        if (event == null || event.sensor.getType() != Sensor.TYPE_STEP_COUNTER) return;
        long totalSinceBoot = (long) event.values[0];
        String today = getTodayKey();

        SharedPreferences prefs = getContext().getSharedPreferences(
                KalmaBlockerAccessibilityService.PREFS_NAME,
                Context.MODE_PRIVATE
        );
        String savedDate = prefs.getString(KEY_STEP_DATE, "");
        long baseline = prefs.getLong(KEY_STEP_BASELINE, -1L);
        int savedToday = prefs.getInt(KEY_STEP_LAST_TODAY, 0);

        if (!today.equals(savedDate) || baseline < 0L) {
            // New day started: anchor baseline at current hardware counter
            prefs.edit()
                    .putString(KEY_STEP_DATE, today)
                    .putLong(KEY_STEP_BASELINE, totalSinceBoot)
                    .putInt(KEY_STEP_LAST_TODAY, 0)
                    .apply();
        } else if (totalSinceBoot < baseline) {
            // Phone rebooted during the day: preserve already counted steps and re-anchor
            long adjustedBaseline = totalSinceBoot - savedToday;
            prefs.edit()
                    .putLong(KEY_STEP_BASELINE, adjustedBaseline)
                    .apply();
        } else {
            int stepsToday = (int) Math.max(0L, totalSinceBoot - baseline);
            prefs.edit().putInt(KEY_STEP_LAST_TODAY, stepsToday).apply();
        }
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {
        // No-op
    }

    @PluginMethod
    public void getPermissionStatus(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("isNativeAndroid", true);
        ret.put("activityRecognition", hasActivityPermission());
        ret.put("accessibilityBlocker", isAccessibilityServiceEnabled());
        ret.put("notifications", hasNotificationPermission());
        ret.put("hardwareStepSensorAvailable", stepCounterSensor != null);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestStepPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q || hasActivityPermission()) {
            tryStartStepSensorListener();
            JSObject ret = new JSObject();
            ret.put("granted", true);
            call.resolve(ret);
            return;
        }
        requestPermissionForAlias("activity", call, "activityPermissionCallback");
    }

    @PermissionCallback
    private void activityPermissionCallback(PluginCall call) {
        boolean granted = getPermissionState("activity") == PermissionState.GRANTED || hasActivityPermission();
        if (granted) {
            tryStartStepSensorListener();
        }
        JSObject ret = new JSObject();
        ret.put("granted", granted);
        call.resolve(ret);
    }

    @PluginMethod
    public void getHardwareStepsToday(PluginCall call) {
        tryStartStepSensorListener();
        SharedPreferences prefs = getContext().getSharedPreferences(
                KalmaBlockerAccessibilityService.PREFS_NAME,
                Context.MODE_PRIVATE
        );
        String today = getTodayKey();
        String savedDate = prefs.getString(KEY_STEP_DATE, "");
        int steps = today.equals(savedDate) ? prefs.getInt(KEY_STEP_LAST_TODAY, 0) : 0;

        JSObject ret = new JSObject();
        ret.put("steps", steps);
        ret.put("sensorAvailable", stepCounterSensor != null);
        call.resolve(ret);
    }

    @PluginMethod
    public void openAccessibilitySettings(PluginCall call) {
        Intent intent = new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(intent);
        call.resolve();
    }

    @PluginMethod
    public void requestNotificationPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU || hasNotificationPermission()) {
            JSObject ret = new JSObject();
            ret.put("granted", true);
            call.resolve(ret);
            return;
        }
        requestPermissionForAlias("notifications", call, "notificationPermissionCallback");
    }

    @PermissionCallback
    private void notificationPermissionCallback(PluginCall call) {
        boolean granted = getPermissionState("notifications") == PermissionState.GRANTED || hasNotificationPermission();
        JSObject ret = new JSObject();
        ret.put("granted", granted);
        call.resolve(ret);
    }

    private Set<String> mapAppNamesToPackages(JSArray names) {
        Set<String> packages = new HashSet<>();
        if (names == null) return packages;
        for (int i = 0; i < names.length(); i++) {
            try {
                String raw = names.getString(i);
                if (raw == null) continue;
                String lower = raw.trim().toLowerCase(Locale.ROOT);
                if (lower.contains("instagram") || lower.equals("ig")) {
                    packages.add("com.instagram.android");
                } else if (lower.contains("tiktok")) {
                    packages.add("com.zhiliaoapp.musically");
                    packages.add("com.ss.android.ugc.trill");
                } else if (lower.contains("youtube")) {
                    packages.add("com.google.android.youtube");
                } else if (lower.contains("twitter") || lower.equals("x") || lower.contains("x /")) {
                    packages.add("com.twitter.android");
                } else if (lower.contains("threads")) {
                    packages.add("com.instagram.barcelona");
                } else if (lower.contains("facebook") || lower.equals("fb")) {
                    packages.add("com.facebook.katana");
                    packages.add("com.facebook.lite");
                } else if (lower.contains("reddit")) {
                    packages.add("com.reddit.frontpage");
                } else if (lower.contains("snapchat")) {
                    packages.add("com.snapchat.android");
                } else if (lower.contains("twitch")) {
                    packages.add("tv.twitch.android.app");
                } else if (lower.contains("whatsapp")) {
                    packages.add("com.whatsapp");
                } else if (lower.contains(".")) {
                    packages.add(lower);
                }
            } catch (JSONException ignored) {
                // Skip invalid entry
            }
        }
        return packages;
    }

    @PluginMethod
    public void startAppBlocker(PluginCall call) {
        int durationMinutes = call.getInt("durationMinutes", 30);
        JSArray appNames = call.getArray("appNames");
        Set<String> pkgs = mapAppNamesToPackages(appNames);
        if (pkgs.isEmpty()) {
            pkgs.add("com.instagram.android");
        }

        long untilMs = System.currentTimeMillis() + (durationMinutes * 60_000L);
        SharedPreferences prefs = getContext().getSharedPreferences(
                KalmaBlockerAccessibilityService.PREFS_NAME,
                Context.MODE_PRIVATE
        );
        prefs.edit()
                .putLong(KalmaBlockerAccessibilityService.KEY_BLOCKER_UNTIL, untilMs)
                .putStringSet(KalmaBlockerAccessibilityService.KEY_BLOCKED_PACKAGES, pkgs)
                .apply();

        JSObject ret = new JSObject();
        ret.put("active", true);
        ret.put("untilMs", untilMs);
        call.resolve(ret);
    }

    @PluginMethod
    public void stopAppBlocker(PluginCall call) {
        SharedPreferences prefs = getContext().getSharedPreferences(
                KalmaBlockerAccessibilityService.PREFS_NAME,
                Context.MODE_PRIVATE
        );
        prefs.edit()
                .putLong(KalmaBlockerAccessibilityService.KEY_BLOCKER_UNTIL, 0L)
                .apply();

        JSObject ret = new JSObject();
        ret.put("active", false);
        call.resolve(ret);
    }

    @PluginMethod
    public void getBlockerState(PluginCall call) {
        SharedPreferences prefs = getContext().getSharedPreferences(
                KalmaBlockerAccessibilityService.PREFS_NAME,
                Context.MODE_PRIVATE
        );
        long untilMs = prefs.getLong(KalmaBlockerAccessibilityService.KEY_BLOCKER_UNTIL, 0L);
        long remaining = Math.max(0L, untilMs - System.currentTimeMillis());
        int interceptions = prefs.getInt(KalmaBlockerAccessibilityService.KEY_INTERCEPTION_COUNT, 0);
        Set<String> pkgs = prefs.getStringSet(
                KalmaBlockerAccessibilityService.KEY_BLOCKED_PACKAGES,
                new HashSet<>()
        );

        JSArray arr = new JSArray();
        if (pkgs != null) {
            for (String p : pkgs) arr.put(p);
        }

        JSObject ret = new JSObject();
        ret.put("active", remaining > 0L);
        ret.put("remainingMs", remaining);
        ret.put("blockedPackages", arr);
        ret.put("interceptionCount", interceptions);
        call.resolve(ret);
    }

    private int[] parseHourMinute(String hhmm, int defH, int defM) {
        if (hhmm == null || !hhmm.contains(":")) return new int[]{defH, defM};
        try {
            String[] parts = hhmm.split(":");
            int h = Math.max(0, Math.min(23, Integer.parseInt(parts[0])));
            int m = Math.max(0, Math.min(59, Integer.parseInt(parts[1])));
            return new int[]{h, m};
        } catch (Exception e) {
            return new int[]{defH, defM};
        }
    }

    @PluginMethod
    public void scheduleDailyReminders(PluginCall call) {
        boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", false));
        Context ctx = getContext();

        if (!enabled) {
            KalmaReminderReceiver.cancelReminder(ctx, 2001);
            KalmaReminderReceiver.cancelReminder(ctx, 2002);
            KalmaReminderReceiver.cancelReminder(ctx, 2003);
            JSObject ret = new JSObject();
            ret.put("scheduled", false);
            call.resolve(ret);
            return;
        }

        int[] m = parseHourMinute(call.getString("morningTime"), 7, 30);
        int[] a = parseHourMinute(call.getString("afternoonTime"), 14, 30);
        int[] n = parseHourMinute(call.getString("nightTime"), 22, 15);

        KalmaReminderReceiver.scheduleSingleReminder(
                ctx, 2001, m[0], m[1],
                "Buenos días • Kalma",
                "Empezá el día buscando a Dios y tu rutina antes de mirar redes.",
                false
        );
        KalmaReminderReceiver.scheduleSingleReminder(
                ctx, 2002, a[0], a[1],
                "Pausa de tarde • Kalma",
                "Un bloque de enfoque o caminar unos pasos renueva tu mente.",
                false
        );
        KalmaReminderReceiver.scheduleSingleReminder(
                ctx, 2003, n[0], n[1],
                "Cierre nocturno • Kalma",
                "90 segundos de gratitud y dejá el celular lejos antes de descansar.",
                false
        );

        JSObject ret = new JSObject();
        ret.put("scheduled", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void setSystemBarTheme(PluginCall call) {
        boolean dark = Boolean.TRUE.equals(call.getBoolean("dark", false));
        boolean pureBlack = Boolean.TRUE.equals(call.getBoolean("pureBlack", false));

        if (getActivity() == null) {
            call.resolve();
            return;
        }

        getActivity().runOnUiThread(() -> {
            Window window = getActivity().getWindow();
            if (window == null) return;
            int bgColor = pureBlack
                    ? Color.parseColor("#000000")
                    : (dark ? Color.parseColor("#08090B") : Color.parseColor("#F6F5F0"));
            window.setStatusBarColor(bgColor);
            window.setNavigationBarColor(bgColor);
            View decor = window.getDecorView();
            WindowInsetsControllerCompat controller = new WindowInsetsControllerCompat(window, decor);
            controller.setAppearanceLightStatusBars(!dark && !pureBlack);
            controller.setAppearanceLightNavigationBars(!dark && !pureBlack);
        });
        call.resolve();
    }

    @PluginMethod
    public void vibrateLight(PluginCall call) {
        int ms = call.getInt("ms", 10);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                VibratorManager vm = (VibratorManager) getContext().getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
                if (vm != null) {
                    vm.getDefaultVibrator().vibrate(
                            VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE)
                    );
                }
            } else {
                Vibrator v = (Vibrator) getContext().getSystemService(Context.VIBRATOR_SERVICE);
                if (v != null) {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        v.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE));
                    } else {
                        v.vibrate(ms);
                    }
                }
            }
        } catch (Exception ignored) {
            // Optional haptic
        }
        call.resolve();
    }
}
