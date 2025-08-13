package com.androidmacbridge.modules;

import android.content.Context;
import android.telephony.TelephonyManager;
import android.telephony.PhoneStateListener;
import android.content.BroadcastReceiver;
import android.content.Intent;
import android.content.IntentFilter;
import android.util.Log;
import android.os.Build;
import androidx.annotation.NonNull;

import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.ReadableMap;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.modules.core.DeviceEventManagerModule;

public class PhoneStateManagerModule extends ReactContextBaseJavaModule {
    
    private static final String MODULE_NAME = "PhoneStateManager";
    private static final String TAG = "PhoneStateManagerModule";
    private ReactApplicationContext reactContext;
    private CallStateReceiver callStateReceiver;
    private TelephonyManager telephonyManager;
    private boolean isMonitoring = false;
    
    public PhoneStateManagerModule(ReactApplicationContext reactContext) {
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
    public void startMonitoring(Promise promise) {
        try {
            Log.d(TAG, "Starting phone state monitoring");
            
            if (!isMonitoring) {
                setupCallStateReceiver();
                isMonitoring = true;
            }
            
            WritableMap result = Arguments.createMap();
            result.putBoolean("success", true);
            result.putBoolean("isMonitoring", isMonitoring);
            result.putString("message", "Phone state monitoring started");
            promise.resolve(result);
            
        } catch (SecurityException e) {
            Log.e(TAG, "Security exception starting monitoring", e);
            promise.reject("PERMISSION_ERROR", "Phone permission required: " + e.getMessage());
        } catch (Exception e) {
            Log.e(TAG, "Error starting monitoring", e);
            promise.reject("START_MONITORING_ERROR", e.getMessage());
        }
    }
    
    @ReactMethod
    public void stopMonitoring(Promise promise) {
        try {
            Log.d(TAG, "Stopping phone state monitoring");
            
            if (callStateReceiver != null && isMonitoring) {
                try {
                    reactContext.unregisterReceiver(callStateReceiver);
                } catch (IllegalArgumentException e) {
                    // Receiver not registered, ignore
                    Log.d(TAG, "Receiver not registered, ignoring");
                }
                callStateReceiver = null;
                isMonitoring = false;
            }
            
            WritableMap result = Arguments.createMap();
            result.putBoolean("success", true);
            result.putBoolean("isMonitoring", isMonitoring);
            result.putString("message", "Phone state monitoring stopped");
            promise.resolve(result);
            
        } catch (Exception e) {
            Log.e(TAG, "Error stopping monitoring", e);
            promise.reject("STOP_MONITORING_ERROR", e.getMessage());
        }
    }
    
    @ReactMethod
    public void getMonitoringStatus(Promise promise) {
        try {
            WritableMap result = Arguments.createMap();
            result.putBoolean("success", true);
            result.putBoolean("isMonitoring", isMonitoring);
            result.putBoolean("hasCallPermission", hasCallPermission());
            result.putBoolean("canAnswerCalls", canAnswerCalls());
            promise.resolve(result);
            
        } catch (Exception e) {
            Log.e(TAG, "Error getting monitoring status", e);
            promise.reject("GET_STATUS_ERROR", e.getMessage());
        }
    }
    
    @ReactMethod
    public void answerCall(Promise promise) {
        try {
            Log.d(TAG, "Attempting to answer call");
            
            if (!canAnswerCalls()) {
                promise.reject("PERMISSION_ERROR", "ANSWER_PHONE_CALLS permission required (Android 8.0+)");
                return;
            }
            
            // For Android 8.0+ with ANSWER_PHONE_CALLS permission
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                if (telephonyManager != null) {
                    // Note: endCall() is deprecated and not available in newer Android versions
                    // This requires TelecomManager for proper call control
                    
                    WritableMap result = Arguments.createMap();
                    result.putBoolean("success", false);
                    result.putString("error", "Answer call requires TelecomManager integration");
                    result.putString("suggestion", "Use TelecomManagerModule for proper call control");
                    promise.resolve(result);
                } else {
                    promise.reject("TELEPHONY_ERROR", "TelephonyManager not available");
                }
            } else {
                promise.reject("VERSION_ERROR", "Answer call requires Android 8.0+ (API 26)");
            }
            
        } catch (SecurityException e) {
            Log.e(TAG, "Security exception answering call", e);
            promise.reject("PERMISSION_ERROR", "ANSWER_PHONE_CALLS permission required: " + e.getMessage());
        } catch (Exception e) {
            Log.e(TAG, "Error answering call", e);
            promise.reject("ANSWER_CALL_ERROR", e.getMessage());
        }
    }
    
