package com.androidmacbridge.modules;

import android.content.Context;
import android.telecom.Connection;
import android.telecom.ConnectionRequest;
import android.telecom.ConnectionService;
import android.telecom.DisconnectCause;
import android.telecom.PhoneAccountHandle;
import android.telecom.Call;
import android.telecom.CallAudioState;
import android.telecom.TelecomManager;
import android.util.Log;
import android.os.Bundle;

import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.modules.core.DeviceEventManagerModule;

public class CallConnectionService extends ConnectionService {
    
    private static final String TAG = "CallConnectionService";
    private static Call activeCall;
    private static ReactApplicationContext reactContext;
    private static CallConnection currentConnection;
    
    public void setReactContext(ReactApplicationContext context) {
        reactContext = context;
    }
    
    @Override
    public Connection onCreateIncomingConnection(PhoneAccountHandle connectionManagerPhoneAccount, ConnectionRequest request) {
        Log.d(TAG, "onCreateIncomingConnection");
        
        CallConnection connection = new CallConnection(reactContext);
        connection.setConnectionProperties(Connection.PROPERTY_SELF_MANAGED);
        connection.setAddress(request.getAddress(), TelecomManager.PRESENTATION_ALLOWED);
        connection.setCallerDisplayName("Incoming Call", TelecomManager.PRESENTATION_ALLOWED);
        connection.setRinging();
        
        currentConnection = connection;
        return connection;
    }
    
    @Override
    public Connection onCreateOutgoingConnection(PhoneAccountHandle connectionManagerPhoneAccount, ConnectionRequest request) {
        Log.d(TAG, "onCreateOutgoingConnection");
        
        CallConnection connection = new CallConnection(reactContext);
        connection.setConnectionProperties(Connection.PROPERTY_SELF_MANAGED);
        connection.setAddress(request.getAddress(), TelecomManager.PRESENTATION_ALLOWED);
        connection.setCallerDisplayName("Outgoing Call", TelecomManager.PRESENTATION_ALLOWED);
        connection.setDialing();
        
        currentConnection = connection;
        return connection;
    }
    
    @Override
    public void onCreateIncomingConnectionFailed(PhoneAccountHandle connectionManagerPhoneAccount, ConnectionRequest request) {
        Log.e(TAG, "onCreateIncomingConnectionFailed");
        super.onCreateIncomingConnectionFailed(connectionManagerPhoneAccount, request);
        
        if (reactContext != null) {
            WritableMap params = Arguments.createMap();
            params.putString("event", "incoming_connection_failed");
            params.putLong("timestamp", System.currentTimeMillis());
            sendEvent("CallConnectionEvent", params);
        }
    }
    
    @Override
    public void onCreateOutgoingConnectionFailed(PhoneAccountHandle connectionManagerPhoneAccount, ConnectionRequest request) {
        Log.e(TAG, "onCreateOutgoingConnectionFailed");
        super.onCreateOutgoingConnectionFailed(connectionManagerPhoneAccount, request);
        
        if (reactContext != null) {
            WritableMap params = Arguments.createMap();
            params.putString("event", "outgoing_connection_failed");
            params.putLong("timestamp", System.currentTimeMillis());
            sendEvent("CallConnectionEvent", params);
        }
    }
    
    public Call getActiveCall() {
        return activeCall;
    }
    
    public static void setActiveCall(Call call) {
        activeCall = call;
    }
    
    public CallConnection getCurrentConnection() {
        return currentConnection;
    }
    
    public boolean isCallActive() {
        return currentConnection != null && 
               (currentConnection.getState() == Connection.STATE_ACTIVE ||
                currentConnection.getState() == Connection.STATE_RINGING ||
                currentConnection.getState() == Connection.STATE_DIALING);
    }
    
    public boolean canAnswer() {
        return currentConnection != null && currentConnection.getState() == Connection.STATE_RINGING;
    }
    
    public boolean canDecline() {
        return currentConnection != null && currentConnection.getState() == Connection.STATE_RINGING;
    }
    
