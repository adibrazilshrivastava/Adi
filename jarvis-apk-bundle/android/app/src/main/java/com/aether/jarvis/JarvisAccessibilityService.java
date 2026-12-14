package com.aether.jarvis;

import android.accessibilityservice.AccessibilityService;
import android.view.accessibility.AccessibilityEvent;

public class JarvisAccessibilityService extends AccessibilityService {
    private static JarvisAccessibilityService instance;

    public static JarvisAccessibilityService getInstance() {
        return instance;
    }

    @Override
    protected void onServiceConnected() {
        super.onServiceConnected();
        instance = this;
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent event) {
    }

    @Override
    public void onInterrupt() {
    }

    @Override
    public void onDestroy() {
        if (instance == this) instance = null;
        super.onDestroy();
    }

    public boolean navigateHome() {
        return performGlobalAction(GLOBAL_ACTION_HOME);
    }

    public boolean navigateBack() {
        return performGlobalAction(GLOBAL_ACTION_BACK);
    }
}