    @ReactMethod
    public void rejectCall(Promise promise) {
        try {
            Log.d(TAG, "Attempting to reject call");
            
            if (!canAnswerCalls()) {
                promise.reject("PERMISSION_ERROR", "ANSWER_PHONE_CALLS permission required (Android 8.0+)");
                return;
            }
            
            // For Android 8.0+ with ANSWER_PHONE_CALLS permission
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                if (telephonyManager != null) {
                    // Note: endCall() is deprecated and not available in newer Android versions
                    // This requires TelecomManager for proper call control
                    
                    WritableMap result = Arguments.createMap();
                    result.putBoolean("success", false);
                    result.putString("error", "Reject call requires TelecomManager integration");
                    result.putString("suggestion", "Use TelecomManagerModule for proper call control");
                    promise.resolve(result);
                } else {
                    promise.reject("TELEPHONY_ERROR", "TelephonyManager not available");
                }
            } else {
                promise.reject("VERSION_ERROR", "Reject call requires Android 8.0+ (API 26)");
            }
            
        } catch (SecurityException e) {
            Log.e(TAG, "Security exception rejecting call", e);
            promise.reject("PERMISSION_ERROR", "ANSWER_PHONE_CALLS permission required: " + e.getMessage());
        } catch (Exception e) {
            Log.e(TAG, "Error rejecting call", e);
            promise.reject("REJECT_CALL_ERROR", e.getMessage());
        }
    }
    
    @ReactMethod
    public void endCall(Promise promise) {
        try {
            Log.d(TAG, "Attempting to end call");
            
            if (!canAnswerCalls()) {
                promise.reject("PERMISSION_ERROR", "ANSWER_PHONE_CALLS permission required (Android 8.0+)");
                return;
            }
            
            // For Android 8.0+ with ANSWER_PHONE_CALLS permission
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                if (telephonyManager != null) {
                    // Note: endCall() is deprecated and not available in newer Android versions
                    
                    WritableMap result = Arguments.createMap();
                    result.putBoolean("success", false);
                    result.putString("error", "End call may require system-level permissions");
                    result.putString("suggestion", "Use TelecomManagerModule for proper call control");
                    promise.resolve(result);
                } else {
                    promise.reject("TELEPHONY_ERROR", "TelephonyManager not available");
                }
            } else {
                promise.reject("VERSION_ERROR", "End call requires Android 8.0+ (API 26)");
            }
            
        } catch (SecurityException e) {
            Log.e(TAG, "Security exception ending call", e);
            promise.reject("PERMISSION_ERROR", "ANSWER_PHONE_CALLS permission required: " + e.getMessage());
        } catch (Exception e) {
            Log.e(TAG, "Error ending call", e);
            promise.reject("END_CALL_ERROR", e.getMessage());
        }
    }
    
    @ReactMethod
    public void getDeviceInfo(Promise promise) {
        try {
            WritableMap result = Arguments.createMap();
            result.putBoolean("success", true);
            result.putInt("sdkVersion", Build.VERSION.SDK_INT);
            result.putString("androidVersion", Build.VERSION.RELEASE);
            result.putString("manufacturer", Build.MANUFACTURER);
            result.putString("model", Build.MODEL);
            result.putBoolean("supportsAnswerCalls", Build.VERSION.SDK_INT >= Build.VERSION_CODES.O);
            result.putBoolean("hasCallPermission", hasCallPermission());
            result.putBoolean("canAnswerCalls", canAnswerCalls());
            
            if (telephonyManager != null) {
                result.putString("networkOperatorName", telephonyManager.getNetworkOperatorName());
                result.putString("simOperatorName", telephonyManager.getSimOperatorName());
                result.putBoolean("hasSimCard", telephonyManager.getSimState() == TelephonyManager.SIM_STATE_READY);
            }
            
            promise.resolve(result);
            
        } catch (Exception e) {
            Log.e(TAG, "Error getting device info", e);
            promise.reject("GET_DEVICE_INFO_ERROR", e.getMessage());
        }
    }
    
    private void setupCallStateReceiver() {
        callStateReceiver = new CallStateReceiver();
        IntentFilter filter = new IntentFilter();
        filter.addAction(TelephonyManager.ACTION_PHONE_STATE_CHANGED);
        filter.addAction(Intent.ACTION_NEW_OUTGOING_CALL);
        filter.addAction("android.intent.action.PHONE_STATE");
        
        // Add high priority to receive broadcasts early
        filter.setPriority(IntentFilter.SYSTEM_HIGH_PRIORITY);
        
        try {
            reactContext.registerReceiver(callStateReceiver, filter);
            Log.d(TAG, "CallStateReceiver registered with high priority");
        } catch (Exception e) {
            Log.e(TAG, "Error registering CallStateReceiver", e);
        }
    }
    
    private boolean hasCallPermission() {
        return reactContext.checkSelfPermission(android.Manifest.permission.READ_PHONE_STATE) 
            == android.content.pm.PackageManager.PERMISSION_GRANTED;
    }
    
    private boolean canAnswerCalls() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            return reactContext.checkSelfPermission(android.Manifest.permission.ANSWER_PHONE_CALLS) 
                == android.content.pm.PackageManager.PERMISSION_GRANTED;
        }
        return false;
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
    
    // Broadcast receiver for call state changes with high priority
    private class CallStateReceiver extends BroadcastReceiver {
        @Override
        public void onReceive(Context context, Intent intent) {
            try {
                String action = intent.getAction();
                Log.d(TAG, "High-priority broadcast received: " + action);
                
                WritableMap params = Arguments.createMap();
                params.putLong("timestamp", System.currentTimeMillis());
                params.putString("source", "PhoneStateManager");
                params.putString("action", action);
                params.putString("priority", "HIGH");
                
                if (TelephonyManager.ACTION_PHONE_STATE_CHANGED.equals(action)) {
                    String state = intent.getStringExtra(TelephonyManager.EXTRA_STATE);
                    String incomingNumber = intent.getStringExtra(TelephonyManager.EXTRA_INCOMING_NUMBER);
                    
                    params.putString("state", state != null ? state : "UNKNOWN");
                    if (incomingNumber != null && !incomingNumber.isEmpty()) {
                        params.putString("incomingNumber", incomingNumber);
                        params.putString("phoneNumber", incomingNumber);
                    }
                    
                    sendEvent("PhoneStateManagerEvent", params);
                    
                    // Send specific high-priority events
                    if (TelephonyManager.EXTRA_STATE_RINGING.equals(state)) {
                        params.putString("eventType", "INCOMING_CALL_PRIORITY");
                        sendEvent("IncomingCallPriority", params);
                    } else if (TelephonyManager.EXTRA_STATE_OFFHOOK.equals(state)) {
                        params.putString("eventType", "CALL_ANSWERED_PRIORITY");
                        sendEvent("CallAnsweredPriority", params);
                    } else if (TelephonyManager.EXTRA_STATE_IDLE.equals(state)) {
                        params.putString("eventType", "CALL_ENDED_PRIORITY");
                        sendEvent("CallEndedPriority", params);
                    }
                    
                } else if (Intent.ACTION_NEW_OUTGOING_CALL.equals(action)) {
                    String phoneNumber = intent.getStringExtra(Intent.EXTRA_PHONE_NUMBER);
                    params.putString("phoneNumber", phoneNumber != null ? phoneNumber : "");
                    params.putString("type", "outgoing");
                    params.putString("eventType", "OUTGOING_CALL_PRIORITY");
                    
                    sendEvent("OutgoingCallPriority", params);
                    sendEvent("PhoneStateManagerEvent", params);
                }
                
            } catch (Exception e) {
                Log.e(TAG, "Error in high-priority CallStateReceiver", e);
            }
        }
    }
}
