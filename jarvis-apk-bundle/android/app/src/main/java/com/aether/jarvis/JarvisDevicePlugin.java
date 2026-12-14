package com.aether.jarvis;

import android.Manifest;
import android.app.KeyguardManager;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraManager;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.AlarmClock;
import android.provider.MediaStore;
import android.provider.Settings;
import androidx.annotation.NonNull;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

@CapacitorPlugin(
    name = "JarvisDevice",
    permissions = { @Permission(alias = "camera", strings = { Manifest.permission.CAMERA }) }
)
public class JarvisDevicePlugin extends Plugin {
    private static final Map<String, String> APP_PACKAGES = createAppPackages();

    private static Map<String, String> createAppPackages() {
        Map<String, String> packages = new HashMap<>();
        packages.put("youtube", "com.google.android.youtube");
        packages.put("whatsapp", "com.whatsapp");
        packages.put("instagram", "com.instagram.android");
        packages.put("chrome", "com.android.chrome");
        packages.put("spotify", "com.spotify.music");
        packages.put("maps", "com.google.android.apps.maps");
        packages.put("calculator", "com.google.android.calculator");
        return packages;
    }

    @PluginMethod
    public void openApp(PluginCall call) {
        String appName = call.getString("appName", "").toLowerCase(Locale.ROOT).trim();
        String query = call.getString("query", "").trim();
        String requestedPackage = call.getString("packageName");
        try {
            if (appName.equals("youtube") && !query.isEmpty()) {
                Intent search = new Intent(
                    Intent.ACTION_VIEW,
                    Uri.parse("https://www.youtube.com/results").buildUpon().appendQueryParameter("search_query", query).build()
                );
                search.setPackage(APP_PACKAGES.get("youtube"));
                startIntentWithBrowserFallback(search);
                call.resolve();
                return;
            }

            Intent intent;
            switch (appName) {
                case "camera":
                    intent = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
                    break;
                case "gallery":
                    intent = new Intent(Intent.ACTION_PICK, MediaStore.Images.Media.EXTERNAL_CONTENT_URI);
                    break;
                case "phone":
                    intent = new Intent(Intent.ACTION_DIAL);
                    break;
                case "settings":
                    intent = new Intent(Settings.ACTION_SETTINGS);
                    break;
                default:
                    String packageName = requestedPackage == null ? APP_PACKAGES.get(appName) : requestedPackage;
                    if (packageName != null && !APP_PACKAGES.containsValue(packageName)) {
                        call.reject("This package is not in the supported app list.");
                        return;
                    }
                    if (packageName == null) {
                        call.reject("This app is not in the supported app list.");
                        return;
                    }
                    intent = getContext().getPackageManager().getLaunchIntentForPackage(packageName);
                    if (intent == null) {
                        call.reject("That app is not installed or cannot be opened.");
                        return;
                    }
                    break;
            }
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getActivity().startActivity(intent);
            call.resolve();
        } catch (ActivityNotFoundException error) {
            call.reject("Android could not find an app to handle that action.", error);
        } catch (Exception error) {
            call.reject("Could not open the requested app.", error);
        }
    }

    private void startIntentWithBrowserFallback(Intent intent) {
        try {
            getActivity().startActivity(intent);
        } catch (ActivityNotFoundException error) {
            intent.setPackage(null);
            getActivity().startActivity(intent);
        }
    }

