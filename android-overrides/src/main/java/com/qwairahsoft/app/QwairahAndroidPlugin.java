package com.qwairahsoft.app;

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.media.MediaPlayer;
import android.speech.tts.TextToSpeech;
import android.location.Location;
import android.location.LocationManager;
import java.util.Locale;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.provider.ContactsContract;
import android.util.Base64;
import android.webkit.MimeTypeMap;
import android.widget.Toast;

import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

@CapacitorPlugin(
    name = "QwairahAndroid",
    permissions = {
        @Permission(
            alias = "contacts",
            strings = { Manifest.permission.READ_CONTACTS }
        )
    }
)
public class QwairahAndroidPlugin extends Plugin {

    private static final String PKG_WHATSAPP = "com.whatsapp";
    private static final String PKG_WHATSAPP_BUSINESS = "com.whatsapp.w4b";
    private static final String PKG_TELEGRAM = "org.telegram.messenger";

    private MediaPlayer audioPlayer;

    // ==================== 1. النسخ الاحتياطي وإدارة النسخ ====================

    @PluginMethod
    public void createBackup(PluginCall call) {
        String fileName = call.getString("fileName", "qwairah_backup.json");
        String content = call.getString("content", "");

        try {
            File backupDir = getBackupDirectory();
            if (!backupDir.exists() && !backupDir.mkdirs()) {
                call.reject("تعذر إنشاء مجلد النسخ الاحتياطي");
                return;
            }

            File outFile = new File(backupDir, sanitizeFileName(fileName));
            try (FileOutputStream fos = new FileOutputStream(outFile)) {
                fos.write(content.getBytes(StandardCharsets.UTF_8));
                fos.flush();
            }

            File publicDocs = getPublicBackupDirectory();
            String publicPath = "";
            if (publicDocs != null && (publicDocs.exists() || publicDocs.mkdirs())) {
                File pubFile = new File(publicDocs, outFile.getName());
                copyFile(outFile, pubFile);
                publicPath = pubFile.getAbsolutePath();
            }

            JSObject res = new JSObject();
            res.put("ok", true);
            res.put("fileName", outFile.getName());
            res.put("path", outFile.getAbsolutePath());
            res.put("publicPath", publicPath);
            res.put("sizeBytes", outFile.length());
            call.resolve(res);
        } catch (Exception e) {
            call.reject("فشل إنشاء النسخة الاحتياطية: " + e.getMessage(), e);
        }
    }

    @PluginMethod
    public void restoreBackup(PluginCall call) {
        String requestedName = call.getString("fileName", "");
        try {
            File backupDir = getBackupDirectory();
            File target = null;

            if (requestedName != null && !requestedName.trim().isEmpty()) {
                File candidate = new File(backupDir, sanitizeFileName(requestedName));
                if (candidate.exists()) {
                    target = candidate;
                }
            } else if (backupDir.exists()) {
                File[] files = backupDir.listFiles((dir, name) ->
                    name.endsWith(".json") || name.endsWith(".txt") || name.endsWith(".bak"));
                if (files != null && files.length > 0) {
                    Arrays.sort(files, (a, b) -> Long.compare(b.lastModified(), a.lastModified()));
                    target = files[0];
                }
            }

            if (target == null || !target.exists()) {
                call.reject("لم يتم العثور على ملف نسخة احتياطية");
                return;
            }

            String content = readFileUtf8(target);
            JSObject res = new JSObject();
            res.put("ok", true);
            res.put("fileName", target.getName());
            res.put("path", target.getAbsolutePath());
            res.put("content", content);
            call.resolve(res);
        } catch (Exception e) {
            call.reject("فشل استعادة النسخة الاحتياطية: " + e.getMessage(), e);
        }
    }

    @PluginMethod
    public void listBackups(PluginCall call) {
        try {
            File backupDir = getBackupDirectory();
            JSArray arr = new JSArray();
            if (backupDir.exists()) {
                File[] files = backupDir.listFiles();
                if (files != null) {
                    Arrays.sort(files, (a, b) -> Long.compare(b.lastModified(), a.lastModified()));
                    for (File f : files) {
                        if (!f.isFile()) continue;
                        JSObject item = new JSObject();
                        item.put("fileName", f.getName());
                        item.put("path", f.getAbsolutePath());
                        item.put("sizeBytes", f.length());
                        item.put("lastModified", f.lastModified());
                        arr.put(item);
                    }
                }
            }
            JSObject res = new JSObject();
            res.put("ok", true);
            res.put("backups", arr);
            call.resolve(res);
        } catch (Exception e) {
            call.reject("تعذر عرض النسخ الاحتياطية: " + e.getMessage(), e);
        }
    }

