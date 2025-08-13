package com.androidmacbridge.modules;

import android.content.Context;
import android.telecom.TelecomManager;
import android.telecom.Call;
import android.telecom.CallAudioState;
import android.telecom.Connection;
import android.telecom.ConnectionRequest;
import android.telecom.ConnectionService;
import android.telecom.DisconnectCause;
import android.telecom.PhoneAccount;
import android.telecom.PhoneAccountHandle;
import android.telecom.VideoProfile;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.util.Log;
import androidx.annotation.NonNull;

import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.ReadableMap;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.modules.core.DeviceEventManagerModule;

public class TelecomManagerModule extends ReactContextBaseJavaModule {
    
    private static final String MODULE_NAME = "TelecomManager";
    private static final String TAG = "TelecomManagerModule";
    private TelecomManager telecomManager;
    private ReactApplicationContext reactContext;
    private CallConnectionService connectionService;
    
    public TelecomManagerModule(ReactApplicationContext reactContext) {
        super(reactContext);
        this.reactContext = reactContext;
        this.telecomManager = (TelecomManager) reactContext.getSystemService(Context.TELECOM_SERVICE);
        this.connectionService = new CallConnectionService();
        this.connectionService.setReactContext(reactContext);
    }
    
    @NonNull
    @Override
    public String getName() {
        return MODULE_NAME;
    }
    
    // ========================================================================
    // CALL CONTROL METHODS
    // ========================================================================
    
    @ReactMethod
    public void placeCall(ReadableMap options, Promise promise) {
        try {
            String phoneNumber = options.getString("phoneNumber");
            boolean videoCall = options.hasKey("videoCall") ? options.getBoolean("videoCall") : false;
            
            Log.d(TAG, "Placing call to: " + phoneNumber + ", video: " + videoCall);
            
            Bundle extras = new Bundle();
            if (options.hasKey("extras")) {
                ReadableMap extrasMap = options.getMap("extras");
                // Convert ReadableMap to Bundle if needed
            }
            
            Uri callUri = Uri.fromParts("tel", phoneNumber, null);
            Bundle callExtras = new Bundle();
            callExtras.putInt(TelecomManager.EXTRA_START_CALL_WITH_VIDEO_STATE,
                videoCall ? VideoProfile.STATE_BIDIRECTIONAL : VideoProfile.STATE_AUDIO_ONLY);
            
            telecomManager.placeCall(callUri, callExtras);
            
            WritableMap result = Arguments.createMap();
            result.putBoolean("success", true);
            result.putString("callId", "call_" + System.currentTimeMillis());
            promise.resolve(result);
            
        } catch (SecurityException e) {
            Log.e(TAG, "Security exception placing call", e);
            promise.reject("PERMISSION_ERROR", "Phone permission required: " + e.getMessage());
        } catch (Exception e) {
            Log.e(TAG, "Error placing call", e);
            promise.reject("PLACE_CALL_ERROR", e.getMessage());
        }
    }
    
    @ReactMethod
    public void answerCall(ReadableMap options, Promise promise) {
        try {
            String callId = options.hasKey("callId") ? options.getString("callId") : null;
            String videoState = options.hasKey("videoState") ? options.getString("videoState") : "AUDIO_ONLY";
            
            Log.d(TAG, "Answering call: " + callId);
            
            // Get the active call and answer it
            Call activeCall = getActiveCall();
            if (activeCall != null) {
                int videoStateInt = videoState.equals("BIDIRECTIONAL") ? 
                    VideoProfile.STATE_BIDIRECTIONAL : VideoProfile.STATE_AUDIO_ONLY;
                    
                activeCall.answer(videoStateInt);
                
                WritableMap result = Arguments.createMap();
                result.putBoolean("success", true);
                promise.resolve(result);
            } else {
                promise.reject("NO_ACTIVE_CALL", "No active call to answer");
            }
            
        } catch (SecurityException e) {
            Log.e(TAG, "Security exception answering call", e);
            promise.reject("PERMISSION_ERROR", "Phone permission required: " + e.getMessage());
        } catch (Exception e) {
            Log.e(TAG, "Error answering call", e);
            promise.reject("ANSWER_CALL_ERROR", e.getMessage());
        }
    }
    
    @ReactMethod
    public void rejectCall(ReadableMap options, Promise promise) {
        try {
            String callId = options.hasKey("callId") ? options.getString("callId") : null;
            String rejectReason = options.hasKey("rejectReason") ? options.getString("rejectReason") : "USER_DECLINED";
            
            Log.d(TAG, "Rejecting call: " + callId);
            
            Call activeCall = getActiveCall();
            if (activeCall != null) {
                activeCall.reject(false, null);
                
                WritableMap result = Arguments.createMap();
                result.putBoolean("success", true);
                promise.resolve(result);
            } else {
                promise.reject("NO_ACTIVE_CALL", "No active call to reject");
            }
            
        } catch (SecurityException e) {
            Log.e(TAG, "Security exception rejecting call", e);
            promise.reject("PERMISSION_ERROR", "Phone permission required: " + e.getMessage());
        } catch (Exception e) {
            Log.e(TAG, "Error rejecting call", e);
            promise.reject("REJECT_CALL_ERROR", e.getMessage());
        }
    }
    
