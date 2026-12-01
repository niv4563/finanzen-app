package ch.nivaram.finanzen;

import android.os.CancellationSignal;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.credentials.exceptions.NoCredentialException;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;
import java.util.concurrent.Executor;
import java.util.concurrent.Executors;

/**
 * «Mit Google anmelden» direkt in der App (Android Credential Manager) – ohne Browser und ohne Umweg
 * über eine Webseite. Android zeigt die eigene Kontoauswahl; Google gibt den Anmeldenachweis nur an
 * diese App (Paketname + Signatur-Zertifikat sind bei Google hinterlegt).
 * Es wird nichts gespeichert: Der Nachweis geht einmal an die App, die damit den verschlüsselten
 * Geräte-Abgleich einrichtet.
 */
@CapacitorPlugin(name = "GoogleId")
public class GoogleIdPlugin extends Plugin {

    private final Executor executor = Executors.newSingleThreadExecutor();

    @PluginMethod
    public void signIn(final PluginCall call) {
        final String clientId = call.getString("clientId");
        final String nonce = call.getString("nonce");
        if (clientId == null || !clientId.matches("[A-Za-z0-9_-]+\\.apps\\.googleusercontent\\.com")
                || nonce == null || nonce.length() < 16 || nonce.length() > 128) {
            call.reject("Ungültige Angaben für die Google-Anmeldung.");
            return;
        }
        if (getActivity() == null) {
            call.reject("App ist nicht bereit.");
            return;
        }
        GetSignInWithGoogleOption option = new GetSignInWithGoogleOption.Builder(clientId)
                .setNonce(nonce)
                .build();
        final GetCredentialRequest request = new GetCredentialRequest.Builder()
                .addCredentialOption(option)
                .build();
        final CredentialManager manager = CredentialManager.create(getContext());
        // Kontoauswahl muss aus dem Haupt-Thread von Android gestartet werden
        getActivity().runOnUiThread(() -> manager.getCredentialAsync(getActivity(), request, new CancellationSignal(), executor,
                new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                    @Override
                    public void onResult(GetCredentialResponse response) {
                        Credential c = response.getCredential();
                        if (c instanceof CustomCredential
                                && GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(c.getType())) {
                            try {
                                GoogleIdTokenCredential g = GoogleIdTokenCredential.createFrom(((CustomCredential) c).getData());
                                JSObject o = new JSObject();
                                o.put("idToken", g.getIdToken());
                                call.resolve(o);
                            } catch (Exception e) {
                                call.reject("Antwort von Google konnte nicht gelesen werden.");
                            }
                        } else {
                            call.reject("Unerwartete Antwort von Google.");
                        }
                    }

                    @Override
                    public void onError(GetCredentialException e) {
                        if (e instanceof GetCredentialCancellationException) {
                            call.reject("Google-Anmeldung abgebrochen" + (e.getMessage() != null ? " (" + e.getMessage() + ")" : "") + ".", "CANCELED");
                        } else if (e instanceof NoCredentialException) {
                            call.reject("Kein Google-Konto verfügbar. Ist auf dem Handy ein Google-Konto eingerichtet?", "NO_ACCOUNT");
                        } else {
                            String m = e.getMessage();
                            call.reject("Google-Anmeldung fehlgeschlagen (" + e.getClass().getSimpleName()
                                    + " · " + e.getType() + (m != null ? ": " + m : "") + ").");
                        }
                    }
                }));
    }
}
