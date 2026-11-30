package uz.kassa.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.speech.RecognizerIntent;
import android.util.Base64;
import android.view.View;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.core.content.FileProvider;
import androidx.webkit.WebViewAssetLoader;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.Locale;

public class MainActivity extends Activity {

    private static final String HOME = "https://appassets.androidplatform.net/assets/www/index.html";
    private static final int REQ_VOICE = 11;
    private static final int REQ_FILE = 12;
    private static final String[] ICONS = {"A", "B", "C", "D", "E"};

    private WebView web;
    private WebViewAssetLoader loader;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private ValueCallback<Uri[]> fileCallback;
    private String voiceCallbackId;
    private String launchAction;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        launchAction = actionFrom(getIntent());
        web = new WebView(this);
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);

        loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return loader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if ("appassets.androidplatform.net".equals(u.getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException ignored) { }
                return true;
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = callback;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                try {
                    startActivityForResult(Intent.createChooser(i, "Выберите файл"), REQ_FILE);
                } catch (ActivityNotFoundException e) {
                    fileCallback = null;
                    return false;
                }
                return true;
            }
        });

        web.addJavascriptInterface(new Bridge(), "AndroidApp");
        setBars(false);
        web.loadUrl(HOME);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        String a = actionFrom(intent);
        if (a != null) js("window.__appLaunch && window.__appLaunch(" + JSONObject.quote(a) + ")");
    }

    @Override
    protected void onPause() {
        super.onPause();
        js("window.__pushWidget && window.__pushWidget()");
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    private static String actionFrom(Intent i) {
        return i == null ? null : i.getStringExtra("open");
    }

    private void js(String code) {
        ui.post(() -> { if (web != null) web.evaluateJavascript(code, null); });
    }

    private void callback(String id, boolean ok, String payload) {
        js("window.__appCb(" + JSONObject.quote(id) + "," + ok + "," + JSONObject.quote(payload == null ? "" : payload) + ")");
    }

    private void setBars(boolean dark) {
        Window w = getWindow();
        int bg = dark ? Color.parseColor("#0E1412") : Color.parseColor("#F3F5F2");
        w.setStatusBarColor(bg);
        w.setNavigationBarColor(bg);
        if (web != null) web.setBackgroundColor(bg);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            int flags = w.getDecorView().getSystemUiVisibility();
            if (dark) flags &= ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            else flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                if (dark) flags &= ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                else flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            }
            w.getDecorView().setSystemUiVisibility(flags);
        }
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req == REQ_VOICE && voiceCallbackId != null) {
            String id = voiceCallbackId;
            voiceCallbackId = null;
            if (res == RESULT_OK && data != null) {
                ArrayList<String> r = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
                callback(id, true, r != null && !r.isEmpty() ? r.get(0) : "");
            } else {
                callback(id, false, "cancel");
            }
        } else if (req == REQ_FILE && fileCallback != null) {
            Uri u = (res == RESULT_OK && data != null) ? data.getData() : null;
            fileCallback.onReceiveValue(u == null ? null : new Uri[]{u});
            fileCallback = null;
        }
    }

    private static String httpGet(String address) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(address).openConnection();
        c.setConnectTimeout(10000);
        c.setReadTimeout(10000);
        c.setRequestProperty("User-Agent", "KassaApp/1.0 (Android)");
        try (InputStream in = c.getInputStream(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] b = new byte[8192];
            int n;
            while ((n = in.read(b)) > 0) out.write(b, 0, n);
            return out.toString("UTF-8");
        } finally {
            c.disconnect();
        }
    }

    private static String mimeFor(String name) {
        String n = name.toLowerCase(Locale.ROOT);
        if (n.endsWith(".pdf")) return "application/pdf";
        if (n.endsWith(".docx")) return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
        if (n.endsWith(".json")) return "application/json";
        if (n.endsWith(".csv")) return "text/csv";
        return "application/octet-stream";
    }

    private class Bridge {

        @JavascriptInterface
        public String getVersion() {
            try {
                PackageInfo p = getPackageManager().getPackageInfo(getPackageName(), 0);
                return p.versionName;
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public String getLaunchAction() {
            String a = launchAction;
            launchAction = null;
            return a == null ? "" : a;
        }

        @JavascriptInterface
        public void setDarkBars(boolean dark) {
            ui.post(() -> setBars(dark));
        }

        /** Central Bank of Uzbekistan rates. date = "" for today, or yyyy-mm-dd. */
        @JavascriptInterface
        public void fetchRates(String id, String date) {
            new Thread(() -> {
                try {
                    String usd = "", eur = "", day = "";
                    if (date == null || date.isEmpty()) {
                        JSONArray a = new JSONArray(httpGet("https://cbu.uz/ru/arkhiv-kursov-valyut/json/"));
                        for (int i = 0; i < a.length(); i++) {
                            JSONObject o = a.getJSONObject(i);
                            if ("USD".equals(o.optString("Ccy"))) { usd = o.optString("Rate"); day = o.optString("Date"); }
                            if ("EUR".equals(o.optString("Ccy"))) eur = o.optString("Rate");
                        }
                    } else {
                        JSONArray u = new JSONArray(httpGet("https://cbu.uz/ru/arkhiv-kursov-valyut/json/USD/" + date + "/"));
                        JSONArray e = new JSONArray(httpGet("https://cbu.uz/ru/arkhiv-kursov-valyut/json/EUR/" + date + "/"));
                        if (u.length() > 0) { usd = u.getJSONObject(0).optString("Rate"); day = u.getJSONObject(0).optString("Date"); }
                        if (e.length() > 0) eur = e.getJSONObject(0).optString("Rate");
                    }
                    JSONObject r = new JSONObject();
                    r.put("usd", usd);
                    r.put("eur", eur);
                    r.put("date", day);
                    callback(id, !usd.isEmpty(), r.toString());
                } catch (Exception ex) {
                    callback(id, false, String.valueOf(ex.getMessage()));
                }
            }).start();
        }

        @JavascriptInterface
        public void startVoice(String id, String lang) {
            ui.post(() -> {
                Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, lang);
                i.putExtra(RecognizerIntent.EXTRA_PROMPT, "uz-UZ".equals(lang) ? "Gapiring: nima, qancha" : "Скажите: что, сколько, когда");
                try {
                    voiceCallbackId = id;
                    startActivityForResult(i, REQ_VOICE);
                } catch (ActivityNotFoundException e) {
                    voiceCallbackId = null;
                    callback(id, false, "на телефоне нет распознавания речи Google");
                }
            });
        }

        /** Saves the file to Downloads (Android 10+) or app storage, then offers to send/open it. */
        @JavascriptInterface
        public String saveFile(String name, String base64) {
            try {
                byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
                String mime = mimeFor(name);
                String where;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.Downloads.DISPLAY_NAME, name);
                    v.put(MediaStore.Downloads.MIME_TYPE, mime);
                    v.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Kassa");
                    Uri uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                    if (uri == null) throw new IllegalStateException("no uri");
                    try (OutputStream o = getContentResolver().openOutputStream(uri)) { o.write(bytes); }
                    where = "Загрузки/Kassa";
                } else {
                    File dir = new File(getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), "Kassa");
                    dir.mkdirs();
                    try (FileOutputStream o = new FileOutputStream(new File(dir, name))) { o.write(bytes); }
                    where = "память приложения";
                }
                File shareDir = new File(getCacheDir(), "share");
                shareDir.mkdirs();
                File f = new File(shareDir, name);
                try (FileOutputStream o = new FileOutputStream(f)) { o.write(bytes); }
                Uri shareUri = FileProvider.getUriForFile(MainActivity.this, "uz.kassa.app.files", f);
                final String msg = "Сохранено: " + where + "/" + name;
                ui.post(() -> {
                    Toast.makeText(MainActivity.this, msg, Toast.LENGTH_LONG).show();
                    Intent send = new Intent(Intent.ACTION_SEND);
                    send.setType(mime);
                    send.putExtra(Intent.EXTRA_STREAM, shareUri);
                    send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    try { startActivity(Intent.createChooser(send, "Отправить или открыть")); } catch (Exception ignored) { }
                });
                return "ok";
            } catch (Exception e) {
                return String.valueOf(e.getMessage());
            }
        }

        @JavascriptInterface
        public void updateWidget(String json) {
            getSharedPreferences(WidgetUtil.PREFS, MODE_PRIVATE).edit().putString(WidgetUtil.KEY, json).apply();
            WidgetUtil.updateAll(MainActivity.this);
        }

        @JavascriptInterface
        public String getIcon() {
            PackageManager pm = getPackageManager();
            for (String k : ICONS) {
                int st = pm.getComponentEnabledSetting(new ComponentName(MainActivity.this, getPackageName() + ".Icon" + k));
                if (st == PackageManager.COMPONENT_ENABLED_STATE_ENABLED) return k;
            }
            return "A";
        }

        @JavascriptInterface
        public void setIcon(String letter) {
            PackageManager pm = getPackageManager();
            for (String k : ICONS) {
                pm.setComponentEnabledSetting(
                        new ComponentName(MainActivity.this, getPackageName() + ".Icon" + k),
                        k.equals(letter) ? PackageManager.COMPONENT_ENABLED_STATE_ENABLED : PackageManager.COMPONENT_ENABLED_STATE_DISABLED,
                        PackageManager.DONT_KILL_APP);
            }
        }
    }
}