    @PluginMethod
    public void deleteBackup(PluginCall call) {
        String fileName = call.getString("fileName", "");
        if (fileName.trim().isEmpty()) {
            call.reject("اسم ملف النسخة الاحتياطية مطلوب");
            return;
        }
        File target = new File(getBackupDirectory(), sanitizeFileName(fileName));
        if (!target.exists()) {
            call.reject("ملف النسخة الاحتياطية غير موجود");
            return;
        }
        boolean deleted = target.delete();
        JSObject res = new JSObject();
        res.put("ok", deleted);
        res.put("fileName", target.getName());
        call.resolve(res);
    }

    // ==================== 2. واتساب العادي والأعمال وتيليجرام والملفات ====================

    @PluginMethod
    public void shareToMessenger(PluginCall call) {
        String target = call.getString("target", "auto");
        String phone = call.getString("phone", "");
        String text = call.getString("text", "");
        String imageBase64 = call.getString("imageBase64", "");
        String imagePath = call.getString("imagePath", "");
        String fileName = call.getString("fileName", "qwairah_share.png");

        try {
            Uri imageUri = resolveShareableMediaUri(imageBase64, imagePath, fileName);
            List<String> candidatePackages = resolveTargetPackages(target);

            Intent intent;
            if (imageUri != null) {
                intent = new Intent(Intent.ACTION_SEND);
                intent.setType(guessMimeType(fileName, "image/png"));
                intent.putExtra(Intent.EXTRA_STREAM, imageUri);
                if (!text.isEmpty()) {
                    intent.putExtra(Intent.EXTRA_TEXT, text);
                }
                intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            } else if (!phone.isEmpty() && !candidatePackages.isEmpty()
                && (PKG_WHATSAPP.equals(candidatePackages.get(0)) || PKG_WHATSAPP_BUSINESS.equals(candidatePackages.get(0)))) {
                String encodedText = URLEncoder.encode(text, "UTF-8");
                intent = new Intent(Intent.ACTION_VIEW,
                    Uri.parse("https://api.whatsapp.com/send?phone=" + phone + "&text=" + encodedText));
            } else {
                intent = new Intent(Intent.ACTION_SEND);
                intent.setType("text/plain");
                intent.putExtra(Intent.EXTRA_TEXT, text);
            }

            boolean launched = launchForPackages(intent, candidatePackages);
            if (!launched) {
                Intent chooser = Intent.createChooser(intent, "مشاركة عبر");
                chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getActivity().startActivity(chooser);
            }

            JSObject res = new JSObject();
            res.put("ok", true);
            res.put("launchedSpecificPackage", launched);
            call.resolve(res);
        } catch (Exception e) {
            call.reject("تعذر التوجيه إلى تطبيق المراسلة: " + e.getMessage(), e);
        }
    }

    @PluginMethod
    public void shareFile(PluginCall call) {
        String target = call.getString("target", "chooser");
        String text = call.getString("text", "");
        String fileBase64 = call.getString("fileBase64", "");
        String filePath = call.getString("filePath", "");
        String fileName = call.getString("fileName", "qwairah_export.txt");
        String mimeType = call.getString("mimeType", "");

        try {
            Uri uri = resolveShareableMediaUri(fileBase64, filePath, fileName);
            if (uri == null) {
                call.reject("لم يتم توفير ملف أو محتوى صالح للمشاركة");
                return;
            }

            String resolvedMime = (mimeType != null && !mimeType.isEmpty())
                ? mimeType
                : guessMimeType(fileName, "application/octet-stream");

            Intent intent = new Intent(Intent.ACTION_SEND);
            intent.setType(resolvedMime);
            intent.putExtra(Intent.EXTRA_STREAM, uri);
            if (!text.isEmpty()) {
                intent.putExtra(Intent.EXTRA_TEXT, text);
            }
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

            boolean launched = false;
            if (!"chooser".equalsIgnoreCase(target)) {
                launched = launchForPackages(intent, resolveTargetPackages(target));
            }
            if (!launched) {
                Intent chooser = Intent.createChooser(intent, "مشاركة الملف");
                chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getActivity().startActivity(chooser);
            }

            JSObject res = new JSObject();
            res.put("ok", true);
            res.put("launchedSpecificPackage", launched);
            call.resolve(res);
        } catch (Exception e) {
            call.reject("تعذر مشاركة الملف: " + e.getMessage(), e);
        }
    }

    @PluginMethod
    public void checkInstalledMessengers(PluginCall call) {
        JSObject res = new JSObject();
        res.put("ok", true);
        res.put("whatsapp", isPackageInstalled(PKG_WHATSAPP));
        res.put("whatsappBusiness", isPackageInstalled(PKG_WHATSAPP_BUSINESS));
        res.put("telegram", isPackageInstalled(PKG_TELEGRAM));
        call.resolve(res);
    }

