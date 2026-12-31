package com.qwairah.soft;

import android.Manifest;
import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.ClipData;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.ContactsContract;
import android.provider.MediaStore;
import android.provider.Settings;
import android.speech.RecognizerIntent;
import android.speech.tts.TextToSpeech;
import android.telephony.SmsManager;
import android.util.Base64;

import androidx.activity.result.ActivityResult;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.Locale;

/**
 * مكوّن أصلي لقويره سوفت: جهات الاتصال، الصوت (استماع/نطق)، الرسائل النصية،
 * واتساب/واتساب أعمال/تيليجرام (صورة/PDF/نص إلى رقم محدد)، حفظ النسخ الاحتياطية في مجلد، الأذونات.
 * الكاميرا والفيديو والموقع والصور تعمل عبر WebView الخاص بـ Capacitor (يكفيها الأذونات في AndroidManifest).
 */
@CapacitorPlugin(
        name = "QwairahNative",
        permissions = {
                @Permission(alias = "camera", strings = {Manifest.permission.CAMERA}),
                @Permission(alias = "mic", strings = {Manifest.permission.RECORD_AUDIO}),
                @Permission(alias = "location", strings = {Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}),
                @Permission(alias = "sms", strings = {Manifest.permission.SEND_SMS}),
                @Permission(alias = "contacts", strings = {Manifest.permission.READ_CONTACTS}),
                @Permission(alias = "storage", strings = {Manifest.permission.WRITE_EXTERNAL_STORAGE})
        })
public class QwairahNativePlugin extends Plugin {

    private TextToSpeech tts;
    private boolean ttsReady = false;
    private String pendingText = null;
    private Locale pendingLocale = null;

    /* ---------------- أساسيات ---------------- */

    @PluginMethod
    public void deviceId(PluginCall call) {
        String id = Settings.Secure.getString(getContext().getContentResolver(), Settings.Secure.ANDROID_ID);
        JSObject r = new JSObject();
        r.put("id", id == null ? "" : id);
        call.resolve(r);
    }