    public boolean canEnd() {
        return currentConnection != null && 
               (currentConnection.getState() == Connection.STATE_ACTIVE ||
                currentConnection.getState() == Connection.STATE_DIALING ||
                currentConnection.getState() == Connection.STATE_RINGING);
    }
    
    public boolean canHold() {
        return currentConnection != null && currentConnection.getState() == Connection.STATE_ACTIVE;
    }
    
    public boolean canResume() {
        return currentConnection != null && currentConnection.getState() == Connection.STATE_HOLDING;
    }
    
    private static void sendEvent(String eventName, WritableMap params) {
        if (reactContext != null) {
            try {
                reactContext
                    .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter.class)
                    .emit(eventName, params);
            } catch (Exception e) {
                Log.e(TAG, "Error sending event: " + eventName, e);
            }
        }
    }
    
    // Custom Connection class
    public static class CallConnection extends Connection {
        
        private ReactApplicationContext reactContext;
        private boolean isMuted = false;
        private boolean isOnHold = false;
        
        public CallConnection(ReactApplicationContext context) {
            this.reactContext = context;
        }
        
        @Override
        public void onAnswer() {
            super.onAnswer();
            Log.d(TAG, "Call answered");
            setActive();
            
            if (reactContext != null) {
                WritableMap params = Arguments.createMap();
                params.putString("event", "call_answered");
                params.putString("state", "ACTIVE");
                params.putLong("timestamp", System.currentTimeMillis());
                sendEvent("CallConnectionEvent", params);
            }
        }
        
        @Override
        public void onAnswer(int videoState) {
            super.onAnswer(videoState);
            Log.d(TAG, "Call answered with video state: " + videoState);
            setActive();
            
            if (reactContext != null) {
                WritableMap params = Arguments.createMap();
                params.putString("event", "call_answered");
                params.putString("state", "ACTIVE");
                params.putInt("videoState", videoState);
                params.putLong("timestamp", System.currentTimeMillis());
                sendEvent("CallConnectionEvent", params);
            }
        }
        
        @Override
        public void onReject() {
            super.onReject();
            Log.d(TAG, "Call rejected");
            setDisconnected(new DisconnectCause(DisconnectCause.REJECTED));
            destroy();
            
            if (reactContext != null) {
                WritableMap params = Arguments.createMap();
                params.putString("event", "call_rejected");
                params.putString("state", "DISCONNECTED");
                params.putString("reason", "REJECTED");
                params.putLong("timestamp", System.currentTimeMillis());
                sendEvent("CallConnectionEvent", params);
            }
        }
        
        @Override
        public void onReject(String replyMessage) {
            super.onReject(replyMessage);
            Log.d(TAG, "Call rejected with message: " + replyMessage);
            setDisconnected(new DisconnectCause(DisconnectCause.REJECTED, replyMessage));
            destroy();
            
            if (reactContext != null) {
                WritableMap params = Arguments.createMap();
                params.putString("event", "call_rejected");
                params.putString("state", "DISCONNECTED");
                params.putString("reason", "REJECTED");
                params.putString("replyMessage", replyMessage);
                params.putLong("timestamp", System.currentTimeMillis());
                sendEvent("CallConnectionEvent", params);
            }
        }
        
        @Override
        public void onDisconnect() {
            super.onDisconnect();
            Log.d(TAG, "Call disconnected");
            setDisconnected(new DisconnectCause(DisconnectCause.LOCAL));
            destroy();
            
            if (reactContext != null) {
                WritableMap params = Arguments.createMap();
                params.putString("event", "call_disconnected");
                params.putString("state", "DISCONNECTED");
                params.putString("reason", "LOCAL");
                params.putLong("timestamp", System.currentTimeMillis());
                sendEvent("CallConnectionEvent", params);
            }
        }
        
        @Override
        public void onAbort() {
            super.onAbort();
            Log.d(TAG, "Call aborted");
            setDisconnected(new DisconnectCause(DisconnectCause.CANCELED));
            destroy();
            
            if (reactContext != null) {
                WritableMap params = Arguments.createMap();
                params.putString("event", "call_aborted");
                params.putString("state", "DISCONNECTED");
                params.putString("reason", "CANCELED");
                params.putLong("timestamp", System.currentTimeMillis());
                sendEvent("CallConnectionEvent", params);
            }
        }
        
        @Override
        public void onHold() {
            super.onHold();
            Log.d(TAG, "Call held");
            setOnHold();
            isOnHold = true;
            
            if (reactContext != null) {
                WritableMap params = Arguments.createMap();
                params.putString("event", "call_held");
                params.putString("state", "HOLDING");
                params.putBoolean("isOnHold", true);
                params.putLong("timestamp", System.currentTimeMillis());
                sendEvent("CallConnectionEvent", params);
            }
        }
        
        @Override
        public void onUnhold() {
            super.onUnhold();
            Log.d(TAG, "Call unheld");
            setActive();
            isOnHold = false;
            
            if (reactContext != null) {
                WritableMap params = Arguments.createMap();
                params.putString("event", "call_resumed");
                params.putString("state", "ACTIVE");
                params.putBoolean("isOnHold", false);
                params.putLong("timestamp", System.currentTimeMillis());
                sendEvent("CallConnectionEvent", params);
            }
        }
        
        @Override
        public void onPlayDtmfTone(char c) {
            super.onPlayDtmfTone(c);
            Log.d(TAG, "DTMF tone played: " + c);
            
            if (reactContext != null) {
                WritableMap params = Arguments.createMap();
                params.putString("event", "dtmf_sent");
                params.putString("digit", String.valueOf(c));
                params.putLong("timestamp", System.currentTimeMillis());
                sendEvent("CallConnectionEvent", params);
            }
        }
        
        @Override
        public void onStopDtmfTone() {
            super.onStopDtmfTone();
            Log.d(TAG, "DTMF tone stopped");
            
            if (reactContext != null) {
                WritableMap params = Arguments.createMap();
                params.putString("event", "dtmf_stopped");
                params.putLong("timestamp", System.currentTimeMillis());
                sendEvent("CallConnectionEvent", params);
            }
        }
        
        @Override
        public void onCallAudioStateChanged(CallAudioState state) {
            super.onCallAudioStateChanged(state);
            Log.d(TAG, "Audio state changed: " + state.toString());
            
            isMuted = state.isMuted();
            
            if (reactContext != null) {
                WritableMap params = Arguments.createMap();
                params.putString("event", "audio_state_changed");
                params.putBoolean("muted", state.isMuted());
                params.putInt("route", state.getRoute());
                params.putString("routeName", getAudioRouteName(state.getRoute()));
                params.putInt("supportedRoutes", state.getSupportedRouteMask());
                params.putLong("timestamp", System.currentTimeMillis());
                sendEvent("CallConnectionEvent", params);
            }
        }
        
        @Override
        public void onStateChanged(int state) {
            super.onStateChanged(state);
            Log.d(TAG, "Connection state changed: " + state);
            
            if (reactContext != null) {
                WritableMap params = Arguments.createMap();
                params.putString("event", "connection_state_changed");
                params.putInt("state", state);
                params.putString("stateName", getStateName(state));
                params.putLong("timestamp", System.currentTimeMillis());
                sendEvent("CallConnectionEvent", params);
            }
        }
        
        public boolean isMuted() {
            return isMuted;
        }
        
        public boolean isOnHold() {
            return isOnHold;
        }
        
        private String getAudioRouteName(int route) {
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
        
        private String getStateName(int state) {
            switch (state) {
                case Connection.STATE_NEW:
                    return "NEW";
                case Connection.STATE_RINGING:
                    return "RINGING";
                case Connection.STATE_DIALING:
                    return "DIALING";
                case Connection.STATE_ACTIVE:
                    return "ACTIVE";
                case Connection.STATE_HOLDING:
                    return "HOLDING";
                case Connection.STATE_DISCONNECTED:
                    return "DISCONNECTED";
                default:
                    return "UNKNOWN";
            }
        }
    }
}