    @PluginMethod
    public void wakeAndUnlockScreen(PluginCall call) {
        PowerManager powerManager = (PowerManager) getContext().getSystemService(PowerManager.class);
        if (powerManager != null) {
            PowerManager.WakeLock wakeLock = powerManager.newWakeLock(
                PowerManager.SCREEN_BRIGHT_WAKE_LOCK | PowerManager.ACQUIRE_CAUSES_WAKEUP,
                "jarvis:screenWake"
            );
            wakeLock.acquire(3_000L);
        }
        getActivity().runOnUiThread(() -> {
            ((MainActivity) getActivity()).showOnLockScreen();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                KeyguardManager keyguard = (KeyguardManager) getContext().getSystemService(KeyguardManager.class);
                if (keyguard != null && keyguard.isKeyguardLocked()) {
                    keyguard.requestDismissKeyguard(getActivity(), new KeyguardManager.KeyguardDismissCallback() {
                        @Override
                        public void onDismissSucceeded() {
                            call.resolve(new JSObject().put("authenticated", true));
                        }

                        @Override
                        public void onDismissCancelled() {
                            call.resolve(new JSObject().put("authenticated", false));
                        }

                        @Override
                        public void onDismissError() {
                            call.resolve(new JSObject().put("authenticated", false));
                        }
                    });
                    return;
                }
            }
            call.resolve(new JSObject().put("authenticated", true));
        });
    }

    @PluginMethod
    public void toggleFlashlight(PluginCall call) {
        Boolean enabled = call.getBoolean("state");
        if (enabled == null) {
            call.reject("The flashlight state must be true or false.");
            return;
        }
        if (enabled && getPermissionState("camera") != com.getcapacitor.PermissionState.GRANTED) {
            requestPermissionForAlias("camera", call, "cameraPermissionResult");
            return;
        }
        setFlashlight(call, enabled);
    }

    @PermissionCallback
    private void cameraPermissionResult(PluginCall call) {
        if (getPermissionState("camera") != com.getcapacitor.PermissionState.GRANTED) {
            call.reject("Camera permission is required to use the flashlight.");
            return;
        }
        Boolean enabled = call.getBoolean("state");
        if (enabled == null) {
            call.reject("The flashlight state must be true or false.");
            return;
        }
        setFlashlight(call, enabled);
    }

    private void setFlashlight(PluginCall call, boolean enabled) {
        try {
            CameraManager manager = (CameraManager) getContext().getSystemService(CameraManager.class);
            if (manager == null) throw new IllegalStateException("Camera service is unavailable.");
            for (String id : manager.getCameraIdList()) {
                CameraCharacteristics characteristics = manager.getCameraCharacteristics(id);
                Boolean flash = characteristics.get(CameraCharacteristics.FLASH_INFO_AVAILABLE);
                Integer facing = characteristics.get(CameraCharacteristics.LENS_FACING);
                if (Boolean.TRUE.equals(flash) && (facing == null || facing == CameraCharacteristics.LENS_FACING_BACK)) {
                    manager.setTorchMode(id, enabled);
                    call.resolve();
                    return;
                }
            }
            call.reject("No compatible rear flashlight is available.");
        } catch (Exception error) {
            call.reject("Could not change flashlight state.", error);
        }
    }

    @PluginMethod
    public void setAlarm(PluginCall call) {
        Integer hour = call.getInt("hour");
        Integer minute = call.getInt("minute");
        String label = call.getString("label", "JARVIS alarm");
        if (hour == null || minute == null || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
            call.reject("Choose an alarm time between 00:00 and 23:59.");
            return;
        }
        try {
            Intent intent = new Intent(AlarmClock.ACTION_SET_ALARM)
                .putExtra(AlarmClock.EXTRA_HOUR, hour)
                .putExtra(AlarmClock.EXTRA_MINUTES, minute)
                .putExtra(AlarmClock.EXTRA_MESSAGE, label)
                .putExtra(AlarmClock.EXTRA_SKIP_UI, true)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            if (intent.resolveActivity(getContext().getPackageManager()) == null) {
                call.reject("No alarm-clock app is available on this device.");
                return;
            }
            getActivity().startActivity(intent);
            call.resolve();
        } catch (Exception error) {
            call.reject("Could not create the alarm.", error);
        }
    }

    @PluginMethod
    public void openSystemSetting(PluginCall call) {
        String setting = call.getString("setting", "").toLowerCase(Locale.ROOT);
        Intent intent;
        switch (setting) {
            case "wifi":
                intent = new Intent(Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q ? Settings.Panel.ACTION_WIFI : Settings.ACTION_WIFI_SETTINGS);
                break;
            case "bluetooth":
                intent = new Intent(Settings.ACTION_BLUETOOTH_SETTINGS);
                break;
            case "display":
                intent = new Intent(Settings.ACTION_DISPLAY_SETTINGS);
                break;
            case "app":
                intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName()));
                break;
            default:
                call.reject("Unsupported system setting.");
                return;
        }
        launchSystemIntent(call, intent);
    }

    @PluginMethod
    public void openAccessibilitySettings(PluginCall call) {
        launchSystemIntent(call, new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS));
    }

    @PluginMethod
    public void performNavigation(PluginCall call) {
        String action = call.getString("action", "");
        JarvisAccessibilityService service = JarvisAccessibilityService.getInstance();
        if (service == null) {
            call.reject("Enable the optional JARVIS accessibility service in Android settings first.");
            return;
        }
        boolean handled;
        if ("home".equals(action)) {
            handled = service.navigateHome();
        } else if ("back".equals(action)) {
            handled = service.navigateBack();
        } else {
            call.reject("Unsupported navigation action.");
            return;
        }
        if (handled) call.resolve();
        else call.reject("Android did not perform that navigation action.");
    }

    private void launchSystemIntent(PluginCall call, @NonNull Intent intent) {
        try {
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getActivity().startActivity(intent);
            call.resolve();
        } catch (Exception error) {
            call.reject("Could not open that Android settings screen.", error);
        }
    }
}
