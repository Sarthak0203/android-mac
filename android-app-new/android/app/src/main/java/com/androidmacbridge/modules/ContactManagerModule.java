package com.androidmacbridge.modules;

import android.content.ContentResolver;
import android.content.Context;
import android.database.Cursor;
import android.provider.ContactsContract;
import android.util.Log;
import androidx.annotation.NonNull;

import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.ReadableMap;
import com.facebook.react.bridge.WritableArray;
import com.facebook.react.bridge.WritableMap;

public class ContactManagerModule extends ReactContextBaseJavaModule {
    
    private static final String MODULE_NAME = "ContactManager";
    private static final String TAG = "ContactManagerModule";
    private ReactApplicationContext reactContext;
    
    public ContactManagerModule(ReactApplicationContext reactContext) {
        super(reactContext);
        this.reactContext = reactContext;
    }
    
    @NonNull
    @Override
    public String getName() {
        return MODULE_NAME;
    }
    
    @ReactMethod
    public void getAllContacts(Promise promise) {
        try {
            Log.d(TAG, "Getting all contacts");
            
            if (!hasContactPermission()) {
                promise.reject("PERMISSION_ERROR", "READ_CONTACTS permission required");
                return;
            }
            
            WritableArray contacts = Arguments.createArray();
            ContentResolver cr = reactContext.getContentResolver();
            
            Cursor cursor = cr.query(
                ContactsContract.Contacts.CONTENT_URI,
                null,
                null,
                null,
                ContactsContract.Contacts.DISPLAY_NAME + " ASC"
            );
            
            if (cursor != null && cursor.getCount() > 0) {
                while (cursor.moveToNext()) {
                    String id = cursor.getString(cursor.getColumnIndex(ContactsContract.Contacts._ID));
                    String name = cursor.getString(cursor.getColumnIndex(ContactsContract.Contacts.DISPLAY_NAME));
                    String photoUri = cursor.getString(cursor.getColumnIndex(ContactsContract.Contacts.PHOTO_URI));
                    String thumbnailUri = cursor.getString(cursor.getColumnIndex(ContactsContract.Contacts.PHOTO_THUMBNAIL_URI));
                    
                    if (cursor.getInt(cursor.getColumnIndex(ContactsContract.Contacts.HAS_PHONE_NUMBER)) > 0) {
                        WritableMap contact = Arguments.createMap();
                        contact.putString("recordID", id);
                        contact.putString("displayName", name != null ? name : "Unknown");
                        if (photoUri != null) {
                            contact.putString("photoUri", photoUri);
                        }
                        if (thumbnailUri != null) {
                            contact.putString("thumbnailUri", thumbnailUri);
                        }
                        
                        // Get phone numbers
                        WritableArray phoneNumbers = getPhoneNumbers(cr, id);
                        contact.putArray("phoneNumbers", phoneNumbers);
                        
                        // Get email addresses
                        WritableArray emails = getEmailAddresses(cr, id);
                        contact.putArray("emails", emails);
                        
                        contacts.pushMap(contact);
                    }
                }
                cursor.close();
            }
            
            Log.d(TAG, "Retrieved " + contacts.size() + " contacts");
            promise.resolve(contacts);
            
        } catch (SecurityException e) {
            Log.e(TAG, "Security exception getting contacts", e);
            promise.reject("PERMISSION_ERROR", "READ_CONTACTS permission required: " + e.getMessage());
        } catch (Exception e) {
            Log.e(TAG, "Error getting contacts", e);
            promise.reject("GET_CONTACTS_ERROR", e.getMessage());
        }
    }
    
    @ReactMethod
    public void getContactByPhoneNumber(ReadableMap options, Promise promise) {
        try {
            String phoneNumber = options.getString("phoneNumber");
            Log.d(TAG, "Getting contact by phone number: " + phoneNumber);
            
            if (!hasContactPermission()) {
                promise.reject("PERMISSION_ERROR", "READ_CONTACTS permission required");
                return;
            }
            
            if (phoneNumber == null || phoneNumber.isEmpty()) {
                promise.reject("INVALID_PARAMETER", "Phone number is required");
                return;
            }
            
            WritableMap contact = findContactByPhoneNumber(phoneNumber);
            
            if (contact != null) {
                promise.resolve(contact);
            } else {
                WritableMap result = Arguments.createMap();
                result.putBoolean("found", false);
                result.putString("phoneNumber", phoneNumber);
                promise.resolve(result);
            }
            
        } catch (SecurityException e) {
            Log.e(TAG, "Security exception getting contact by phone", e);
            promise.reject("PERMISSION_ERROR", "READ_CONTACTS permission required: " + e.getMessage());
        } catch (Exception e) {
            Log.e(TAG, "Error getting contact by phone", e);
            promise.reject("GET_CONTACT_ERROR", e.getMessage());
        }
    }
    
