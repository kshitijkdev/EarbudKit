package com.earbudkit.watch;

import android.app.Activity;
import android.bluetooth.*;
import android.content.pm.PackageManager;
import android.media.AudioManager;
import android.os.Bundle;
import android.view.*;
import android.widget.*;

public final class WatchActivity extends Activity implements BluetoothProfile.ServiceListener {
    private BluetoothAdapter adapter;
    private BluetoothProfile profile;
    private TextView status;
    private boolean active;

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        adapter = getSystemService(BluetoothManager.class).getAdapter();
        ScrollView scroll = new ScrollView(this);
        LinearLayout stack = new LinearLayout(this);
        stack.setOrientation(LinearLayout.VERTICAL);
        stack.setGravity(Gravity.CENTER);
        int pad = getResources().getDisplayMetrics().widthPixels / 6;
        stack.setPadding(pad,pad,pad,pad);
        status = new TextView(this);
        status.setTextSize(16);
        status.setGravity(Gravity.CENTER);
        stack.addView(status);
        action(stack,"Refresh",v -> refresh());
        action(stack,"Play / Pause",v -> key(KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE));
        action(stack,"Next",v -> key(KeyEvent.KEYCODE_MEDIA_NEXT));
        action(stack,"Previous",v -> key(KeyEvent.KEYCODE_MEDIA_PREVIOUS));
        scroll.addView(stack);
        setContentView(scroll);
    }
    private void action(LinearLayout stack,String label,View.OnClickListener handler) {
        Button b = new Button(this);
        b.setText(label);
        b.setOnClickListener(handler);
        stack.addView(b);
    }
    private void key(int code) {
        AudioManager audio = getSystemService(AudioManager.class);
        audio.dispatchMediaKeyEvent(new KeyEvent(KeyEvent.ACTION_DOWN,code));
        audio.dispatchMediaKeyEvent(new KeyEvent(KeyEvent.ACTION_UP,code));
    }
    @Override protected void onStart() {
        super.onStart();
        active = true;
        refresh();
    }
    @Override protected void onStop() {
        active = false;
        if (profile != null) adapter.closeProfileProxy(BluetoothProfile.A2DP,profile);
        profile = null;
        super.onStop();
    }
    @Override public void onServiceConnected(int type,BluetoothProfile service) {
        if (!active) { adapter.closeProfileProxy(type, service); return; }
        profile = service;
        render();
    }
    @Override public void onServiceDisconnected(int type) {
        profile = null;
        status.setText("Audio service disconnected");
    }
    private void refresh() {
        if (android.os.Build.VERSION.SDK_INT>=31 && checkSelfPermission(android.Manifest.permission.BLUETOOTH_CONNECT)!=PackageManager.PERMISSION_GRANTED) {
            status.setText("Allow nearby devices to see watch audio");
            requestPermissions(new String[]{android.Manifest.permission.BLUETOOTH_CONNECT},1);
            return;
        }
        if (profile != null) { render(); return; }
        status.setText("Connecting...");
        if (adapter == null || !adapter.isEnabled() || !adapter.getProfileProxy(this,this,BluetoothProfile.A2DP))
            status.setText("Bluetooth unavailable");
    }
    @Override public void onRequestPermissionsResult(int id,String[] permissions,int[] results) {
        super.onRequestPermissionsResult(id,permissions,results);
        if (results.length>0 && results[0]==PackageManager.PERMISSION_GRANTED) refresh();
    }
    private void render() {
        StringBuilder text = new StringBuilder();
        try {
            for (BluetoothDevice dev : profile.getConnectedDevices()) {
                text.append(dev.getName()==null?"Audio device":dev.getName());
                int level=-1;
                try {
                    level=(Integer)BluetoothDevice.class.getMethod("getBatteryLevel").invoke(dev);
                } catch (Exception ignored) { }
                text.append(level>=0 && level<=100?" · "+level+"%":" · Battery unavailable").append("\n");
            }
            status.setText(text.length()==0?"No watch headphones":text.toString().trim());
        } catch (SecurityException denied) { status.setText("Nearby devices permission required"); }
    }
}