    @ReactMethod
    public void disconnectCall(ReadableMap options, Promise promise) {
        try {
            String callId = options.hasKey("callId") ? options.getString("callId") : null;
            
            Log.d(TAG, "Disconnecting call: " + callId);
            
            Call activeCall = getActiveCall();
            if (activeCall != null) {
                activeCall.disconnect();
                
                WritableMap result = Arguments.createMap();
                result.putBoolean("success", true);
                promise.resolve(result);
            } else {
                promise.reject("NO_ACTIVE_CALL", "No active call to disconnect");
            }
            
        } catch (SecurityException e) {
            Log.e(TAG, "Security exception disconnecting call", e);
            promise.reject("PERMISSION_ERROR", "Phone permission required: " + e.getMessage());
        } catch (Exception e) {
            Log.e(TAG, "Error disconnecting call", e);
            promise.reject("DISCONNECT_CALL_ERROR", e.getMessage());
        }
    }
    
    @ReactMethod
    public void holdCall(ReadableMap options, Promise promise) {
        try {
            String callId = options.hasKey("callId") ? options.getString("callId") : null;
            
            Log.d(TAG, "Holding call: " + callId);
            
            Call activeCall = getActiveCall();
            if (activeCall != null) {
                activeCall.hold();
                
                WritableMap result = Arguments.createMap();
                result.putBoolean("success", true);
                promise.resolve(result);
            } else {
                promise.reject("NO_ACTIVE_CALL", "No active call to hold");
            }
            
        } catch (SecurityException e) {
            Log.e(TAG, "Security exception holding call", e);
            promise.reject("PERMISSION_ERROR", "Phone permission required: " + e.getMessage());
        } catch (Exception e) {
            Log.e(TAG, "Error holding call", e);
            promise.reject("HOLD_CALL_ERROR", e.getMessage());
        }
    }
    
    @ReactMethod
    public void unholdCall(ReadableMap options, Promise promise) {
        try {
            String callId = options.hasKey("callId") ? options.getString("callId") : null;
            
            Log.d(TAG, "Unholding call: " + callId);
            
            Call activeCall = getActiveCall();
            if (activeCall != null) {
                activeCall.unhold();
                
                WritableMap result = Arguments.createMap();
                result.putBoolean("success", true);
                promise.resolve(result);
            } else {
                promise.reject("NO_ACTIVE_CALL", "No active call to unhold");
            }
            
        } catch (SecurityException e) {
            Log.e(TAG, "Security exception unholding call", e);
            promise.reject("PERMISSION_ERROR", "Phone permission required: " + e.getMessage());
        } catch (Exception e) {
            Log.e(TAG, "Error unholding call", e);
            promise.reject("UNHOLD_CALL_ERROR", e.getMessage());
        }
    }
    
    @ReactMethod
    public void setMuted(ReadableMap options, Promise promise) {
        try {
            boolean muted = options.getBoolean("muted");
            
            Log.d(TAG, "Setting mute to: " + muted);
            
            Call activeCall = getActiveCall();
            if (activeCall != null) {
                // Note: CallAudioState methods are deprecated in newer Android versions
                // This is a placeholder implementation
                try {
                    // We can only attempt to set mute through the call itself
                    // The actual audio state management has changed in newer Android versions
                    WritableMap result = Arguments.createMap();
                    result.putBoolean("success", false);
                    result.putString("error", "Audio state management deprecated");
                    result.putString("suggestion", "Use system audio controls");
                    promise.resolve(result);
                } catch (Exception e) {
                    WritableMap result = Arguments.createMap();
                    result.putBoolean("success", false);
                    result.putString("error", "Failed to access audio state: " + e.getMessage());
                    promise.resolve(result);
                }
            } else {
                promise.reject("NO_ACTIVE_CALL", "No active call to mute");
            }
            
        } catch (SecurityException e) {
            Log.e(TAG, "Security exception setting mute", e);
            promise.reject("PERMISSION_ERROR", "Phone permission required: " + e.getMessage());
        } catch (Exception e) {
            Log.e(TAG, "Error setting mute", e);
            promise.reject("MUTE_CALL_ERROR", e.getMessage());
        }
    }
    