    @ReactMethod
    public void searchContacts(ReadableMap options, Promise promise) {
        try {
            String query = options.getString("query");
            int limit = options.hasKey("limit") ? options.getInt("limit") : 50;
            
            Log.d(TAG, "Searching contacts: " + query + ", limit: " + limit);
            
            if (!hasContactPermission()) {
                promise.reject("PERMISSION_ERROR", "READ_CONTACTS permission required");
                return;
            }
            
            if (query == null || query.trim().isEmpty()) {
                promise.reject("INVALID_PARAMETER", "Search query is required");
                return;
            }
            
            WritableArray contacts = Arguments.createArray();
            ContentResolver cr = reactContext.getContentResolver();
            
            String selection = ContactsContract.Contacts.DISPLAY_NAME + " LIKE ? AND " +
                             ContactsContract.Contacts.HAS_PHONE_NUMBER + " > 0";
            String[] selectionArgs = new String[]{"%" + query + "%"};
            
            Cursor cursor = cr.query(
                ContactsContract.Contacts.CONTENT_URI,
                null,
                selection,
                selectionArgs,
                ContactsContract.Contacts.DISPLAY_NAME + " ASC LIMIT " + limit
            );
            
            if (cursor != null && cursor.getCount() > 0) {
                while (cursor.moveToNext()) {
                    String id = cursor.getString(cursor.getColumnIndex(ContactsContract.Contacts._ID));
                    String name = cursor.getString(cursor.getColumnIndex(ContactsContract.Contacts.DISPLAY_NAME));
                    String photoUri = cursor.getString(cursor.getColumnIndex(ContactsContract.Contacts.PHOTO_URI));
                    
                    WritableMap contact = Arguments.createMap();
                    contact.putString("recordID", id);
                    contact.putString("displayName", name != null ? name : "Unknown");
                    if (photoUri != null) {
                        contact.putString("photoUri", photoUri);
                    }
                    
                    // Get phone numbers
                    WritableArray phoneNumbers = getPhoneNumbers(cr, id);
                    contact.putArray("phoneNumbers", phoneNumbers);
                    
                    contacts.pushMap(contact);
                }
                cursor.close();
            }
            
            Log.d(TAG, "Found " + contacts.size() + " contacts matching: " + query);
            promise.resolve(contacts);
            
        } catch (SecurityException e) {
            Log.e(TAG, "Security exception searching contacts", e);
            promise.reject("PERMISSION_ERROR", "READ_CONTACTS permission required: " + e.getMessage());
        } catch (Exception e) {
            Log.e(TAG, "Error searching contacts", e);
            promise.reject("SEARCH_CONTACTS_ERROR", e.getMessage());
        }
    }
    
    @ReactMethod
    public void getContactsCount(Promise promise) {
        try {
            Log.d(TAG, "Getting contacts count");
            
            if (!hasContactPermission()) {
                promise.reject("PERMISSION_ERROR", "READ_CONTACTS permission required");
                return;
            }
            
            ContentResolver cr = reactContext.getContentResolver();
            
            Cursor cursor = cr.query(
                ContactsContract.Contacts.CONTENT_URI,
                new String[]{ContactsContract.Contacts._ID},
                ContactsContract.Contacts.HAS_PHONE_NUMBER + " > 0",
                null,
                null
            );
            
            int count = 0;
            if (cursor != null) {
                count = cursor.getCount();
                cursor.close();
            }
            
            WritableMap result = Arguments.createMap();
            result.putBoolean("success", true);
            result.putInt("count", count);
            promise.resolve(result);
            
        } catch (SecurityException e) {
            Log.e(TAG, "Security exception getting contacts count", e);
            promise.reject("PERMISSION_ERROR", "READ_CONTACTS permission required: " + e.getMessage());
        } catch (Exception e) {
            Log.e(TAG, "Error getting contacts count", e);
            promise.reject("GET_CONTACTS_COUNT_ERROR", e.getMessage());
        }
    }
    
