package com.androidmacbridge.modules;

import android.content.Context;
import android.telephony.TelephonyManager;
import android.telephony.PhoneStateListener;
import android.content.BroadcastReceiver;
import android.content.Intent;
import android.content.IntentFilter;
import android.util.Log;
import androidx.annotation.NonNull;

import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.modules.core.DeviceEventManagerModule;

public class CallDetectorModule extends ReactContextBaseJavaModule {
    
    private static final String MODULE_NAME = "CallDetector";
    private static final String TAG = "CallDetectorModule";
    private ReactApplicationContext reactContext;
    private PhoneStateListener phoneStateListener;
    private TelephonyManager telephonyManager;
    private CallStateReceiver callStateReceiver;
    
    public CallDetectorModule(ReactApplicationContext reactContext) {
        super(reactContext);
        this.reactContext = reactContext;
        this.telephonyManager = (TelephonyManager) reactContext.getSystemService(Context.TELEPHONY_SERVICE);
    }
    
    @NonNull
    @Override
    public String getName() {
        return MODULE_NAME;
    }
    
    @ReactMethod
    public void initialize(Promise promise) {
        try {
            Log.d(TAG, "Initializing CallDetector");
            setupPhoneStateListener();
            setupCallStateReceiver();
            
            WritableMap result = Arguments.createMap();
            result.putBoolean("success", true);
            result.putString("message", "CallDetector initialized successfully");
            promise.resolve(result);
            
        } catch (SecurityException e) {
            Log.e(TAG, "Security exception initializing CallDetector", e);
            promise.reject("PERMISSION_ERROR", "Phone permission required: " + e.getMessage());
        } catch (Exception e) {
            Log.e(TAG, "Error initializing CallDetector", e);
            promise.reject("INITIALIZE_ERROR", e.getMessage());
        }
    }
    
    @ReactMethod
    public void cleanup(Promise promise) {
        try {
            Log.d(TAG, "Cleaning up CallDetector");
            
            if (phoneStateListener != null && telephonyManager != null) {
                telephonyManager.listen(phoneStateListener, PhoneStateListener.LISTEN_NONE);
                phoneStateListener = null;
            }
            
            if (callStateReceiver != null) {
                try {
                    reactContext.unregisterReceiver(callStateReceiver);
                } catch (IllegalArgumentException e) {
                    // Receiver not registered, ignore
                    Log.d(TAG, "Receiver not registered, ignoring");
                }
                callStateReceiver = null;
            }
            
            WritableMap result = Arguments.createMap();
            result.putBoolean("success", true);
            result.putString("message", "CallDetector cleaned up successfully");
            promise.resolve(result);
            
        } catch (Exception e) {
            Log.e(TAG, "Error cleaning up CallDetector", e);
            promise.reject("CLEANUP_ERROR", e.getMessage());
        }
    }
    
    @ReactMethod
    public void getCallState(Promise promise) {
        try {
            if (telephonyManager != null) {
                int callState = telephonyManager.getCallState();
                String stateString = getCallStateString(callState);
                
                WritableMap result = Arguments.createMap();
                result.putBoolean("success", true);
                result.putString("callState", stateString);
                result.putInt("callStateCode", callState);
                promise.resolve(result);
            } else {
                promise.reject("TELEPHONY_ERROR", "TelephonyManager not available");
            }
            
        } catch (SecurityException e) {
            Log.e(TAG, "Security exception getting call state", e);
            promise.reject("PERMISSION_ERROR", "Phone permission required: " + e.getMessage());
        } catch (Exception e) {
            Log.e(TAG, "Error getting call state", e);
            promise.reject("GET_CALL_STATE_ERROR", e.getMessage());
        }
    }
    
    @ReactMethod
    public void isCallActive(Promise promise) {
        try {
            boolean isActive = false;
            if (telephonyManager != null) {
                int callState = telephonyManager.getCallState();
                isActive = callState == TelephonyManager.CALL_STATE_OFFHOOK || 
                          callState == TelephonyManager.CALL_STATE_RINGING;
            }
            
            WritableMap result = Arguments.createMap();
            result.putBoolean("success", true);
            result.putBoolean("isCallActive", isActive);
            promise.resolve(result);
            
        } catch (SecurityException e) {
            Log.e(TAG, "Security exception checking call activity", e);
            promise.reject("PERMISSION_ERROR", "Phone permission required: " + e.getMessage());
        } catch (Exception e) {
            Log.e(TAG, "Error checking call activity", e);
            promise.reject("IS_CALL_ACTIVE_ERROR", e.getMessage());
        }
    }
    
