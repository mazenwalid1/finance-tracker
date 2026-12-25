package io.github.mazenwalid1.financetracker;

import android.Manifest;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.Settings;
import android.provider.Telephony;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;

/** Reads received SMS from companies. It never changes or sends messages. */
@CapacitorPlugin(name = "BankSms", permissions = @Permission(alias = "sms", strings = { Manifest.permission.READ_SMS }))
public class BankSmsPlugin extends Plugin {

    /** Messages received after `since` (milliseconds), oldest first. */
    @PluginMethod
    public void getMessages(PluginCall call) {
        if (getPermissionState("sms") != PermissionState.GRANTED) {
            call.reject("SMS permission is not granted.");
            return;
        }

        long since = call.getLong("since", 0L);
        String[] columns = { Telephony.Sms.ADDRESS, Telephony.Sms.BODY, Telephony.Sms.DATE };
        JSArray messages = new JSArray();
        try (
            Cursor cursor = getContext()
                .getContentResolver()
                .query(
                    Telephony.Sms.Inbox.CONTENT_URI,
                    columns,
                    Telephony.Sms.DATE + " > ?",
                    new String[] { String.valueOf(since) },
                    Telephony.Sms.DATE + " ASC"
                )
        ) {
            if (cursor == null) {
                call.reject("Messages are not available.");
                return;
            }
            while (cursor.moveToNext()) {
                String sender = cursor.getString(0);
                String text = cursor.getString(1);
                if (sender == null || text == null || isPersonal(sender)) continue;
                JSObject message = new JSObject();
                message.put("sender", sender);
                message.put("text", text);
                message.put("date", cursor.getLong(2));
                messages.put(message);
            }
        } catch (RuntimeException error) {
            call.reject("Messages could not be read.", error);
            return;
        }

        JSObject result = new JSObject();
        result.put("messages", messages);
        call.resolve(result);
    }

    /** Opens this app's page in the phone's settings. */
    @PluginMethod
    public void openSettings(PluginCall call) {
        Uri app = Uri.fromParts("package", getContext().getPackageName(), null);
        getActivity().startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, app));
        call.resolve();
    }

    /** Banks send from a name or a short code, people from a full phone number. */
    static boolean isPersonal(String sender) {
        return sender.replaceAll("[\\s()-]", "").matches("\\+?\\d{7,}");
    }
}