    @ReactMethod
    public void formatPhoneNumber(ReadableMap options, Promise promise) {
        try {
            String phoneNumber = options.getString("phoneNumber");
            String countryCode = options.hasKey("countryCode") ? options.getString("countryCode") : "US";
            
            if (phoneNumber == null || phoneNumber.isEmpty()) {
                promise.reject("INVALID_PARAMETER", "Phone number is required");
                return;
            }
            
            // Simple phone number formatting
            String formattedNumber = formatPhoneNumberSimple(phoneNumber);
            
            WritableMap result = Arguments.createMap();
            result.putBoolean("success", true);
            result.putString("originalNumber", phoneNumber);
            result.putString("formattedNumber", formattedNumber);
            result.putString("normalizedNumber", normalizePhoneNumber(phoneNumber));
            promise.resolve(result);
            
        } catch (Exception e) {
            Log.e(TAG, "Error formatting phone number", e);
            promise.reject("FORMAT_PHONE_ERROR", e.getMessage());
        }
    }
    
    private WritableArray getPhoneNumbers(ContentResolver cr, String contactId) {
        WritableArray phoneNumbers = Arguments.createArray();
        
        Cursor phoneCursor = cr.query(
            ContactsContract.CommonDataKinds.Phone.CONTENT_URI,
            null,
            ContactsContract.CommonDataKinds.Phone.CONTACT_ID + " = ?",
            new String[]{contactId},
            null
        );
        
        if (phoneCursor != null) {
            while (phoneCursor.moveToNext()) {
                String phoneNumber = phoneCursor.getString(phoneCursor.getColumnIndex(ContactsContract.CommonDataKinds.Phone.NUMBER));
                int type = phoneCursor.getInt(phoneCursor.getColumnIndex(ContactsContract.CommonDataKinds.Phone.TYPE));
                String label = phoneCursor.getString(phoneCursor.getColumnIndex(ContactsContract.CommonDataKinds.Phone.LABEL));
                String typeLabel = ContactsContract.CommonDataKinds.Phone.getTypeLabel(
                    reactContext.getResources(), type, label).toString();
                
                WritableMap phone = Arguments.createMap();
                phone.putString("number", phoneNumber);
                phone.putString("normalizedNumber", normalizePhoneNumber(phoneNumber));
                phone.putInt("type", type);
                phone.putString("typeLabel", typeLabel);
                if (label != null) {
                    phone.putString("label", label);
                }
                
                phoneNumbers.pushMap(phone);
            }
            phoneCursor.close();
        }
        
        return phoneNumbers;
    }
    
    private WritableArray getEmailAddresses(ContentResolver cr, String contactId) {
        WritableArray emails = Arguments.createArray();
        
        Cursor emailCursor = cr.query(
            ContactsContract.CommonDataKinds.Email.CONTENT_URI,
            null,
            ContactsContract.CommonDataKinds.Email.CONTACT_ID + " = ?",
            new String[]{contactId},
            null
        );
        
        if (emailCursor != null) {
            while (emailCursor.moveToNext()) {
                String email = emailCursor.getString(emailCursor.getColumnIndex(ContactsContract.CommonDataKinds.Email.ADDRESS));
                int type = emailCursor.getInt(emailCursor.getColumnIndex(ContactsContract.CommonDataKinds.Email.TYPE));
                String label = emailCursor.getString(emailCursor.getColumnIndex(ContactsContract.CommonDataKinds.Email.LABEL));
                String typeLabel = ContactsContract.CommonDataKinds.Email.getTypeLabel(
                    reactContext.getResources(), type, label).toString();
                
                WritableMap emailMap = Arguments.createMap();
                emailMap.putString("address", email);
                emailMap.putInt("type", type);
                emailMap.putString("typeLabel", typeLabel);
                if (label != null) {
                    emailMap.putString("label", label);
                }
                
                emails.pushMap(emailMap);
            }
            emailCursor.close();
        }
        
        return emails;
    }
    
