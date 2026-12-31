package com.qwairah.soft;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.provider.ContactsContract;
import android.provider.MediaStore;
import android.provider.Settings;
import android.speech.RecognizerIntent;
import android.speech.tts.TextToSpeech;
import android.telephony.SmsManager;
import android.util.Base64;

import androidx.activity.result.ActivityResult;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.util.ArrayList;
import java.util.Locale;

@CapacitorPlugin(name = "QwairahNative")
public class QwairahNative extends Plugin {

    private TextToSpeech tts;
    private boolean ttsReady = false;
    private File pendingPhotoFile;

    @Override
    public void load() {
        tts = new TextToSpeech(getContext(), status -> {
            if (status == TextToSpeech.SUCCESS) {
                ttsReady = true;
                tts.setLanguage(new Locale("ar"));
            }
        });
    }

    @PluginMethod
    public void speak(PluginCall call) {
        String text = call.getString("text", "");
        String lang = call.getString("lang", "ar");
        if (text.isEmpty()) {
            call.resolve();
            return;
        }
        if (tts != null && ttsReady) {
            if (lang != null && !lang.isEmpty()) {
                tts.setLanguage(Locale.forLanguageTag(lang));
            }
            tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "qwr_tts");
            call.resolve();
        } else {
            call.reject("TTS not initialized");
        }
    }

    @PluginMethod
    public void recognizeSpeech(PluginCall call) {
        if (ContextCompat.checkSelfPermission(getContext(), Manifest.permission.RECORD_AUDIO)
                != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(getActivity(),
                    new String[]{Manifest.permission.RECORD_AUDIO}, 1001);
        }

        String lang = call.getString("lang", "ar-YE");
        String prompt = call.getString("prompt", "تحدث الآن");

        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,
                RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang);
        intent.putExtra(RecognizerIntent.EXTRA_PROMPT, prompt);

        if (intent.resolveActivity(getContext().getPackageManager()) == null) {
            call.reject("Speech recognition not available on device");
            return;
        }

        startActivityForResult(call, intent, "onSpeechResult");
    }

    @ActivityCallback
    private void onSpeechResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() == Activity.RESULT_OK && result.getData() != null) {
            ArrayList<String> matches = result.getData()
                    .getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            JSObject ret = new JSObject();
            JSArray arr = new JSArray();
            if (matches != null) {
                for (String m : matches) {
                    arr.put(m);
                }
                ret.put("text", matches.isEmpty() ? "" : matches.get(0));
            } else {
                ret.put("text", "");
            }
            ret.put("matches", arr);
            call.resolve(ret);
        } else {
            call.reject("Speech recognition cancelled or failed");
        }
    }

    @PluginMethod
    public void deviceId(PluginCall call) {
        String androidId = Settings.Secure.getString(
                getContext().getContentResolver(), Settings.Secure.ANDROID_ID);
        JSObject ret = new JSObject();
        ret.put("id", androidId != null ? androidId : "");
        call.resolve(ret);
    }

    @PluginMethod
    public void sendWhatsApp(PluginCall call) {
        String phone = call.getString("phone", "").replaceAll("\\D+", "");
        String text = call.getString("text", "");
        String base64 = call.getString("base64", "");
        String mime = call.getString("mime", "image/png");
        String name = call.getString("name", "invoice.png").replaceAll("[^a-zA-Z0-9._-]", "_");
        String pkg = call.getString("pkg", "com.whatsapp");

        try {
            Intent intent = new Intent();
            String authority = getContext().getPackageName() + ".fileprovider";

            if (base64 != null && !base64.isEmpty()) {
                File shareDir = new File(getContext().getCacheDir(), "qwairah_share");
                if (!shareDir.exists()) {
                    shareDir.mkdirs();
                }
                File outFile = new File(shareDir, name);
                byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
                try (FileOutputStream fos = new FileOutputStream(outFile)) {
                    fos.write(bytes);
                }
                Uri uri = FileProvider.getUriForFile(getContext(), authority, outFile);

                intent.setAction(Intent.ACTION_SEND);
                intent.setType(mime != null && !mime.isEmpty() ? mime : "image/png");
                intent.putExtra(Intent.EXTRA_STREAM, uri);
                if (text != null && !text.isEmpty()) {
                    intent.putExtra(Intent.EXTRA_TEXT, text);
                }
                if (phone != null && !phone.isEmpty()) {
                    intent.putExtra("jid", phone + "@s.whatsapp.net");
                }
                intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            } else {
                String url = "https://wa.me/" + phone + (text != null && !text.isEmpty()
                        ? "?text=" + Uri.encode(text) : "");
                intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            }

            if (pkg != null && !pkg.isEmpty() && isPackageInstalled(pkg)) {
                intent.setPackage(pkg);
            }
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("sendWhatsApp failed: " + e.getMessage());
        }
    }

    @PluginMethod
    public void pickContact(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_PICK, ContactsContract.CommonDataKinds.Phone.CONTENT_URI);
        startActivityForResult(call, intent, "onContactPicked");
    }

    @ActivityCallback
    private void onContactPicked(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() == Activity.RESULT_OK && result.getData() != null && result.getData().getData() != null) {
            Uri uri = result.getData().getData();
            String name = "";
            String phone = "";
            try (Cursor cursor = getContext().getContentResolver().query(
                    uri,
                    new String[]{
                            ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME,
                            ContactsContract.CommonDataKinds.Phone.NUMBER
                    },
                    null, null, null)) {
                if (cursor != null && cursor.moveToFirst()) {
                    int nameIdx = cursor.getColumnIndex(ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME);
                    int phoneIdx = cursor.getColumnIndex(ContactsContract.CommonDataKinds.Phone.NUMBER);
                    if (nameIdx >= 0) name = cursor.getString(nameIdx);
                    if (phoneIdx >= 0) phone = cursor.getString(phoneIdx);
                }
            }
            JSObject ret = new JSObject();
            ret.put("name", name != null ? name : "");
            ret.put("phone", phone != null ? phone : "");
            call.resolve(ret);
        } else {
            call.reject("Contact pick cancelled");
        }
    }

    @PluginMethod
    public void sendSms(PluginCall call) {
        String phone = call.getString("phone", "");
        String text = call.getString("text", "");
        if (ContextCompat.checkSelfPermission(getContext(), Manifest.permission.SEND_SMS)
                != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(getActivity(),
                    new String[]{Manifest.permission.SEND_SMS}, 1002);
        }
        try {
            SmsManager smsManager = SmsManager.getDefault();
            ArrayList<String> parts = smsManager.divideMessage(text);
            smsManager.sendMultipartTextMessage(phone, null, parts, null, null);
            call.resolve();
        } catch (Exception e) {
            call.reject("SMS failed: " + e.getMessage());
        }
    }

    @PluginMethod
    public void takePhoto(PluginCall call) {
        if (ContextCompat.checkSelfPermission(getContext(), Manifest.permission.CAMERA)
                != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(getActivity(),
                    new String[]{Manifest.permission.CAMERA}, 1003);
        }
        try {
            File photoDir = new File(getContext().getCacheDir(), "qwairah_photos");
            if (!photoDir.exists()) {
                photoDir.mkdirs();
            }
            pendingPhotoFile = new File(photoDir, "photo_" + System.currentTimeMillis() + ".jpg");
            Uri photoUri = FileProvider.getUriForFile(
                    getContext(),
                    getContext().getPackageName() + ".fileprovider",
                    pendingPhotoFile
            );
            Intent intent = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
            intent.putExtra(MediaStore.EXTRA_OUTPUT, photoUri);
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
            startActivityForResult(call, intent, "onPhotoTaken");
        } catch (Exception e) {
            call.reject("takePhoto failed: " + e.getMessage());
        }
    }

    @ActivityCallback
    private void onPhotoTaken(PluginCall call, ActivityResult result) {
        if (call == null) return;
        try {
            Bitmap bmp = null;
            if (pendingPhotoFile != null && pendingPhotoFile.exists() && pendingPhotoFile.length() > 0) {
                bmp = BitmapFactory.decodeFile(pendingPhotoFile.getAbsolutePath());
            } else if (result.getData() != null && result.getData().getExtras() != null) {
                Object dataObj = result.getData().getExtras().get("data");
                if (dataObj instanceof Bitmap) {
                    bmp = (Bitmap) dataObj;
                }
            }
            if (bmp == null) {
                call.reject("Photo capture cancelled or empty");
                return;
            }
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            bmp.compress(Bitmap.CompressFormat.JPEG, 85, baos);
            String b64 = Base64.encodeToString(baos.toByteArray(), Base64.NO_WRAP);
            JSObject ret = new JSObject();
            ret.put("base64", b64);
            ret.put("dataUrl", "data:image/jpeg;base64," + b64);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("onPhotoTaken error: " + e.getMessage());
        }
    }

    private boolean isPackageInstalled(String pkg) {
        try {
            getContext().getPackageManager().getPackageInfo(pkg, 0);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    @Override
    protected void handleOnDestroy() {
        if (tts != null) {
            tts.stop();
            tts.shutdown();
        }
        super.handleOnDestroy();
    }
}
