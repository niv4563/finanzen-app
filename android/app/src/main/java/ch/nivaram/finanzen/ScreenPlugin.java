package ch.nivaram.finanzen;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.os.Build;
import android.view.WindowManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Screenshot-Schutz ein- und ausschalten.
 * Standard ist «geschützt» (FLAG_SECURE). Die App erlaubt Screenshots nur auf Wunsch für kurze Zeit
 * und schaltet den Schutz danach und beim Sperren selbst wieder ein.
 *
 * Ausserdem: meldet, wenn das Handy gesperrt wird (Bildschirm aus). Die App verdeckt dann das
 * Gesamtvermögen (Stufe 3) wieder. Es wird nur der Zeitpunkt gemerkt, nichts gespeichert oder gesendet.
 */
@CapacitorPlugin(name = "Screen")
public class ScreenPlugin extends Plugin {

    private volatile long screenOffAt = 0L;
    private BroadcastReceiver screenReceiver;

    @Override
    public void load() {
        super.load();
        screenReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                if (intent != null && Intent.ACTION_SCREEN_OFF.equals(intent.getAction())) {
                    screenOffAt = System.currentTimeMillis();
                    JSObject data = new JSObject();
                    data.put("at", screenOffAt);
                    notifyListeners("screenOff", data, true);
                }
            }
        };
        IntentFilter filter = new IntentFilter(Intent.ACTION_SCREEN_OFF);
        try {
            if (Build.VERSION.SDK_INT >= 33) {
                // Nur die Systemmeldung «Bildschirm aus»; andere Apps können nichts an diesen Empfänger senden
                getContext().registerReceiver(screenReceiver, filter, Context.RECEIVER_NOT_EXPORTED);
            } else {
                getContext().registerReceiver(screenReceiver, filter);
            }
        } catch (Exception ignored) {
            screenReceiver = null;
        }
    }

    @Override
    protected void handleOnDestroy() {
        try {
            if (screenReceiver != null) getContext().unregisterReceiver(screenReceiver);
        } catch (Exception ignored) {
            // bereits abgemeldet
        }
        screenReceiver = null;
        super.handleOnDestroy();
    }

    /** Zeitpunkt (ms seit 1970), an dem das Handy zuletzt gesperrt wurde; 0 = seit dem Start der App nie. */
    @PluginMethod
    public void lastScreenOff(PluginCall call) {
        JSObject r = new JSObject();
        r.put("at", screenOffAt);
        call.resolve(r);
    }

    @PluginMethod
    public void setSecure(PluginCall call) {
        final boolean secure = call.getBoolean("secure", Boolean.TRUE);
        getActivity().runOnUiThread(() -> {
            if (secure) {
                getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
            } else {
                getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
            }
            call.resolve();
        });
    }
}