    @ReactMethod
    public void playDtmfTone(ReadableMap options, Promise promise) {
        try {
            String callId = options.hasKey("callId") ? options.getString("callId") : null;
            String digit = options.getString("digit");
            
            Log.d(TAG, "Playing DTMF tone: " + digit);
            
            Call activeCall = getActiveCall();
            if (activeCall != null && digit != null && digit.length() > 0) {
                activeCall.playDtmfTone(digit.charAt(0));
                
                WritableMap result = Arguments.createMap();
                result.putBoolean("success", true);
                promise.resolve(result);
            } else {
                promise.reject("NO_ACTIVE_CALL", "No active call for DTMF");
            }
            
        } catch (SecurityException e) {
            Log.e(TAG, "Security exception playing DTMF", e);
            promise.reject("PERMISSION_ERROR", "Phone permission required: " + e.getMessage());
        } catch (Exception e) {
            Log.e(TAG, "Error playing DTMF", e);
            promise.reject("DTMF_ERROR", e.getMessage());
        }
    }
    
    @ReactMethod
    public void setAudioRoute(ReadableMap options, Promise promise) {
        try {
            String route = options.getString("route");
            
            Log.d(TAG, "Setting audio route to: " + route);
            
            Call activeCall = getActiveCall();
            if (activeCall != null) {
                // Note: CallAudioState methods are deprecated in newer Android versions
                try {
                    int routeInt = getAudioRouteInt(route);
                    // Audio route management has changed in newer Android versions
                    
                    WritableMap result = Arguments.createMap();
                    result.putBoolean("success", false);
                    result.putString("error", "Audio route management deprecated");
                    result.putString("suggestion", "Use system audio controls");
                    promise.resolve(result);
                } catch (Exception e) {
                    WritableMap result = Arguments.createMap();
                    result.putBoolean("success", false);
                    result.putString("error", "Failed to set audio route: " + e.getMessage());
                    promise.resolve(result);
                }
            } else {
                promise.reject("NO_ACTIVE_CALL", "No active call for audio route");
            }
            
        } catch (SecurityException e) {
            Log.e(TAG, "Security exception setting audio route", e);
            promise.reject("PERMISSION_ERROR", "Phone permission required: " + e.getMessage());
        } catch (Exception e) {
            Log.e(TAG, "Error setting audio route", e);
            promise.reject("AUDIO_ROUTE_ERROR", e.getMessage());
        }
    }
    
    @ReactMethod
    public void getCallState(Promise promise) {
        try {
            Call activeCall = getActiveCall();
            WritableMap result = Arguments.createMap();
            
            if (activeCall != null) {
                result.putBoolean("hasActiveCall", true);
                result.putString("callState", getCallStateString(activeCall.getDetails().getState()));
                
                // Note: CallAudioState methods are deprecated in newer Android versions
                result.putBoolean("isMuted", false);
                result.putString("audioRoute", "UNKNOWN");
                result.putString("note", "Audio state methods deprecated");
            } else {
                result.putBoolean("hasActiveCall", false);
            }
            
            promise.resolve(result);
            
        } catch (Exception e) {
            Log.e(TAG, "Error getting call state", e);
            promise.reject("GET_CALL_STATE_ERROR", e.getMessage());
        }
    }
    
    // ========================================================================
    // HELPER METHODS
    // ========================================================================
    
    private Call getActiveCall() {
        // Implementation to get the currently active call
        // This requires maintaining call state in the connection service
        return connectionService.getActiveCall();
    }
    
    private int getAudioRouteInt(String route) {
        if (route == null) return CallAudioState.ROUTE_EARPIECE;
        
        switch (route) {
            case "EARPIECE":
                return CallAudioState.ROUTE_EARPIECE;
            case "SPEAKER":
                return CallAudioState.ROUTE_SPEAKER;
            case "BLUETOOTH":
                return CallAudioState.ROUTE_BLUETOOTH;
            case "WIRED_HEADSET":
                return CallAudioState.ROUTE_WIRED_HEADSET;
            default:
                return CallAudioState.ROUTE_EARPIECE;
        }
    }
    
    private String getAudioRouteString(int route) {
        switch (route) {
            case CallAudioState.ROUTE_EARPIECE:
                return "EARPIECE";
            case CallAudioState.ROUTE_SPEAKER:
                return "SPEAKER";
            case CallAudioState.ROUTE_BLUETOOTH:
                return "BLUETOOTH";
            case CallAudioState.ROUTE_WIRED_HEADSET:
                return "WIRED_HEADSET";
            default:
                return "UNKNOWN";
        }
    }
    
    private String getCallStateString(int state) {
        switch (state) {
            case Call.STATE_NEW:
                return "NEW";
            case Call.STATE_RINGING:
                return "RINGING";
            case Call.STATE_DIALING:
                return "DIALING";
            case Call.STATE_ACTIVE:
                return "ACTIVE";
            case Call.STATE_HOLDING:
                return "HOLDING";
            case Call.STATE_DISCONNECTED:
                return "DISCONNECTED";
            case Call.STATE_CONNECTING:
                return "CONNECTING";
            case Call.STATE_DISCONNECTING:
                return "DISCONNECTING";
            default:
                return "UNKNOWN";
        }
    }
    
    private void sendEvent(String eventName, WritableMap params) {
        reactContext
            .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter.class)
            .emit(eventName, params);
    }
}