    @PluginMethod
    public void requestAll(PluginCall call) {
        ArrayList<String> al = new ArrayList<>();
        al.add("camera");
        al.add("mic");
        al.add("location");
        al.add("sms");
        al.add("contacts");
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) al.add("storage");
        requestPermissionForAliases(al.toArray(new String[0]), call, "permsDone");
    }

    @PermissionCallback
    private void permsDone(PluginCall call) {
        JSObject r = new JSObject();
        r.put("camera", has(Manifest.permission.CAMERA));
        r.put("mic", has(Manifest.permission.RECORD_AUDIO));
        r.put("location", has(Manifest.permission.ACCESS_FINE_LOCATION) || has(Manifest.permission.ACCESS_COARSE_LOCATION));
        r.put("sms", has(Manifest.permission.SEND_SMS));
        r.put("contacts", has(Manifest.permission.READ_CONTACTS));
        call.resolve(r);
    }

    private boolean has(String p) {
        return ContextCompat.checkSelfPermission(getContext(), p) == PackageManager.PERMISSION_GRANTED;
    }

    /* ---------------- جهات الاتصال ---------------- */

    @PluginMethod
    public void pickContact(PluginCall call) {
        Intent i = new Intent(Intent.ACTION_PICK, ContactsContract.CommonDataKinds.Phone.CONTENT_URI);
        try {
            startActivityForResult(call, i, "pickContactResult");
        } catch (Exception e) {
            call.reject("contacts_unavailable");
        }
    }

    @ActivityCallback
    private void pickContactResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) {
            call.reject("cancelled");
            return;
        }
        Uri uri = result.getData().getData();
        Cursor c = null;
        try {
            c = getContext().getContentResolver().query(uri,
                    new String[]{ContactsContract.CommonDataKinds.Phone.NUMBER, ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME},
                    null, null, null);
            if (c != null && c.moveToFirst()) {
                JSObject r = new JSObject();
                r.put("phone", c.getString(0));
                r.put("name", c.getString(1));
                call.resolve(r);
                return;
            }
        } catch (Exception e) {
            call.reject("contact_error: " + e.getMessage());
            return;
        } finally {
            if (c != null) c.close();
        }
        call.reject("no_contact");
    }

    /* ---------------- الصوت: استماع ونطق ---------------- */

    @PluginMethod
    public void recognizeSpeech(PluginCall call) {
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, call.getString("lang", "ar-YE"));
        i.putExtra(RecognizerIntent.EXTRA_PROMPT, call.getString("prompt", "تحدث الآن"));
        i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
        try {
            startActivityForResult(call, i, "speechResult");
        } catch (Exception e) {
            call.reject("speech_unavailable");
        }
    }

    @ActivityCallback
    private void speechResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() == Activity.RESULT_OK && result.getData() != null) {
            ArrayList<String> list = result.getData().getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            if (list != null && !list.isEmpty()) {
                JSObject r = new JSObject();
                r.put("text", list.get(0));
                call.resolve(r);
                return;
            }
        }
        call.reject("cancelled");
    }

    @PluginMethod
    public void speak(final PluginCall call) {
        String text = call.getString("text", "");
        String lang = call.getString("lang", "ar");
        if (text == null || text.isEmpty()) {
            call.resolve();
            return;
        }
        final Locale loc = Locale.forLanguageTag(lang.replace('_', '-'));
        try {
            if (tts == null) {
                pendingText = text;
                pendingLocale = loc;
                tts = new TextToSpeech(getContext().getApplicationContext(), new TextToSpeech.OnInitListener() {
                    @Override
                    public void onInit(int status) {
                        if (status == TextToSpeech.SUCCESS) {
                            ttsReady = true;
                            if (pendingText != null) {
                                tts.setLanguage(pendingLocale);
                                tts.speak(pendingText, TextToSpeech.QUEUE_FLUSH, null, "qs");
                                pendingText = null;
                            }
                        }
                    }
                });
            } else if (ttsReady) {
                tts.setLanguage(loc);
                tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "qs");
            } else {
                pendingText = text;
                pendingLocale = loc;
            }
            call.resolve();
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()));
        }
    }

    @PluginMethod
    public void stopSpeak(PluginCall call) {
        try {
            if (tts != null) tts.stop();
        } catch (Exception ignore) {
        }
        call.resolve();
    }

    @Override
    protected void handleOnDestroy() {
        try {
            if (tts != null) {
                tts.stop();
                tts.shutdown();
            }
        } catch (Exception ignore) {
        }
        super.handleOnDestroy();
    }

    /* ---------------- رسالة نصية SMS ---------------- */

    @PluginMethod
    public void sendSms(PluginCall call) {
        String phone = call.getString("phone", "");
        String text = call.getString("text", "");
        if (phone.isEmpty() || text.isEmpty()) {
            call.reject("bad args");
            return;
        }
        if (!has(Manifest.permission.SEND_SMS)) {
            requestPermissionForAlias("sms", call, "smsPermDone");
            return;
        }
        doSendSms(call);
    }

    @PermissionCallback
    private void smsPermDone(PluginCall call) {
        if (has(Manifest.permission.SEND_SMS)) doSendSms(call);
        else call.reject("sms_permission_denied");
    }

    private void doSendSms(PluginCall call) {
        try {
            SmsManager sm = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
                    ? getContext().getSystemService(SmsManager.class)
                    : SmsManager.getDefault();
            ArrayList<String> parts = sm.divideMessage(call.getString("text", ""));
            sm.sendMultipartTextMessage(call.getString("phone", ""), null, parts, null, null);
            JSObject r = new JSObject();
            r.put("ok", true);
            call.resolve(r);
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()));
        }
    }

    /* ---------------- ملفات مؤقتة للمشاركة ---------------- */

    private Uri cacheFile(String name, String b64) throws Exception {
        byte[] data = Base64.decode(b64, Base64.DEFAULT);
        File dir = new File(getContext().getCacheDir(), "qs_share");
        if (!dir.exists()) dir.mkdirs();
        File f = new File(dir, name);
        FileOutputStream os = new FileOutputStream(f);
        try {
            os.write(data);
        } finally {
            os.close();
        }
        return FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".qsfiles", f);
    }

    private static String cleanName(String n, String def) {
        if (n == null || n.isEmpty()) n = def;
        n = n.replaceAll("[^A-Za-z0-9._-]", "_");
        return n.isEmpty() ? def : n;
    }

    /** يمنح الحزمة المستهدفة صلاحية قراءة الملف صراحةً (يعمل على كل الإصدارات). */
    private void grant(Intent it, Uri u, String pkg) {
        try {
            getContext().grantUriPermission(pkg, u, Intent.FLAG_GRANT_READ_URI_PERMISSION);
        } catch (Exception ignore) {
        }
    }

    /* ---------------- واتساب / واتساب أعمال ---------------- */

    /** يفتح محادثة الرقم مباشرة مع (صورة أو PDF) والنص؛ يبقى على المستخدم ضغط «إرسال». */
    @PluginMethod
    public void sendWhatsApp(PluginCall call) {
        String phone = call.getString("phone", "").replaceAll("\\D", "");
        String text = call.getString("text", "");
        String b64 = call.getString("base64", "");
        String mime = call.getString("mime", "image/png");
        String name = cleanName(call.getString("name", "qwairah.png"), "qwairah.png");
        if (phone.isEmpty()) {
            call.reject("bad phone");
            return;
        }
        try {
            Uri u = b64.isEmpty() ? null : cacheFile(name, b64);
            String first = call.getString("pkg", "com.whatsapp");
            String[] pk = "com.whatsapp.w4b".equals(first)
                    ? new String[]{"com.whatsapp.w4b", "com.whatsapp"}
                    : new String[]{"com.whatsapp", "com.whatsapp.w4b"};
            for (String pkg : pk) {
                try {
                    Intent it = new Intent(Intent.ACTION_SEND);
                    it.putExtra(Intent.EXTRA_TEXT, text);
                    it.putExtra("jid", phone + "@s.whatsapp.net");
                    if (u != null) {
                        it.setType(mime);
                        it.putExtra(Intent.EXTRA_STREAM, u);
                                it.setClipData(ClipData.newUri(getContext().getContentResolver(), name, u));
                        it.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        grant(it, u, pkg);
                    } else {
                        it.setType("text/plain");
                    }
                    it.setPackage(pkg);
                    it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    getContext().startActivity(it);
                    JSObject r = new JSObject();
                    r.put("ok", true);
                    r.put("pkg", pkg);
                    call.resolve(r);
                    return;
                } catch (Exception ignore) {
                }
            }
            call.reject("whatsapp not found");
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()));
        }
    }

    /* ---------------- تيليجرام ---------------- */

    private static final String[] TG_PKGS = {"org.telegram.messenger", "org.telegram.messenger.web", "org.thunderdog.challegram", "org.telegram.plus"};

    /** مشاركة صورة/PDF/نص إلى تيليجرام (يختار المستخدم صاحب الحساب داخل تيليجرام). */
    @PluginMethod
    public void shareTelegram(PluginCall call) {
        String text = call.getString("text", "");
        String b64 = call.getString("base64", "");
        String mime = call.getString("mime", "image/png");
        String name = cleanName(call.getString("name", "qwairah.png"), "qwairah.png");
        try {
            Uri u = b64.isEmpty() ? null : cacheFile(name, b64);
            for (String pkg : TG_PKGS) {
                try {
                    Intent it = new Intent(Intent.ACTION_SEND);
                    it.putExtra(Intent.EXTRA_TEXT, text);
                    if (u != null) {
                        it.setType(mime);
                        it.putExtra(Intent.EXTRA_STREAM, u);
                        it.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        grant(it, u, pkg);
                    } else {
                        it.setType("text/plain");
                    }
                    it.setPackage(pkg);
                    it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    getContext().startActivity(it);
                    JSObject r = new JSObject();
                    r.put("ok", true);
                    call.resolve(r);
                    return;
                } catch (Exception ignore) {
                }
            }
            call.reject("telegram not found");
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()));
        }
    }

    /** يفتح محادثة تيليجرام مع الرقم مباشرة (نص فقط). */
    @PluginMethod
    public void openTelegramChat(PluginCall call) {
        String phone = call.getString("phone", "").replaceAll("\\D", "");
        String text = call.getString("text", "");
        if (phone.isEmpty()) {
            call.reject("bad phone");
            return;
        }
        Uri uri = Uri.parse("tg://resolve?phone=" + phone + (text.isEmpty() ? "" : "&text=" + Uri.encode(text)));
        for (String pkg : TG_PKGS) {
            try {
                Intent it = new Intent(Intent.ACTION_VIEW, uri);
                it.setPackage(pkg);
                it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(it);
                JSObject r = new JSObject();
                r.put("ok", true);
                call.resolve(r);
                return;
            } catch (Exception ignore) {
            }
        }
        try {
            Intent it = new Intent(Intent.ACTION_VIEW, Uri.parse("https://t.me/+" + phone));
            it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(it);
            JSObject r = new JSObject();
            r.put("ok", true);
            call.resolve(r);
        } catch (Exception e) {
            call.reject("telegram not found");
        }
    }

    /* ---------------- حفظ ملف في مجلد (نسخ احتياطية) ---------------- */

    /** يحفظ في Documents/<dir>/ — أندرويد 10+ عبر MediaStore (بدون أذونات)، وما قبله بملف مباشر مع إذن التخزين. */
    @PluginMethod
    public void saveFile(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q && !has(Manifest.permission.WRITE_EXTERNAL_STORAGE)) {
            requestPermissionForAlias("storage", call, "storagePermDone");
            return;
        }
        doSaveFile(call);
    }

    @PermissionCallback
    private void storagePermDone(PluginCall call) {
        if (has(Manifest.permission.WRITE_EXTERNAL_STORAGE)) doSaveFile(call);
        else call.reject("storage_permission_denied");
    }

    private void doSaveFile(PluginCall call) {
        String dir = call.getString("dir", "QwairahSoft/Backups").replaceAll("^/+|/+$", "");
        String name = cleanName(call.getString("name", "backup.bin"), "backup.bin");
        String mime = call.getString("mime", "application/octet-stream");
        String b64 = call.getString("base64", "");
        if (b64.isEmpty()) {
            call.reject("empty");
            return;
        }
        try {
            byte[] data = Base64.decode(b64, Base64.DEFAULT);
            String shown;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentResolver res = getContext().getContentResolver();
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOCUMENTS + "/" + dir);
                Uri u = res.insert(MediaStore.Files.getContentUri("external"), v);
                if (u == null) {
                    call.reject("insert_failed");
                    return;
                }
                OutputStream os = res.openOutputStream(u);
                try {
                    os.write(data);
                } finally {
                    os.close();
                }
                shown = "Documents/" + dir + "/" + name;
            } else {
                File d = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOCUMENTS), dir);
                if (!d.exists()) d.mkdirs();
                File f = new File(d, name);
                FileOutputStream os = new FileOutputStream(f);
                try {
                    os.write(data);
                } finally {
                    os.close();
                }
                shown = f.getAbsolutePath();
            }
            JSObject r = new JSObject();
            r.put("ok", true);
            r.put("path", shown);
            call.resolve(r);
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()));
        }
    }
}