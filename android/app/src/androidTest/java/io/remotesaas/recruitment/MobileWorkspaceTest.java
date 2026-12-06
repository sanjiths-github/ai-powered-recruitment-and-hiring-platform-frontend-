package io.remotesaas.recruitment;

import android.content.Context;
import android.content.Intent;
import android.webkit.WebView;
import android.util.Base64;
import androidx.test.platform.app.InstrumentationRegistry;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import static org.junit.Assert.*;

// These tests run in the installed app's actual WebView on the selected BlueStacks device.
@RunWith(AndroidJUnit4.class)
public class MobileWorkspaceTest {
    private WebView view;
    private String evaluate(String javascript) throws Exception {
        AtomicReference<String> result = new AtomicReference<>("null"); CountDownLatch latch = new CountDownLatch(1);
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> view.evaluateJavascript(javascript, value -> { result.set(value); latch.countDown(); }));
        assertTrue("WebView script timed out", latch.await(10, TimeUnit.SECONDS)); return result.get();
    }
    private void waitFor(String condition, int seconds) throws Exception {
        for (int attempt = 0; attempt < seconds * 2; attempt++) { if ("true".equals(evaluate(condition))) return; Thread.sleep(500); }
        fail("Condition timed out: " + condition + "; page=" + evaluate("JSON.stringify({path:location.href,text:document.body.innerText.slice(0,1200)})"));
    }
    @Test public void realLocalWorkspaceJourney() throws Exception {
        String encoded = InstrumentationRegistry.getArguments().getString("qa"); assertNotNull("Pass the generated local QA fixture", encoded);
        JSONObject qa = new JSONObject(new String(Base64.decode(encoded, Base64.DEFAULT), StandardCharsets.UTF_8));
        Context context = InstrumentationRegistry.getInstrumentation().getTargetContext();
        Intent intent = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName()); assertNotNull(intent); intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        MainActivity activity = (MainActivity) InstrumentationRegistry.getInstrumentation().startActivitySync(intent);
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> activity.setRequestedOrientation(android.content.pm.ActivityInfo.SCREEN_ORIENTATION_PORTRAIT));
        view = activity.getBridge().getWebView();
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> view.loadUrl(activity.getBridge().getConfig().getServerUrl() + "/login"));
        waitFor("!!document.querySelector('input[type=email]')", 90);
        assertEquals("true", evaluate("window.Capacitor.isNativePlatform()"));
        // Exercise the real login form and its normal React/authentication handlers.
        evaluate("(async()=>{let set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;let email=document.querySelector('input[type=email]'),password=document.querySelector('input[type=password]');set.call(email," + JSONObject.quote(qa.getString("recruiter")) + ");email.dispatchEvent(new Event('input',{bubbles:true}));set.call(password," + JSONObject.quote(qa.getString("password")) + ");password.dispatchEvent(new Event('input',{bubbles:true}));await new Promise(r=>setTimeout(r,100));document.querySelector('form').requestSubmit();})()");
        waitFor("!!document.querySelector('.mobile-bottom-nav')", 60);
        assertEquals("true", evaluate("document.documentElement.classList.contains('mobile-native')"));
        assertEquals("false", evaluate("document.cookie.includes('refreshToken=')"));
        // API requests originate inside BlueStacks and pass through the same Next/Express gateway.
        java.io.ByteArrayOutputStream source = new java.io.ByteArrayOutputStream();
        try (java.io.InputStream input = InstrumentationRegistry.getInstrumentation().getContext().getAssets().open("mobile-workflow.js")) { byte[] bytes = new byte[8192]; int count; while ((count = input.read(bytes)) != -1) source.write(bytes,0,count); }
        String script = source.toString("UTF-8");
        evaluate("window.__mobileQa=" + qa.toString() + ";" + script);
        waitFor("!!window.__mobileQaResult", 240);
        String json = new JSONObject("{\"value\":" + evaluate("JSON.stringify(window.__mobileQaResult)") + "}").getString("value");
        JSONObject results = new JSONObject(json);
        android.os.Bundle report = new android.os.Bundle(); report.putString("stream", "MOBILE_RESULTS=" + json + "\n");
        InstrumentationRegistry.getInstrumentation().sendStatus(0, report);
        assertTrue(json, results.optBoolean("passed"));
        try (java.io.OutputStream output = context.openFileOutput("mobile-test-results.json", Context.MODE_PRIVATE)) { output.write(json.getBytes(StandardCharsets.UTF_8)); }
        // Persisted credentials must be ciphertext and must not contain the fixture password.
        String encrypted = context.getSharedPreferences("native_session", 0).getString("value", "");
        assertFalse("Encrypted session was not persisted", encrypted.isEmpty());
        assertFalse(encrypted.contains(qa.getString("password")));
    }
}