    private WritableMap findContactByPhoneNumber(String phoneNumber) {
        try {
            ContentResolver cr = reactContext.getContentResolver();
            String normalizedNumber = normalizePhoneNumber(phoneNumber);
            
            // Search by phone number
            Cursor phoneCursor = cr.query(
                ContactsContract.CommonDataKinds.Phone.CONTENT_URI,
                new String[]{
                    ContactsContract.CommonDataKinds.Phone.CONTACT_ID,
                    ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME,
                    ContactsContract.CommonDataKinds.Phone.NUMBER,
                    ContactsContract.CommonDataKinds.Phone.TYPE,
                    ContactsContract.CommonDataKinds.Phone.LABEL
                },
                ContactsContract.CommonDataKinds.Phone.NUMBER + " LIKE ?",
                new String[]{"%" + normalizedNumber + "%"},
                null
            );
            
            if (phoneCursor != null && phoneCursor.moveToFirst()) {
                String contactId = phoneCursor.getString(phoneCursor.getColumnIndex(ContactsContract.CommonDataKinds.Phone.CONTACT_ID));
                String displayName = phoneCursor.getString(phoneCursor.getColumnIndex(ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME));
                String number = phoneCursor.getString(phoneCursor.getColumnIndex(ContactsContract.CommonDataKinds.Phone.NUMBER));
                int type = phoneCursor.getInt(phoneCursor.getColumnIndex(ContactsContract.CommonDataKinds.Phone.TYPE));
                String label = phoneCursor.getString(phoneCursor.getColumnIndex(ContactsContract.CommonDataKinds.Phone.LABEL));
                
                phoneCursor.close();
                
                WritableMap contact = Arguments.createMap();
                contact.putBoolean("found", true);
                contact.putString("recordID", contactId);
                contact.putString("displayName", displayName != null ? displayName : "Unknown");
                contact.putString("phoneNumber", number);
                contact.putString("searchedNumber", phoneNumber);
                contact.putInt("phoneType", type);
                
                String typeLabel = ContactsContract.CommonDataKinds.Phone.getTypeLabel(
                    reactContext.getResources(), type, label).toString();
                contact.putString("phoneTypeLabel", typeLabel);
                
                // Get contact photo
                Cursor contactCursor = cr.query(
                    ContactsContract.Contacts.CONTENT_URI,
                    new String[]{ContactsContract.Contacts.PHOTO_URI, ContactsContract.Contacts.PHOTO_THUMBNAIL_URI},
                    ContactsContract.Contacts._ID + " = ?",
                    new String[]{contactId},
                    null
                );
                
                if (contactCursor != null && contactCursor.moveToFirst()) {
                    String photoUri = contactCursor.getString(contactCursor.getColumnIndex(ContactsContract.Contacts.PHOTO_URI));
                    String thumbnailUri = contactCursor.getString(contactCursor.getColumnIndex(ContactsContract.Contacts.PHOTO_THUMBNAIL_URI));
                    
                    if (photoUri != null) {
                        contact.putString("photoUri", photoUri);
                    }
                    if (thumbnailUri != null) {
                        contact.putString("thumbnailUri", thumbnailUri);
                    }
                    contactCursor.close();
                }
                
                return contact;
            }
            
            if (phoneCursor != null) {
                phoneCursor.close();
            }
            
        } catch (Exception e) {
            Log.e(TAG, "Error finding contact by phone number", e);
        }
        
        return null;
    }
    
    private String normalizePhoneNumber(String phoneNumber) {
        if (phoneNumber == null) return "";
        // Remove all non-digit characters except +
        return phoneNumber.replaceAll("[^\\d+]", "");
    }
    
    private String formatPhoneNumberSimple(String phoneNumber) {
        if (phoneNumber == null) return "";
        
        String normalized = normalizePhoneNumber(phoneNumber);
        
        // Simple US phone number formatting
        if (normalized.length() == 10) {
            return String.format("(%s) %s-%s",
                normalized.substring(0, 3),
                normalized.substring(3, 6),
                normalized.substring(6, 10));
        } else if (normalized.length() == 11 && normalized.startsWith("1")) {
            return String.format("+1 (%s) %s-%s",
                normalized.substring(1, 4),
                normalized.substring(4, 7),
                normalized.substring(7, 11));
        }
        
        return phoneNumber; // Return original if no formatting applies
    }
    
    private boolean hasContactPermission() {
        return reactContext.checkSelfPermission(android.Manifest.permission.READ_CONTACTS) 
            == android.content.pm.PackageManager.PERMISSION_GRANTED;
    }
}
