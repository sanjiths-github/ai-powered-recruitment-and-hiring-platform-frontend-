package io.remotesaas.recruitment;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.net.Uri;
import android.provider.OpenableColumns;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import android.webkit.CookieManager;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.util.UUID;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

@CapacitorPlugin(name = "RecruitmentNative")
public class RecruitmentNativePlugin extends Plugin {
    private static final String KEY = "remotesaas.session.v1";
    private static final int MAX_UPLOAD = 5 * 1024 * 1024;
    private SharedPreferences prefs() { return getContext().getSharedPreferences("native_session", 0); }
    private String origin() {
        Uri url = Uri.parse(getBridge().getConfig().getServerUrl());
        if (url.getHost() == null || !("https".equals(url.getScheme()) || BuildConfig.DEBUG && "http".equals(url.getScheme()))) throw new IllegalStateException("Untrusted workspace configuration");
        return url.getScheme() + "://" + url.getAuthority();
    }
    private SecretKey key() throws Exception {
        KeyStore store = KeyStore.getInstance("AndroidKeyStore"); store.load(null);
        if (store.containsAlias(KEY)) return (SecretKey) store.getKey(KEY, null);
        KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        generator.init(new KeyGenParameterSpec.Builder(KEY, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());
        return generator.generateKey();
    }

    // Only native code sees the refresh cookie. JavaScript receives no credential or key material.
    @PluginMethod public void persistSession(PluginCall call) {
        try {
            String cookies = CookieManager.getInstance().getCookie(origin() + "/api/v1/auth/refresh");
            if (cookies == null || !cookies.contains("refreshToken=")) { call.resolve(); return; }
            StringBuilder selected = new StringBuilder();
            for (String part : cookies.split(";")) if (part.trim().startsWith("refreshToken=") || part.trim().startsWith("remote_csrf=")) selected.append(part.trim()).append(";");
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding"); cipher.init(Cipher.ENCRYPT_MODE, key()); cipher.updateAAD(origin().getBytes(StandardCharsets.UTF_8));
            byte[] encrypted = cipher.doFinal(selected.toString().getBytes(StandardCharsets.UTF_8));
            prefs().edit().putString("iv", Base64.encodeToString(cipher.getIV(), Base64.NO_WRAP)).putString("value", Base64.encodeToString(encrypted, Base64.NO_WRAP)).apply();
            CookieManager.getInstance().flush(); call.resolve();
        } catch (Exception error) { call.reject("Unable to protect this session on the device."); }
    }
    @PluginMethod public void restoreSession(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            try {
                String saved = prefs().getString("value", null);
                String current = CookieManager.getInstance().getCookie(origin() + "/api/v1/auth/refresh");
                if (saved == null || current != null && current.contains("refreshToken=")) { call.resolve(); return; }
                Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
                cipher.init(Cipher.DECRYPT_MODE, key(), new GCMParameterSpec(128, Base64.decode(prefs().getString("iv", ""), Base64.NO_WRAP)));
                cipher.updateAAD(origin().getBytes(StandardCharsets.UTF_8));
                String plain = new String(cipher.doFinal(Base64.decode(saved, Base64.NO_WRAP)), StandardCharsets.UTF_8);
                String refresh = null, csrf = null;
                for (String part : plain.split(";")) { if (part.startsWith("refreshToken=")) refresh = part; if (part.startsWith("remote_csrf=")) csrf = part; }
                if (refresh == null || csrf == null) { prefs().edit().clear().apply(); call.resolve(); return; }
                String secure = origin().startsWith("https:") ? "; Secure" : "";
                String csrfCookie = csrf + "; Path=/; SameSite=Strict" + secure;
                CookieManager.getInstance().setCookie(origin() + "/api/v1/auth/refresh", refresh + "; Path=/api/v1/auth; HttpOnly; SameSite=Strict" + secure, ok -> {
                    CookieManager.getInstance().setCookie(origin(), csrfCookie, complete -> { CookieManager.getInstance().flush(); call.resolve(); });
                });
            } catch (Exception error) { prefs().edit().clear().apply(); call.resolve(); }
        });
    }
    @PluginMethod public void clearSession(PluginCall call) {
        prefs().edit().clear().apply();
        getActivity().runOnUiThread(() -> {
            try {
                CookieManager.getInstance().setCookie(origin() + "/api/v1/auth/refresh", "refreshToken=; Path=/api/v1/auth; Max-Age=0; HttpOnly", ok -> {
                    CookieManager.getInstance().setCookie(origin(), "remote_csrf=; Path=/; Max-Age=0", complete -> { CookieManager.getInstance().flush(); call.resolve(); });
                });
            } catch (Exception error) { call.reject("Unable to clear the device session."); }
        });
    }

    // Android's Storage Access Framework grants access only to the user's chosen file/location.
    @PluginMethod public void pickDocument(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT); intent.addCategory(Intent.CATEGORY_OPENABLE); intent.setType("*/*");
        intent.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"application/pdf", "image/jpeg", "image/png", "image/webp", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"});
        startActivityForResult(call, intent, "documentPicked");
    }
    @ActivityCallback private void documentPicked(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) { call.reject("Document selection cancelled."); return; }
        try {
            Uri uri = result.getData().getData(); if (uri == null) throw new IllegalArgumentException();
            String name = "document", mime = getContext().getContentResolver().getType(uri);
            try (Cursor cursor = getContext().getContentResolver().query(uri, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) { if (cursor != null && cursor.moveToFirst()) name = cursor.getString(0); }
            ByteArrayOutputStream output = new ByteArrayOutputStream();
            try (InputStream input = getContext().getContentResolver().openInputStream(uri)) {
                if (input == null) throw new IllegalArgumentException();
                byte[] buffer = new byte[8192]; int read;
                while ((read = input.read(buffer)) != -1) { if (output.size() + read > MAX_UPLOAD) throw new IllegalArgumentException(); output.write(buffer, 0, read); }
            }
            JSObject response = new JSObject(); response.put("name", name); response.put("mime", mime == null ? "application/octet-stream" : mime); response.put("base64", Base64.encodeToString(output.toByteArray(), Base64.NO_WRAP)); call.resolve(response);
        } catch (Exception error) { call.reject("Unable to read the selected file. Choose a document up to 5 MB."); }
    }
    @PluginMethod public void saveDocument(PluginCall call) {
        String value = call.getString("base64"), name = call.getString("name"), mime = call.getString("mime");
        if (value == null || value.length() > 28 * 1024 * 1024 || name == null || mime == null) { call.reject("Invalid download."); return; }
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT); intent.addCategory(Intent.CATEGORY_OPENABLE); intent.setType(mime); intent.putExtra(Intent.EXTRA_TITLE, name.replaceAll("[\\\\/\\r\\n]", "_"));
        startActivityForResult(call, intent, "documentSaved");
    }
    @ActivityCallback private void documentSaved(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) { call.reject("Download cancelled."); return; }
        try (OutputStream output = getContext().getContentResolver().openOutputStream(result.getData().getData(), "wt")) {
            if (output == null) throw new IllegalArgumentException();
            output.write(Base64.decode(call.getString("base64"), Base64.DEFAULT));
            JSObject response = new JSObject(); response.put("saved", true); call.resolve(response);
        } catch (Exception error) { call.reject("Unable to save this document."); }
    }
    @PluginMethod public void retryWorkspace(PluginCall call) { getActivity().runOnUiThread(() -> { getBridge().getWebView().loadUrl(origin()); call.resolve(); }); }
    @PluginMethod public void previewPdf(PluginCall call) {
        try {
            String value = call.getString("base64"); if (value == null || value.length() > 28 * 1024 * 1024) throw new IllegalArgumentException();
            File file = new File(getContext().getCacheDir(), "pdf-" + UUID.randomUUID() + ".pdf");
            try (OutputStream output = new FileOutputStream(file)) { output.write(Base64.decode(value, Base64.DEFAULT)); }
            Intent intent = new Intent(getContext(), PrivatePdfActivity.class); intent.putExtra("document", file.getName()); getActivity().startActivity(intent); call.resolve();
        } catch (Exception error) { call.reject("Unable to preview this PDF."); }
    }
}
