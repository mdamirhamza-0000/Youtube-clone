package com.youtubeclone.web;

import android.app.Activity;
import android.app.DownloadManager;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.FrameLayout;
import android.widget.Toast;

import androidx.webkit.WebViewAssetLoader;

/**
 * Web app ko WebView mein chalata hai. Files APK ke assets se https://appassets.androidplatform.net
 * par serve hoti hain (https origin, taaki YouTube ka embedded player chale).
 */
public class MainActivity extends Activity {

    private static final String HOST = "appassets.androidplatform.net";
    /** APK ke andar bundled copy (offline / Pages na khule to fallback). */
    private static final String LOCAL = "https://" + HOST + "/assets/index.html";
    /** Asli site: GitHub Pages. Isse web update hote hi app mein dikhta hai, APK dobara install nahi karna padta. */
    private static final String PAGES_HOST = "mdamirhamza-0000.github.io";
    private static final String HOME = "https://" + PAGES_HOST + "/Youtube-clone/";

    private boolean usingLocal = false;

    private WebView web;
    private FrameLayout root;
    private View customView;
    private WebChromeClient.CustomViewCallback customCallback;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#0F0F0F"));
        setContentView(root);

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .setDomain(HOST)
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#0F0F0F"));
        root.addView(web, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        CookieManager cm = CookieManager.getInstance();
        cm.setAcceptCookie(true);
        cm.setAcceptThirdPartyCookies(web, true);

        web.setWebViewClient(new android.webkit.WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return loader.shouldInterceptRequest(r.getUrl());
            }

            /** Pages load na ho paye (offline / error) to bundled copy chalao. */
            private void fallback(WebView v, WebResourceRequest r) {
                if (usingLocal || !r.isForMainFrame() || !PAGES_HOST.equals(r.getUrl().getHost())) return;
                usingLocal = true;
                String q = r.getUrl().getQuery();
                v.loadUrl(LOCAL + (q == null ? "" : "?" + q));
            }

            @Override
            public void onReceivedError(WebView v, WebResourceRequest r, android.webkit.WebResourceError e) {
                fallback(v, r);
            }

            @Override
            public void onReceivedHttpError(WebView v, WebResourceRequest r, WebResourceResponse e) {
                if (e.getStatusCode() >= 400) fallback(v, r);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (HOST.equals(u.getHost()) || PAGES_HOST.equals(u.getHost())) return false;
                if (u.getFragment() != null && u.getFragment().startsWith("ytdl=")) {
                    download(u);
                    return true;
                }
                openExternal(u);
                return true;
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onShowCustomView(View view, CustomViewCallback cb) {
                if (customView != null) { cb.onCustomViewHidden(); return; }
                customView = view;
                customCallback = cb;
                web.setVisibility(View.GONE);
                root.addView(view, new FrameLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
                immersive(true);
            }

            @Override
            public void onHideCustomView() {
                if (customView == null) return;
                root.removeView(customView);
                customView = null;
                web.setVisibility(View.VISIBLE);
                immersive(false);
                if (customCallback != null) customCallback.onCustomViewHidden();
                customCallback = null;
            }
        });

        if (b != null) {
            web.restoreState(b);
        } else {
            web.loadUrl(urlFor(getIntent()));
        }
    }

    private String base() {
        return usingLocal ? LOCAL : HOME;
    }

    /** youtube.com / youtu.be link se aaye to seedha video kholo (?v=ID). */
    private String urlFor(Intent i) {
        Uri d = i == null ? null : i.getData();
        if (d != null) {
            String id = null;
            String host = d.getHost() == null ? "" : d.getHost();
            if (host.equals("youtu.be")) {
                id = d.getLastPathSegment();
            } else {
                id = d.getQueryParameter("v");
                if (id == null && d.getPathSegments().size() >= 2) {
                    String first = d.getPathSegments().get(0);
                    if (first.equals("shorts") || first.equals("live") || first.equals("embed")) {
                        id = d.getPathSegments().get(1);
                    }
                }
            }
            if (id != null && id.matches("[\\w-]{11}")) return base() + "?v=" + id;
        }
        return base();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        if (intent.getData() != null) web.loadUrl(urlFor(intent));
    }

    /** Web app ke Download dialog ke links (#ytdl=<naam>.<ext>) DownloadManager se save hote hain. */
    private void download(Uri u) {
        try {
            String name = u.getFragment().substring("ytdl=".length()).replaceAll("[\\\\/:*?\"<>|]", "_");
            if (name.isEmpty()) name = "video_" + System.currentTimeMillis() + ".mp4";
            String url = u.buildUpon().fragment(null).build().toString();
            DownloadManager.Request req = new DownloadManager.Request(Uri.parse(url));
            req.setTitle(name);
            req.addRequestHeader("User-Agent", web.getSettings().getUserAgentString());
            req.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            if (Build.VERSION.SDK_INT >= 29) {
                req.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, "YouTube Clone/" + name);
            } else {
                req.setDestinationInExternalFilesDir(this, Environment.DIRECTORY_DOWNLOADS, name);
            }
            ((DownloadManager) getSystemService(DOWNLOAD_SERVICE)).enqueue(req);
            Toast.makeText(this, "Download shuru: " + name, Toast.LENGTH_SHORT).show();
        } catch (Exception e) {
            Toast.makeText(this, "Download nahi ho paya", Toast.LENGTH_SHORT).show();
            openExternal(u.buildUpon().fragment(null).build());
        }
    }

    private void openExternal(Uri u) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE));
        } catch (Exception ignored) {
            // koi app nahi mila
        }
    }

    private void immersive(boolean on) {
        View d = getWindow().getDecorView();
        d.setSystemUiVisibility(on
                ? View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                  | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                : View.SYSTEM_UI_FLAG_VISIBLE);
    }

    @Override
    public void onBackPressed() {
        if (customView != null) {
            web.getWebChromeClient().onHideCustomView();
        } else if (web.canGoBack()) {
            web.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    protected void onDestroy() {
        root.removeAllViews();
        web.destroy();
        super.onDestroy();
    }
}
