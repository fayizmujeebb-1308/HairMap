package com.hairmap.app2;

import android.content.ContentValues;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;
import android.util.Base64;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.OutputStream;

@CapacitorPlugin(name = "HairMapResults")
public class HairMapResultsPlugin extends Plugin {
    @PluginMethod
    public void saveReport(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) { call.reject("Saving reports requires Android 10 or later."); return; }
        String encoded = call.getString("base64");
        if (encoded == null || encoded.length() > 12 * 1024 * 1024) { call.reject("Invalid report."); return; }
        Uri item = null;
        try {
            byte[] bytes = Base64.decode(encoded, Base64.DEFAULT);
            if (bytes.length < 5 || bytes.length > 8 * 1024 * 1024 || bytes[0] != '%' || bytes[1] != 'P' || bytes[2] != 'D' || bytes[3] != 'F' || bytes[4] != '-') { call.reject("Invalid PDF report."); return; }
            ContentValues values = new ContentValues();
            values.put(MediaStore.MediaColumns.DISPLAY_NAME, "HairMap-appointment-" + System.currentTimeMillis() + ".pdf");
            values.put(MediaStore.MediaColumns.MIME_TYPE, "application/pdf");
            values.put(MediaStore.MediaColumns.RELATIVE_PATH, "Download/HairMap");
            values.put(MediaStore.MediaColumns.IS_PENDING, 1);
            item = getContext().getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
            if (item == null) throw new Exception();
            try (OutputStream output = getContext().getContentResolver().openOutputStream(item)) { if (output == null) throw new Exception(); output.write(bytes); }
            ContentValues ready = new ContentValues(); ready.put(MediaStore.MediaColumns.IS_PENDING, 0);
            getContext().getContentResolver().update(item, ready, null, null);
            call.resolve();
        } catch (Exception ignored) {
            if (item != null) { try { getContext().getContentResolver().delete(item, null, null); } catch (Exception cleanupError) { /* Roll back our pending report only. */ } }
            call.reject("The report could not be saved. Check device storage and try again.");
        }
    }
    @PluginMethod
    public void saveCollage(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            call.reject("Saving collages requires Android 10 or later. You can still view your result here."); return;
        }
        String encoded = call.getString("base64");
        if (encoded == null || encoded.length() > 12 * 1024 * 1024) { call.reject("Invalid collage image."); return; }
        Uri item = null;
        try {
            byte[] bytes = Base64.decode(encoded, Base64.DEFAULT);
            if (bytes.length < 3 || bytes.length > 8 * 1024 * 1024 || (bytes[0] & 255) != 255 || (bytes[1] & 255) != 216 || (bytes[2] & 255) != 255) {
                call.reject("Invalid JPEG collage."); return;
            }
            ContentValues values = new ContentValues();
            values.put(MediaStore.Images.Media.DISPLAY_NAME, "HairMap-" + System.currentTimeMillis() + ".jpg");
            values.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
            values.put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/HairMap");
            values.put(MediaStore.Images.Media.IS_PENDING, 1);
            item = getContext().getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
            if (item == null) throw new Exception();
            try (OutputStream output = getContext().getContentResolver().openOutputStream(item)) {
                if (output == null) throw new Exception();
                output.write(bytes);
            }
            ContentValues ready = new ContentValues();
            ready.put(MediaStore.Images.Media.IS_PENDING, 0);
            getContext().getContentResolver().update(item, ready, null, null);
            call.resolve();
        } catch (Exception ignored) {
            if (item != null) {
                try { getContext().getContentResolver().delete(item, null, null); } catch (Exception cleanupError) { /* Best-effort rollback of our pending image. */ }
            }
            call.reject("The collage could not be saved. Check your device storage and try again.");
        }
    }
}