    @PluginMethod
    public void openPhoneOrUrl(PluginCall call) {
        String value = call.getString("value", "").trim();
        if (value.isEmpty()) {
            call.reject("الرابط أو الرقم مطلوب");
            return;
        }
        try {
            Uri uri;
            if (value.startsWith("http://") || value.startsWith("https://") || value.startsWith("tel:") || value.startsWith("mailto:")) {
                uri = Uri.parse(value);
            } else if (value.matches("^[+\\d\\s()-]{5,}$")) {
                uri = Uri.parse("tel:" + value.replaceAll("[^+\\d]", ""));
            } else {
                uri = Uri.parse("https://" + value);
            }

            Intent intent = new Intent(Intent.ACTION_VIEW, uri);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getActivity().startActivity(intent);

            JSObject res = new JSObject();
            res.put("ok", true);
            res.put("uri", uri.toString());
            call.resolve(res);
        } catch (Exception e) {
            call.reject("تعذر فتح الرابط أو الرقم: " + e.getMessage(), e);
        }
    }

    // ==================== 3. جهات الاتصال ====================

    @PluginMethod
    public void pickContact(PluginCall call) {
        Intent pickIntent = new Intent(Intent.ACTION_PICK, ContactsContract.CommonDataKinds.Phone.CONTENT_URI);
        startActivityForResult(call, pickIntent, "onContactPicked");
    }

    @ActivityCallback
    private void onContactPicked(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) {
            call.reject("تم إلغاء اختيار جهة الاتصال");
            return;
        }

        Uri contactUri = result.getData().getData();
        if (contactUri == null) {
            call.reject("تعذر قراءة بيانات جهة الاتصال");
            return;
        }

        String[] projection = {
            ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME,
            ContactsContract.CommonDataKinds.Phone.NUMBER
        };