    private void setupPhoneStateListener() {
        phoneStateListener = new PhoneStateListener() {
            @Override
            public void onCallStateChanged(int state, String phoneNumber) {
                super.onCallStateChanged(state, phoneNumber);
                
                Log.d(TAG, "Call state changed: " + state + ", number: " + phoneNumber);
                
                WritableMap params = Arguments.createMap();
                params.putString("phoneNumber", phoneNumber != null ? phoneNumber : "");
                params.putLong("timestamp", System.currentTimeMillis());
                params.putString("source", "PhoneStateListener");
                
                switch (state) {
                    case TelephonyManager.CALL_STATE_IDLE:
                        params.putString("state", "IDLE");
                        params.putString("description", "No call activity");
                        sendEvent("CallStateChanged", params);
                        sendEvent("CallEnded", params);
                        break;
                    case TelephonyManager.CALL_STATE_RINGING:
                        params.putString("state", "RINGING");
                        params.putString("description", "Incoming call ringing");
                        sendEvent("CallStateChanged", params);
                        sendEvent("IncomingCall", params);
                        break;
                    case TelephonyManager.CALL_STATE_OFFHOOK:
                        params.putString("state", "OFFHOOK");
                        params.putString("description", "Call active or dialing");
                        sendEvent("CallStateChanged", params);
                        sendEvent("CallActive", params);
                        break;
                }
            }
        };
        
        if (telephonyManager != null) {
            telephonyManager.listen(phoneStateListener, PhoneStateListener.LISTEN_CALL_STATE);
            Log.d(TAG, "PhoneStateListener registered");
        }
    }
    
    private void setupCallStateReceiver() {
        callStateReceiver = new CallStateReceiver();
        IntentFilter filter = new IntentFilter();
        filter.addAction(TelephonyManager.ACTION_PHONE_STATE_CHANGED);
        filter.addAction(Intent.ACTION_NEW_OUTGOING_CALL);
        filter.addAction("android.intent.action.PHONE_STATE");
        
        try {
            reactContext.registerReceiver(callStateReceiver, filter);
            Log.d(TAG, "CallStateReceiver registered");
        } catch (Exception e) {
            Log.e(TAG, "Error registering CallStateReceiver", e);
        }
    }
    
    private String getCallStateString(int state) {
        switch (state) {
            case TelephonyManager.CALL_STATE_IDLE:
                return "IDLE";
            case TelephonyManager.CALL_STATE_RINGING:
                return "RINGING";
            case TelephonyManager.CALL_STATE_OFFHOOK:
                return "OFFHOOK";
            default:
                return "UNKNOWN";
        }
    }
    
    private void sendEvent(String eventName, WritableMap params) {
        try {
            reactContext
                .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter.class)
                .emit(eventName, params);
        } catch (Exception e) {
            Log.e(TAG, "Error sending event: " + eventName, e);
        }
    }
    
    // Broadcast receiver for call state changes
    private class CallStateReceiver extends BroadcastReceiver {
        @Override
        public void onReceive(Context context, Intent intent) {
            try {
                String action = intent.getAction();
                Log.d(TAG, "Received broadcast: " + action);
                
                WritableMap params = Arguments.createMap();
                params.putLong("timestamp", System.currentTimeMillis());
                params.putString("source", "BroadcastReceiver");
                params.putString("action", action);
                
                if (TelephonyManager.ACTION_PHONE_STATE_CHANGED.equals(action)) {
                    String state = intent.getStringExtra(TelephonyManager.EXTRA_STATE);
                    String incomingNumber = intent.getStringExtra(TelephonyManager.EXTRA_INCOMING_NUMBER);
                    
                    params.putString("state", state != null ? state : "UNKNOWN");
                    if (incomingNumber != null && !incomingNumber.isEmpty()) {
                        params.putString("incomingNumber", incomingNumber);
                        params.putString("phoneNumber", incomingNumber);
                    }
                    
                    sendEvent("PhoneStateChanged", params);
                    
                    // Send specific events based on state
                    if (TelephonyManager.EXTRA_STATE_RINGING.equals(state)) {
                        sendEvent("IncomingCallDetected", params);
                    } else if (TelephonyManager.EXTRA_STATE_OFFHOOK.equals(state)) {
                        sendEvent("CallAnswered", params);
                    } else if (TelephonyManager.EXTRA_STATE_IDLE.equals(state)) {
                        sendEvent("CallEndedDetected", params);
                    }
                    
                } else if (Intent.ACTION_NEW_OUTGOING_CALL.equals(action)) {
                    String phoneNumber = intent.getStringExtra(Intent.EXTRA_PHONE_NUMBER);
                    params.putString("phoneNumber", phoneNumber != null ? phoneNumber : "");
                    params.putString("type", "outgoing");
                    params.putString("state", "DIALING");
                    
                    sendEvent("OutgoingCall", params);
                    sendEvent("OutgoingCallDetected", params);
                }
            } catch (Exception e) {
                Log.e(TAG, "Error in CallStateReceiver", e);
            }
        }
    }
}
