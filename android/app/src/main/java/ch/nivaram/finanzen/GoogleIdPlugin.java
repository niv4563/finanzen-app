package ch.nivaram.finanzen;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.os.Build;
import android.os.CancellationSignal;
import android.os.Handler;
import android.os.Looper;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.auth.api.identity.GetSignInIntentRequest;
import com.google.android.gms.auth.api.identity.Identity;
import com.google.android.gms.auth.api.identity.SignInCredential;
import com.google.android.gms.common.ConnectionResult;
import com.google.android.gms.common.GoogleApiAvailability;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.common.api.CommonStatusCodes;
import java.security.MessageDigest;
import java.util.concurrent.Executor;
import java.util.concurrent.Executors;

/**
 * «Mit Google anmelden» direkt in der App – ohne Browser und ohne Umweg über eine Webseite.
 *
 * Weg 1: Android Credential Manager (Kontoauswahl von Android).
 * Weg 2 (1.78): Google-Play-Dienste direkt («Mit Google anmelden»-Fenster von Google). Springt
 * automatisch ein, wenn Weg 1 einen Fehler meldet oder nach einigen Sekunden nichts anzeigt –
 * z. B. wenn auf Samsung-Handys ein anderer Passwortdienst die Anfrage annimmt, aber kein Fenster zeigt.
 *
 * Beide Wege geben den Anmeldenachweis nur an diese App (Paketname + Signatur-Zertifikat sind bei
 * Google hinterlegt). Es wird nichts gespeichert.
 */
@CapacitorPlugin(name = "GoogleId")
public class GoogleIdPlugin extends Plugin {

    static final int REQ_GIS = 47021;
    private static GoogleIdPlugin instance;

    private final Executor executor = Executors.newSingleThreadExecutor();
    private final Handler main = new Handler(Looper.getMainLooper());

    // laufender Versuch (nur einer gleichzeitig)
    private PluginCall pending;
    private JSArray steps;
    private String clientId, nonce;
    private CancellationSignal cmCancel;
    private boolean cmDone, gisStarted;
    private long cmStart;

    @Override
    public void load() { instance = this; }

    private void step(String s) {
        if (steps != null) steps.put(String.format(java.util.Locale.ROOT, "%.1fs %s", (System.currentTimeMillis() - cmStart) / 1000.0, s));
    }

    private synchronized void finishOk(String idToken, String via) {
        if (pending == null) return;
        step("Anmeldenachweis erhalten (" + via + ")");
        JSObject o = new JSObject();
        o.put("idToken", idToken);
        o.put("via", via);
        o.put("steps", steps);
        PluginCall c = pending; pending = null;
        c.resolve(o);
    }

    private synchronized void finishErr(String msg, String code) {
        if (pending == null) return;
        step("Abbruch: " + msg);
        JSObject d = new JSObject();
        d.put("steps", steps);
        PluginCall c = pending; pending = null;
        c.reject(msg, code, d);
    }

    @PluginMethod
    public void signIn(final PluginCall call) {
        final String cid = call.getString("clientId");
        final String n = call.getString("nonce");
        final String mode = call.getString("mode", "auto");   // auto | gis
        if (cid == null || !cid.matches("[A-Za-z0-9_-]+\\.apps\\.googleusercontent\\.com")
                || n == null || n.length() < 16 || n.length() > 128) {
            call.reject("Ungültige Angaben für die Google-Anmeldung.");
            return;
        }
        final Activity act = getActivity();
        if (act == null) { call.reject("App ist nicht bereit."); return; }
        synchronized (this) {
            if (pending != null) { PluginCall old = pending; pending = null; old.reject("Durch neuen Versuch ersetzt.", "CANCELED"); }
            pending = call; steps = new JSArray(); clientId = cid; nonce = n;
            cmDone = false; gisStarted = false; cmStart = System.currentTimeMillis();
        }
        int gms = GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(getContext());
        step("Google-Play-Dienste: " + (gms == ConnectionResult.SUCCESS ? "ok" : "Code " + gms));
        if ("gis".equals(mode)) { main.post(this::startGis); return; }
        main.post(this::startCredentialManager);
    }