        try (Cursor cursor = getContext().getContentResolver().query(contactUri, projection, null, null, null)) {
            if (cursor != null && cursor.moveToFirst()) {
                String name = cursor.getString(cursor.getColumnIndexOrThrow(ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME));
                String number = cursor.getString(cursor.getColumnIndexOrThrow(ContactsContract.CommonDataKinds.Phone.NUMBER));

                JSObject res = new JSObject();
                res.put("ok", true);
                res.put("name", name != null ? name : "");
                res.put("phone", number != null ? number.trim() : "");
                call.resolve(res);
            } else {
                call.reject("لم يتم العثور على رقم هاتف لجهة الاتصال");
            }
        } catch (Exception e) {
            call.reject("خطأ أثناء قراءة جهة الاتصال: " + e.getMessage(), e);
        }
    }

    @PluginMethod
    public void getContacts(PluginCall call) {
        if (getPermissionState("contacts") != PermissionState.GRANTED) {
            requestPermissionForAlias("contacts", call, "contactsPermsCallback");
            return;
        }
        loadContactsList(call);
    }

    @PermissionCallback
    private void contactsPermsCallback(PluginCall call) {
        if (getPermissionState("contacts") == PermissionState.GRANTED) {
            loadContactsList(call);
        } else {
            call.reject("تم رفض إذن الوصول إلى جهات الاتصال");
        }
    }

    private void loadContactsList(PluginCall call) {
        int limit = call.getInt("limit", 200);
        String query = call.getString("query", "").trim().toLowerCase();
        JSArray list = new JSArray();
        ContentResolver cr = getContext().getContentResolver();

        String[] projection = {
            ContactsContract.CommonDataKinds.Phone.CONTACT_ID,
            ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME,
            ContactsContract.CommonDataKinds.Phone.NUMBER
        };

        try (Cursor cursor = cr.query(
            ContactsContract.CommonDataKinds.Phone.CONTENT_URI,
            projection,
            null,
            null,
            ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME + " ASC"
        )) {
            if (cursor != null) {
                int count = 0;
                while (cursor.moveToNext() && count < limit) {
                    String id = cursor.getString(cursor.getColumnIndexOrThrow(ContactsContract.CommonDataKinds.Phone.CONTACT_ID));
                    String name = cursor.getString(cursor.getColumnIndexOrThrow(ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME));
                    String number = cursor.getString(cursor.getColumnIndexOrThrow(ContactsContract.CommonDataKinds.Phone.NUMBER));
                    String safeName = name != null ? name : "";
                    String safePhone = number != null ? number.trim() : "";

                    if (!query.isEmpty()
                        && !safeName.toLowerCase().contains(query)
                        && !safePhone.toLowerCase().contains(query)) {
                        continue;
                    }

                    JSObject item = new JSObject();
                    item.put("id", id != null ? id : "");
                    item.put("name", safeName);
                    item.put("phone", safePhone);
                    list.put(item);
                    count++;
                }
            }
            JSObject res = new JSObject();
            res.put("ok", true);
            res.put("contacts", list);
            call.resolve(res);
        } catch (Exception e) {
            call.reject("تعذر جلب جهات الاتصال: " + e.getMessage(), e);
        }
    }

    // ==================== 4. تشغيل الصوت والفيديو التعليمي ====================

    @PluginMethod
    public void playTutorialMedia(PluginCall call) {
        String source = call.getString("source", "QwairahSoft_turorail.mp4");
        String mediaType = call.getString("mediaType", "video");
        String audioBase64 = call.getString("audioBase64", "");
        String mimeType = call.getString("mimeType", "");

        try {
            if (audioBase64 != null && !audioBase64.isEmpty()) {
                byte[] bytes = Base64.decode(audioBase64, Base64.DEFAULT);
                File tempAudio = new File(getCacheDirForSharing(), "qwairah_tutorial_audio.mp3");
                try (FileOutputStream fos = new FileOutputStream(tempAudio)) {
                    fos.write(bytes);
                }
                playAudioFile(tempAudio);
                JSObject res = new JSObject();
                res.put("ok", true);
                res.put("mode", "audio_mediaplayer");
                res.put("path", tempAudio.getAbsolutePath());
                call.resolve(res);
                return;
            }

            File mediaFile = extractAssetOrFileToCache(source);
            if (mediaFile == null || !mediaFile.exists()) {
                call.reject("ملف الوسائط التعليمي غير موجود: " + source);
                return;
            }

            String resolvedMime = (mimeType != null && !mimeType.isEmpty())
                ? mimeType
                : guessMimeType(mediaFile.getName(), "audio".equalsIgnoreCase(mediaType) ? "audio/*" : "video/*");

            if ("audio".equalsIgnoreCase(mediaType) && resolvedMime.startsWith("audio/")) {
                playAudioFile(mediaFile);
                JSObject res = new JSObject();
                res.put("ok", true);
                res.put("mode", "audio_mediaplayer");
                res.put("path", mediaFile.getAbsolutePath());
                call.resolve(res);
                return;
            }

            Uri uri = toProviderUri(mediaFile);
            Intent viewIntent = new Intent(Intent.ACTION_VIEW);
            viewIntent.setDataAndType(uri, resolvedMime);
            viewIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            getActivity().startActivity(viewIntent);

            JSObject res = new JSObject();
            res.put("ok", true);
            res.put("mode", "external_player");
            res.put("path", mediaFile.getAbsolutePath());
            call.resolve(res);
        } catch (Exception e) {
            call.reject("تعذر تشغيل الوسائط التعليمية: " + e.getMessage(), e);
        }
    }

    @PluginMethod
    public void stopTutorialMedia(PluginCall call) {
        stopAudioPlayer();
        JSObject res = new JSObject();
        res.put("ok", true);
        call.resolve(res);
    }

    private void playAudioFile(File file) throws Exception {
        stopAudioPlayer();
        audioPlayer = new MediaPlayer();
        audioPlayer.setDataSource(file.getAbsolutePath());
        audioPlayer.prepare();
        audioPlayer.start();
        audioPlayer.setOnCompletionListener(mp -> stopAudioPlayer());
    }

    private void stopAudioPlayer() {
        if (audioPlayer != null) {
            try {
                if (audioPlayer.isPlaying()) {
                    audioPlayer.stop();
                }
                audioPlayer.release();
            } catch (Exception ignored) {
            }
            audioPlayer = null;
        }
    }

    // ==================== 5. دوال النظام والجهاز ====================

    @PluginMethod
    public void showToast(PluginCall call) {
        String message = call.getString("message", "");
        String duration = call.getString("duration", "short");
        int length = "long".equalsIgnoreCase(duration) ? Toast.LENGTH_LONG : Toast.LENGTH_SHORT;
        new Handler(Looper.getMainLooper()).post(() ->
            Toast.makeText(getContext(), message, length).show()
        );
        JSObject res = new JSObject();
        res.put("ok", true);
        call.resolve(res);
    }

    @PluginMethod
    public void copyToClipboard(PluginCall call) {
        String text = call.getString("text", "");
        String label = call.getString("label", "QwairahSoft");
        ClipboardManager cm = (ClipboardManager) getContext().getSystemService(Context.CLIPBOARD_SERVICE);
        if (cm != null) {
            cm.setPrimaryClip(ClipData.newPlainText(label, text));
        }
        JSObject res = new JSObject();
        res.put("ok", true);
        call.resolve(res);
    }

    @PluginMethod
    public void readFromClipboard(PluginCall call) {
        ClipboardManager cm = (ClipboardManager) getContext().getSystemService(Context.CLIPBOARD_SERVICE);
        String text = "";
        if (cm != null && cm.hasPrimaryClip() && cm.getPrimaryClip() != null && cm.getPrimaryClip().getItemCount() > 0) {
            CharSequence seq = cm.getPrimaryClip().getItemAt(0).coerceToText(getContext());
            if (seq != null) text = seq.toString();
        }
        JSObject res = new JSObject();
        res.put("ok", true);
        res.put("text", text);
        call.resolve(res);
    }

    @PluginMethod
    public void vibrate(PluginCall call) {
        long durationMs = call.getLong("durationMs", 60L);
        if (durationMs < 1L) durationMs = 60L;
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                VibratorManager vm = (VibratorManager) getContext().getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
                if (vm != null) {
                    Vibrator v = vm.getDefaultVibrator();
                    v.vibrate(VibrationEffect.createOneShot(durationMs, VibrationEffect.DEFAULT_AMPLITUDE));
                }
            } else {
                @SuppressWarnings("deprecation")
                Vibrator v = (Vibrator) getContext().getSystemService(Context.VIBRATOR_SERVICE);
                if (v != null && v.hasVibrator()) {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        v.vibrate(VibrationEffect.createOneShot(durationMs, VibrationEffect.DEFAULT_AMPLITUDE));
                    } else {
                        v.vibrate(durationMs);
                    }
                }
            }
            JSObject res = new JSObject();
            res.put("ok", true);
            call.resolve(res);
        } catch (Exception e) {
            call.reject("تعذر تشغيل الاهتزاز: " + e.getMessage(), e);
        }
    }

    @PluginMethod
    public void getDeviceInfo(PluginCall call) {
        JSObject res = new JSObject();
        res.put("ok", true);
        res.put("packageName", getContext().getPackageName());
        res.put("manufacturer", Build.MANUFACTURER != null ? Build.MANUFACTURER : "");
        res.put("model", Build.MODEL != null ? Build.MODEL : "");
        res.put("androidRelease", Build.VERSION.RELEASE != null ? Build.VERSION.RELEASE : "");
        res.put("sdkInt", Build.VERSION.SDK_INT);

        BatteryManager bm = (BatteryManager) getContext().getSystemService(Context.BATTERY_SERVICE);
        int batteryPct = bm != null ? bm.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY) : -1;
        res.put("batteryPercent", batteryPct);
        call.resolve(res);
    }

    @PluginMethod
    public void isOnline(PluginCall call) {
        boolean online = false;
        ConnectivityManager cm = (ConnectivityManager) getContext().getSystemService(Context.CONNECTIVITY_SERVICE);
        if (cm != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            android.net.Network active = cm.getActiveNetwork();
            if (active != null) {
                NetworkCapabilities caps = cm.getNetworkCapabilities(active);
                online = caps != null && (
                    caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)
                    || caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR)
                    || caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)
                );
            }
        }
        JSObject res = new JSObject();
        res.put("ok", true);
        res.put("online", online);
        call.resolve(res);
    }

    // ==================== الدوال المساعدة ====================

    private File getBackupDirectory() {
        return new File(getContext().getFilesDir(), "QwairahBackups");
    }

    private File getPublicBackupDirectory() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            return new File(getContext().getExternalFilesDir(Environment.DIRECTORY_DOCUMENTS), "QwairahSoftBackups");
        }
        return new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOCUMENTS), "QwairahSoftBackups");
    }

    private File getCacheDirForSharing() {
        File dir = new File(getContext().getCacheDir(), "qwairah_shared");
        if (!dir.exists()) {
            //noinspection ResultOfMethodCallIgnored
            dir.mkdirs();
        }
        return dir;
    }

    private Uri toProviderUri(File file) {
        String authority = getContext().getPackageName() + ".fileprovider";
        return FileProvider.getUriForFile(getContext(), authority, file);
    }

    private Uri resolveShareableMediaUri(String base64, String filePath, String fileName) throws Exception {
        File outFile = new File(getCacheDirForSharing(), sanitizeFileName(fileName));
        if (base64 != null && !base64.isEmpty()) {
            byte[] decoded = Base64.decode(base64, Base64.DEFAULT);
            try (FileOutputStream fos = new FileOutputStream(outFile)) {
                fos.write(decoded);
            }
            return toProviderUri(outFile);
        }
        if (filePath != null && !filePath.isEmpty()) {
            File srcFile = extractAssetOrFileToCache(filePath);
            if (srcFile != null && srcFile.exists()) {
                copyFile(srcFile, outFile);
                return toProviderUri(outFile);
            }
        }
        return null;
    }

    private File extractAssetOrFileToCache(String source) throws Exception {
        File direct = new File(source);
        if (direct.exists()) {
            return direct;
        }

        String cleanAsset = source.replaceFirst("^/*", "");
        if (!cleanAsset.startsWith("public/")) {
            cleanAsset = "public/" + cleanAsset;
        }

        File cached = new File(getCacheDirForSharing(), sanitizeFileName(new File(cleanAsset).getName()));
        try (InputStream is = getContext().getAssets().open(cleanAsset);
             FileOutputStream fos = new FileOutputStream(cached)) {
            byte[] buf = new byte[8192];
            int len;
            while ((len = is.read(buf)) > 0) {
                fos.write(buf, 0, len);
            }
            fos.flush();
            return cached;
        } catch (Exception ignored) {
            String fallbackName = new File(source).getName();
            File fallbackOut = new File(getCacheDirForSharing(), sanitizeFileName(fallbackName));
            try (InputStream is2 = getContext().getAssets().open("public/" + fallbackName);
                 FileOutputStream fos2 = new FileOutputStream(fallbackOut)) {
                byte[] buf = new byte[8192];
                int len;
                while ((len = is2.read(buf)) > 0) {
                    fos2.write(buf, 0, len);
                }
                fos2.flush();
                return fallbackOut;
            }
        }
    }

    private boolean isPackageInstalled(String pkgName) {
        try {
            getContext().getPackageManager().getPackageInfo(pkgName, 0);
            return true;
        } catch (Exception ignored) {
            return false;
        }
    }

    private List<String> resolveTargetPackages(String target) {
        List<String> pkgs = new ArrayList<>();
        if ("whatsapp".equalsIgnoreCase(target)) {
            pkgs.add(PKG_WHATSAPP);
        } else if ("whatsapp_business".equalsIgnoreCase(target)) {
            pkgs.add(PKG_WHATSAPP_BUSINESS);
        } else if ("telegram".equalsIgnoreCase(target)) {
            pkgs.add(PKG_TELEGRAM);
        } else {
            pkgs.add(PKG_WHATSAPP);
            pkgs.add(PKG_WHATSAPP_BUSINESS);
            pkgs.add(PKG_TELEGRAM);
        }
        return pkgs;
    }

    private boolean launchForPackages(Intent baseIntent, List<String> packages) {
        PackageManager pm = getContext().getPackageManager();
        for (String pkg : packages) {
            try {
                pm.getPackageInfo(pkg, 0);
                Intent specific = new Intent(baseIntent);
                specific.setPackage(pkg);
                specific.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getActivity().startActivity(specific);
                return true;
            } catch (Exception ignored) {
            }
        }
        return false;
    }

    private String guessMimeType(String name, String fallback) {
        String ext = MimeTypeMap.getFileExtensionFromUrl(name);
        if (ext == null || ext.isEmpty()) {
            int idx = name.lastIndexOf('.');
            if (idx > 0 && idx < name.length() - 1) {
                ext = name.substring(idx + 1).toLowerCase();
            }
        }
        if (ext != null && !ext.isEmpty()) {
            String mime = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext.toLowerCase());
            if (mime != null) return mime;
        }
        return fallback;
    }

    private String sanitizeFileName(String name) {
        return name.replaceAll("[^a-zA-Z0-9._-]", "_");
    }

    private void copyFile(File src, File dst) throws Exception {
        try (FileInputStream in = new FileInputStream(src);
             FileOutputStream out = new FileOutputStream(dst)) {
            byte[] buf = new byte[8192];
            int len;
            while ((len = in.read(buf)) > 0) {
                out.write(buf, 0, len);
            }
            out.flush();
        }
    }

    private String readFileUtf8(File file) throws Exception {
        StringBuilder sb = new StringBuilder();
        try (BufferedReader br = new BufferedReader(
            new InputStreamReader(new FileInputStream(file), StandardCharsets.UTF_8))) {
            String line;
            while ((line = br.readLine()) != null) {
                sb.append(line).append('\n');
            }
        }
        return sb.toString();
    }

    @Override
    protected void handleOnDestroy() {
        stopAudioPlayer();
        super.handleOnDestroy();
    }

    @PluginMethod
    public void openPdf(PluginCall call) {
        String filePath = call.getString("filePath", "");
        String fileName = call.getString("fileName", "document.pdf");
        boolean openExternal = Boolean.TRUE.equals(call.getBoolean("external", true));
        try {
            File f = new File(filePath);
            if (!f.exists() && getContext() != null) {
                File alt = new File(getContext().getFilesDir(), filePath);
                if (alt.exists()) f = alt;
            }
            if (openExternal && f.exists() && getContext() != null && getActivity() != null) {
                android.net.Uri uri = androidx.core.content.FileProvider.getUriForFile(
                    getContext(),
                    getContext().getPackageName() + ".fileprovider",
                    f
                );
                android.content.Intent intent = new android.content.Intent(android.content.Intent.ACTION_VIEW);
                intent.setDataAndType(uri, "application/pdf");
                intent.addFlags(android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION | android.content.Intent.FLAG_ACTIVITY_NEW_TASK);
                getActivity().startActivity(android.content.Intent.createChooser(intent, "فتح ملف PDF بواسطة"));
            }
            JSObject ret = new JSObject();
            ret.put("ok", true);
            ret.put("mode", openExternal ? "external" : "internal");
            ret.put("fileName", fileName);
            ret.put("path", filePath);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("تعذر فتح ملف PDF: " + e.getMessage(), e);
        }
    }

    @PluginMethod
    public void openImage(PluginCall call) {
        String imagePath = call.getString("imagePath", "QWAIRAH_SOFT.png");
        boolean openExternal = Boolean.TRUE.equals(call.getBoolean("external", false));
        try {
            File f = new File(imagePath);
            if (!f.exists() && getContext() != null) {
                File alt = new File(getContext().getFilesDir(), imagePath);
                if (alt.exists()) f = alt;
            }
            String lower = imagePath.toLowerCase();
            String mime = (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) ? "image/jpeg" :
                          (lower.endsWith(".webp") ? "image/webp" : "image/png");
            if (openExternal && f.exists() && getContext() != null && getActivity() != null) {
                android.net.Uri uri = androidx.core.content.FileProvider.getUriForFile(
                    getContext(),
                    getContext().getPackageName() + ".fileprovider",
                    f
                );
                android.content.Intent intent = new android.content.Intent(android.content.Intent.ACTION_VIEW);
                intent.setDataAndType(uri, mime);
                intent.addFlags(android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION | android.content.Intent.FLAG_ACTIVITY_NEW_TASK);
                getActivity().startActivity(android.content.Intent.createChooser(intent, "فتح الصورة بواسطة"));
            }
            JSObject ret = new JSObject();
            ret.put("ok", true);
            ret.put("mode", openExternal ? "external" : "internal");
            ret.put("mime", mime);
            ret.put("path", imagePath);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("تعذر فتح الصورة: " + e.getMessage(), e);
        }
    }

    @PluginMethod
    public void handleBackPress(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("ok", true);
        ret.put("action", "back");
        notifyListeners("qwairahBackPressed", ret);
        call.resolve(ret);
    }


    private TextToSpeech qwairahTts;
    private boolean qwairahTtsReady = false;

    private void ensureTtsEngine() {
        if (qwairahTts == null && getContext() != null) {
            qwairahTts = new TextToSpeech(getContext().getApplicationContext(), status -> {
                if (status == TextToSpeech.SUCCESS) {
                    int langRes = qwairahTts.setLanguage(new Locale("ar"));
                    if (langRes == TextToSpeech.LANG_MISSING_DATA || langRes == TextToSpeech.LANG_NOT_SUPPORTED) {
                        qwairahTts.setLanguage(Locale.getDefault());
                    }
                    qwairahTtsReady = true;
                }
            });
        }
    }

    @PluginMethod
    public void speakText(PluginCall call) {
        String text = call.getString("text", "");
        if (text == null || text.trim().isEmpty()) {
            call.reject("النص المراد نطقه فارغ");
            return;
        }
        ensureTtsEngine();
        if (qwairahTts != null) {
            qwairahTts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "qwairah_tts_id");
            JSObject ret = new JSObject();
            ret.put("ok", true);
            ret.put("spoken", text);
            call.resolve(ret);
        } else {
            call.reject("محرك النطق غير متاح");
        }
    }

    @PluginMethod
    public void openCameraIntent(PluginCall call) {
        boolean frontCamera = Boolean.TRUE.equals(call.getBoolean("front", false));
        try {
            if (getContext() != null && getContext().checkSelfPermission(android.Manifest.permission.CAMERA) != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                requestPermissionForAlias("camera", call, "openCameraAfterPermission");
                return;
            }
            launchCameraIntent(call, frontCamera);
        } catch (Exception e) {
            call.reject("تعذر فتح الكاميرا: " + e.getMessage(), e);
        }
    }

    @PermissionCallback
    private void openCameraAfterPermission(PluginCall call) {
        if (getContext() != null && getContext().checkSelfPermission(android.Manifest.permission.CAMERA) == android.content.pm.PackageManager.PERMISSION_GRANTED) {
            launchCameraIntent(call, Boolean.TRUE.equals(call.getBoolean("front", false)));
        } else {
            call.reject("تم رفض صلاحية الكاميرا — فعّلها من إعدادات التطبيق");
        }
    }

    private void launchCameraIntent(PluginCall call, boolean frontCamera) {
        android.content.Intent intent = new android.content.Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE);
        if (frontCamera) {
            intent.putExtra("android.intent.extras.CAMERA_FACING", android.hardware.Camera.CameraInfo.CAMERA_FACING_FRONT);
            intent.putExtra("android.intent.extras.LENS_FACING_FRONT", 1);
            intent.putExtra("android.intent.extra.USE_FRONT_CAMERA", true);
        }
        if (getActivity() != null && intent.resolveActivity(getActivity().getPackageManager()) != null) {
            getActivity().startActivity(intent);
            JSObject ret = new JSObject();
            ret.put("ok", true);
            ret.put("front", frontCamera);
            call.resolve(ret);
        } else {
            call.reject("لا يوجد تطبيق كاميرا متاح على الجهاز");
        }
    }

    @PluginMethod
    public void getCurrentLocation(PluginCall call) {
        try {
            if (getContext() != null &&
                getContext().checkSelfPermission(android.Manifest.permission.ACCESS_FINE_LOCATION) != android.content.pm.PackageManager.PERMISSION_GRANTED &&
                getContext().checkSelfPermission(android.Manifest.permission.ACCESS_COARSE_LOCATION) != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                requestPermissionForAlias("location", call, "locationAfterPermission");
                return;
            }
            fetchDeviceLocation(call);
        } catch (Exception e) {
            call.reject("تعذر جلب الموقع الجغرافي: " + e.getMessage(), e);
        }
    }

    @PermissionCallback
    private void locationAfterPermission(PluginCall call) {
        fetchDeviceLocation(call);
    }

    private void fetchDeviceLocation(PluginCall call) {
        LocationManager lm = (LocationManager) getContext().getSystemService(android.content.Context.LOCATION_SERVICE);
        Location best = null;
        if (lm != null) {
            for (String p : lm.getProviders(true)) {
                try {
                    Location l = lm.getLastKnownLocation(p);
                    if (l != null && (best == null || l.getAccuracy() < best.getAccuracy())) {
                        best = l;
                    }
                } catch (SecurityException ignored) {}
            }
        }
        JSObject ret = new JSObject();
        if (best != null) {
            double lat = best.getLatitude();
            double lng = best.getLongitude();
            ret.put("ok", true);
            ret.put("lat", lat);
            ret.put("lng", lng);
            ret.put("mapsUrl", "https://maps.google.com/?q=" + lat + "," + lng);
            call.resolve(ret);
        } else {
            call.reject("تعذر تحديد الموقع — تأكد من تشغيل GPS والصلاحيات");
        }
    }

    @PluginMethod
    public void directSendMessage(PluginCall call) {
        String target = call.getString("target", "whatsapp");
        String phone = call.getString("phone", "").replaceAll("[^0-9]", "");
        String text = call.getString("text", "");
        String filePath = call.getString("filePath", "");
        String mimeType = call.getString("mimeType", "*/*");

        try {
            boolean hasFile = filePath != null && !filePath.trim().isEmpty();
            android.net.Uri fileUri = null;
            if (hasFile && getContext() != null) {
                File f = new File(filePath);
                if (!f.exists()) {
                    File alt = new File(getContext().getFilesDir(), filePath);
                    if (alt.exists()) f = alt;
                }
                if (f.exists()) {
                    fileUri = androidx.core.content.FileProvider.getUriForFile(
                        getContext(),
                        getContext().getPackageName() + ".fileprovider",
                        f
                    );
                }
            }

            String pkg = null;
            if ("whatsapp".equalsIgnoreCase(target)) pkg = "com.whatsapp";
            else if ("whatsapp_business".equalsIgnoreCase(target) || "wa_business".equalsIgnoreCase(target)) pkg = "com.whatsapp.w4b";
            else if ("telegram".equalsIgnoreCase(target)) pkg = "org.telegram.messenger";

            android.content.Intent intent;
            if (fileUri != null) {
                intent = new android.content.Intent(android.content.Intent.ACTION_SEND);
                intent.setType(mimeType != null && !mimeType.isEmpty() ? mimeType : "*/*");
                intent.putExtra(android.content.Intent.EXTRA_STREAM, fileUri);
                if (text != null && !text.isEmpty()) {
                    intent.putExtra(android.content.Intent.EXTRA_TEXT, text);
                }
                intent.addFlags(android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION);
                if (pkg != null) intent.setPackage(pkg);
            } else if ("telegram".equalsIgnoreCase(target)) {
                String encoded = android.net.Uri.encode(text != null ? text : "");
                intent = new android.content.Intent(android.content.Intent.ACTION_VIEW, android.net.Uri.parse("https://t.me/share/url?text=" + encoded));
                if (pkg != null) intent.setPackage(pkg);
            } else {
                String url = phone != null && !phone.isEmpty()
                    ? ("https://wa.me/" + phone + "?text=" + android.net.Uri.encode(text != null ? text : ""))
                    : ("https://api.whatsapp.com/send?text=" + android.net.Uri.encode(text != null ? text : ""));
                intent = new android.content.Intent(android.content.Intent.ACTION_VIEW, android.net.Uri.parse(url));
                if (pkg != null) intent.setPackage(pkg);
            }

            intent.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK);
            if (getActivity() != null) {
                try {
                    getActivity().startActivity(intent);
                } catch (android.content.ActivityNotFoundException ex) {
                    intent.setPackage(null);
                    getActivity().startActivity(android.content.Intent.createChooser(intent, "إرسال عبر"));
                }
            }

            JSObject ret = new JSObject();
            ret.put("ok", true);
            ret.put("target", target);
            ret.put("phone", phone);
            ret.put("hasFile", fileUri != null);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("تعذر التوجيه المباشر: " + e.getMessage(), e);
        }
    }

}
