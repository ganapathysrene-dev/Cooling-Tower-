package in.chillerlab.offline;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/** Offline WebView host for ChillerLab. The page is the only content; network loads stay blocked. */
public class Main extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final int PICK = 10, SAVE = 20;
    private WebView web, printer;
    private ValueCallback<Uri[]> picker;
    private byte[] payload;

    private static boolean local(Uri u) {
        return "https".equals(u.getScheme()) && HOST.equals(u.getAuthority()) && "/index.html".equals(u.getPath());
    }

    private void info(String s) { Toast.makeText(this, s, Toast.LENGTH_LONG).show(); }

    private void browse(Uri u) {
        String s = u.getScheme();
        if (!"https".equals(s) && !"http".equals(s)) return;
        try { startActivity(new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE)); }
        catch (Exception e) { info("No browser available."); }
    }

    @Override public void onCreate(Bundle b) {
        super.onCreate(b);
        FrameLayout root = new FrameLayout(this);
        web = new WebView(this);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 35) root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override public WindowInsets onApplyWindowInsets(View v, WindowInsets w) {
                android.graphics.Insets i = w.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            }
        });
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setBlockNetworkLoads(true);
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                if (local(r.getUrl()) && r.isForMainFrame()) try {
                    return new WebResourceResponse("text/html", "utf-8", getAssets().open("index.html"));
                } catch (Exception e) { /* fall through to an empty response */ }
                return new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                if (local(r.getUrl())) return false;
                if (r.isForMainFrame() && r.hasGesture()) browse(r.getUrl());
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (picker != null) picker.onReceiveValue(null);
                picker = cb;
                try {
                    startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), PICK);
                } catch (Exception e) {
                    picker = null;
                    cb.onReceiveValue(null);
                    info("Unable to open file picker.");
                }
                return true;
            }
        });
        web.addJavascriptInterface(new Host(), "ChillerHost");
        web.loadUrl("https://" + HOST + "/index.html");
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        Uri u = result == RESULT_OK && data != null ? data.getData() : null;
        if (u != null && !"content".equals(u.getScheme())) u = null;
        if (code == PICK && picker != null) {
            picker.onReceiveValue(u == null ? null : new Uri[] {u});
            picker = null;
        }
        if (code == SAVE) {
            final byte[] bytes = payload;
            final Uri target = u;
            payload = null;
            if (u == null || bytes == null) return;
            new Thread(new Runnable() { @Override public void run() {
                String msg = "File saved.";
                try (OutputStream o = getContentResolver().openOutputStream(target, "wt")) { o.write(bytes); }
                catch (Exception e) { msg = "Export failed. Please select another folder."; }
                final String m = msg;
                runOnUiThread(new Runnable() { @Override public void run() { info(m); } });
            }}).start();
        }
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("(function(){const d=document.querySelector('#inputGuide[open],#panel[open]');if(d){d.close();return true}if(document.body.classList.contains('nav-open')){document.body.classList.remove('nav-open');return true}return false})()",
            new ValueCallback<String>() { @Override public void onReceiveValue(String r) {
                if ("true".equals(r)) return;
                if (web.canGoBack()) web.goBack(); else moveTaskToBack(true);
            }});
    }

    @Override public void onDestroy() {
        web.removeJavascriptInterface("ChillerHost");
        web.destroy();
        if (printer != null) printer.destroy();
        super.onDestroy();
    }

    private void print(WebView v, String title) {
        try {
            ((PrintManager) getSystemService(Context.PRINT_SERVICE)).print(title, v.createPrintDocumentAdapter(title),
                new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build());
        } catch (Exception e) { info("Android print service unavailable."); }
    }

    private void save(final String name, final byte[] bytes, final String mime) {
        runOnUiThread(new Runnable() { @Override public void run() {
            if (payload != null) { info("Finish the open export first."); return; }
            payload = bytes;
            try {
                startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime)
                    .putExtra(Intent.EXTRA_TITLE, name.replace('/', '_')), SAVE);
            } catch (Exception e) { payload = null; info("Unable to open save dialog."); }
        }});
    }

    /** Called from the page. */
    public final class Host {
        @JavascriptInterface public void save(String name, String text) {
            if (name == null || text == null || text.length() > 45000000) return;
            Main.this.save(name, text.getBytes(StandardCharsets.UTF_8),
                name.endsWith(".json") ? "application/json" : name.endsWith(".csv") ? "text/csv" : "text/plain");
        }
        @JavascriptInterface public void saveBase64(String name, String data) {
            if (name == null || data == null || data.length() > 20000000) return;
            try {
                Main.this.save(name, Base64.decode(data, Base64.DEFAULT),
                    name.endsWith(".xlsx") ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" : "application/octet-stream");
            } catch (IllegalArgumentException e) { /* not base64: ignore */ }
        }
        @JavascriptInterface public void printPage() {
            runOnUiThread(new Runnable() { @Override public void run() { print(web, "ChillerLab"); } });
        }
        @JavascriptInterface public void printHtml(final String title, final String html) {
            if (title == null || html == null || html.length() > 20000000) return;
            runOnUiThread(new Runnable() { @Override public void run() {
                if (printer != null) printer.destroy();
                printer = new WebView(Main.this);
                printer.getSettings().setBlockNetworkLoads(true);
                printer.setWebViewClient(new WebViewClient() {
                    private boolean done;
                    @Override public void onPageFinished(WebView v, String url) {
                        if (done) return;
                        done = true;
                        print(v, title);
                    }
                });
                printer.loadDataWithBaseURL(null, html, "text/html", "utf-8", null);
            }});
        }
        @JavascriptInterface public void open(final String url) {
            if (url == null) return;
            runOnUiThread(new Runnable() { @Override public void run() { browse(Uri.parse(url)); } });
        }
    }
}