    // ---------- Weg 1: Credential Manager ----------
    private void startCredentialManager() {
        final Activity act = getActivity();
        if (act == null) { finishErr("App ist nicht bereit.", null); return; }
        step("Weg 1: Android-Kontoauswahl angefordert");
        try {
            com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption option =
                    new com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption.Builder(clientId)
                            .setNonce(nonce).build();
            GetCredentialRequest request = new GetCredentialRequest.Builder().addCredentialOption(option).build();
            CredentialManager manager = CredentialManager.create(act);
            cmCancel = new CancellationSignal();
            manager.getCredentialAsync(act, request, cmCancel, executor,
                    new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                        @Override
                        public void onResult(GetCredentialResponse response) {
                            main.post(() -> {
                                if (gisStarted) return;
                                cmDone = true;
                                Credential c = response.getCredential();
                                if (c instanceof CustomCredential && com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
                                        .TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(c.getType())) {
                                    try {
                                        String t = com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
                                                .createFrom(((CustomCredential) c).getData()).getIdToken();
                                        finishOk(t, "Android-Kontoauswahl");
                                    } catch (Exception e) {
                                        step("Weg 1: Antwort unlesbar (" + e.getClass().getSimpleName() + ")");
                                        startGis();
                                    }
                                } else {
                                    step("Weg 1: unerwartete Antwort " + c.getType());
                                    startGis();
                                }
                            });
                        }

                        @Override
                        public void onError(GetCredentialException e) {
                            main.post(() -> {
                                if (gisStarted) return;
                                cmDone = true;
                                String m = e.getMessage();
                                step("Weg 1: " + e.getClass().getSimpleName() + " · " + e.getType() + (m != null ? ": " + m : ""));
                                // Nur ein echter Abbruch durch dich beendet; sonst sofort Weg 2
                                if (e instanceof GetCredentialCancellationException && userLeftWindow) {
                                    finishErr("Google-Anmeldung abgebrochen.", "CANCELED");
                                } else {
                                    startGis();
                                }
                            });
                        }
                    });
        } catch (Throwable t) {
            step("Weg 1 nicht verfügbar: " + t.getClass().getSimpleName() + (t.getMessage() != null ? ": " + t.getMessage() : ""));
            startGis();
            return;
        }
        userLeftWindow = false;
        watch(0);
    }

    // Erscheint wirklich ein Fenster? Dann verliert die App den Fokus. Behält sie ihn nach einigen
    // Sekunden immer noch, zeigt Weg 1 nichts an -> Weg 2.
    private boolean userLeftWindow;
    private void watch(final int n) {
        main.postDelayed(() -> {
            if (cmDone || gisStarted || pending == null) return;
            Activity a = getActivity();
            boolean focus = a != null && a.hasWindowFocus();
            if (!focus) userLeftWindow = true;
            if (focus && !userLeftWindow && n >= 1) {          // nach ~6 s noch kein Fenster
                step("Weg 1: nach " + (2 + n * 4) + " s kein Fenster sichtbar");
                cmDone = true;
                try { if (cmCancel != null) cmCancel.cancel(); } catch (Throwable ignored) {}
                startGis();
                return;
            }
            if (n < 40) watch(n + 1);                          // bis ~160 s warten, solange das Fenster offen ist
            else { cmDone = true; try { cmCancel.cancel(); } catch (Throwable ignored) {} startGis(); }
        }, n == 0 ? 2000 : 4000);
    }

    // ---------- Weg 2: Google-Play-Dienste direkt ----------
    private void startGis() {
        if (gisStarted || pending == null) return;
        gisStarted = true;
        final Activity act = getActivity();
        if (act == null) { finishErr("App ist nicht bereit.", null); return; }
        step("Weg 2: Google-Anmeldefenster angefordert");
        try {
            GetSignInIntentRequest req = GetSignInIntentRequest.builder()
                    .setServerClientId(clientId).setNonce(nonce).build();
            Identity.getSignInClient(act).getSignInIntent(req)
                    .addOnSuccessListener(act, (PendingIntent pi) -> {
                        try {
                            step("Weg 2: Fenster wird geöffnet");
                            act.startIntentSenderForResult(pi.getIntentSender(), REQ_GIS, null, 0, 0, 0);
                        } catch (Throwable t) {
                            finishErr("Google-Fenster liess sich nicht öffnen (" + t.getClass().getSimpleName() + ").", null);
                        }
                    })
                    .addOnFailureListener(act, e -> finishErr("Google lehnt die Anmeldung ab (" + describe(e) + ").", codeOf(e)));
        } catch (Throwable t) {
            finishErr("Google-Play-Dienste nicht verfügbar (" + t.getClass().getSimpleName() + ").", null);
        }
    }

    /** Aus MainActivity.onActivityResult */
    static void onGisResult(Activity act, int resultCode, Intent data) {
        GoogleIdPlugin p = instance;
        if (p == null) return;
        try {
            SignInCredential cred = Identity.getSignInClient(act).getSignInCredentialFromIntent(data);
            String t = cred.getGoogleIdToken();
            if (t == null) p.finishErr("Google hat keinen Anmeldenachweis geliefert.", null);
            else p.finishOk(t, "Google-Play-Dienste");
        } catch (ApiException e) {
            if (e.getStatusCode() == CommonStatusCodes.CANCELED) p.finishErr("Google-Anmeldung abgebrochen.", "CANCELED");
            else p.finishErr("Google-Anmeldung fehlgeschlagen (" + describe(e) + ").", codeOf(e));
        } catch (Throwable t) {
            p.finishErr("Google-Anmeldung fehlgeschlagen (" + t.getClass().getSimpleName() + ", Ergebnis " + resultCode + ").", null);
        }
    }

    private static String describe(Exception e) {
        if (e instanceof ApiException) {
            int c = ((ApiException) e).getStatusCode();
            String name = CommonStatusCodes.getStatusCodeString(c);
            String hint = c == CommonStatusCodes.DEVELOPER_ERROR ? " – App ist bei Google nicht passend eingetragen (Paketname/Fingerabdruck/Client-ID)"
                    : c == 16 ? " – Google hat die Anmeldung für diese App gesperrt oder abgebrochen"
                    : c == CommonStatusCodes.NETWORK_ERROR ? " – keine Verbindung zu Google" : "";
            return "Code " + c + " " + name + hint;
        }
        return e.getClass().getSimpleName() + (e.getMessage() != null ? ": " + e.getMessage() : "");
    }

    private static String codeOf(Exception e) {
        return e instanceof ApiException ? "GMS_" + ((ApiException) e).getStatusCode() : null;
    }

    // ---------- Selbsttest (ohne Anmeldung, ohne persönliche Daten) ----------
    @PluginMethod
    public void diag(PluginCall call) {
        JSObject o = new JSObject();
        o.put("android", Build.VERSION.RELEASE + " (SDK " + Build.VERSION.SDK_INT + ")");
        o.put("geraet", Build.MANUFACTURER + " " + Build.MODEL);
        o.put("paket", getContext().getPackageName());
        int gms = GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(getContext());
        o.put("gms", gms == ConnectionResult.SUCCESS ? "ok" : "Code " + gms);
        try {
            PackageInfo gi = getContext().getPackageManager().getPackageInfo("com.google.android.gms", 0);
            o.put("gmsVersion", gi.versionName);
        } catch (Throwable ignored) {}
        o.put("sha1", signingSha1());
        call.resolve(o);
    }

    private String signingSha1() {
        try {
            PackageManager pm = getContext().getPackageManager();
            Signature[] sigs;
            if (Build.VERSION.SDK_INT >= 28) {
                PackageInfo pi = pm.getPackageInfo(getContext().getPackageName(), PackageManager.GET_SIGNING_CERTIFICATES);
                sigs = pi.signingInfo.getApkContentsSigners();
            } else {
                sigs = pm.getPackageInfo(getContext().getPackageName(), PackageManager.GET_SIGNATURES).signatures;
            }
            byte[] d = MessageDigest.getInstance("SHA-1").digest(sigs[0].toByteArray());
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < d.length; i++) { if (i > 0) sb.append(':'); sb.append(String.format("%02X", d[i])); }
            return sb.toString();
        } catch (Throwable t) {
            return "?";
        }
    }
}
