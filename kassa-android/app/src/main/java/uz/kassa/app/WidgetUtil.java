package uz.kassa.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Shared code for the three home-screen widgets (4×1, 4×2, 2×3).
 * The page sends JSON: {k1, k1uzs, k2, k3, active:[{t,d,delta}]}.
 */
final class WidgetUtil {
    static final String PREFS = "widget";
    static final String KEY = "data";

    private WidgetUtil() { }

    static JSONObject data(Context c) {
        try {
            return new JSONObject(c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, "{}"));
        } catch (Exception e) {
            return new JSONObject();
        }
    }

    static PendingIntent open(Context c, String action, int code) {
        Intent i = new Intent(c, MainActivity.class);
        i.putExtra("open", action);
        i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(c, code, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void updateAll(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        for (Class<?> k : new Class<?>[]{Widget41.class, Widget42.class, Widget23.class}) {
            int[] ids = m.getAppWidgetIds(new ComponentName(c, k));
            for (int id : ids) m.updateAppWidget(id, build(c, k));
        }
    }

    private static String activeLine(JSONObject a) {
        return "● " + a.optString("t", "Контракт") + " " + a.optString("d", "") + " · +" + a.optString("delta", "0") + " $";
    }

    static RemoteViews build(Context c, Class<?> kind) {
        JSONObject d = data(c);
        boolean empty = d.length() == 0;
        String k1 = d.optString("k1", "0,00 $"), k1uzs = d.optString("k1uzs", "0 сум");
        String k2 = d.optString("k2", "0,00 $"), k3 = d.optString("k3", "0,00 $");
        JSONArray act = d.optJSONArray("active");
        int n = act == null ? 0 : act.length();
        String waiting = n == 0 ? "Все контракты оплачены" : "Ждём оплату: " + n;
        RemoteViews v;
        if (kind == Widget41.class) {
            v = new RemoteViews(c.getPackageName(), R.layout.widget_41);
            v.setTextViewText(R.id.w_cash, empty ? "Откройте приложение" : k1);
            v.setTextViewText(R.id.w_spent, n == 0 ? "—" : String.valueOf(n));
        } else if (kind == Widget42.class) {
            v = new RemoteViews(c.getPackageName(), R.layout.widget_42);
            v.setTextViewText(R.id.w_uzs, k1);
            v.setTextViewText(R.id.w_usd, k1uzs);
            v.setTextViewText(R.id.w_spent, k2);
            v.setTextViewText(R.id.w_got, k3);
            setLines(v, act, new int[]{R.id.w_t1, R.id.w_t2}, waiting);
        } else {
            v = new RemoteViews(c.getPackageName(), R.layout.widget_23);
            v.setTextViewText(R.id.w_uzs, k1);
            v.setTextViewText(R.id.w_usd, k1uzs);
            v.setTextViewText(R.id.w_spent, "№2 " + k2 + " · №3 " + k3);
            v.setTextViewText(R.id.w_tasks_title, waiting.toUpperCase());
            setLines(v, act, new int[]{R.id.w_t1, R.id.w_t2, R.id.w_t3}, null);
        }
        v.setOnClickPendingIntent(R.id.w_root, open(c, "home", 1));
        v.setOnClickPendingIntent(R.id.w_plus, open(c, "add", 2));
        return v;
    }

    private static void setLines(RemoteViews v, JSONArray act, int[] ids, String whenEmpty) {
        for (int i = 0; i < ids.length; i++) {
            JSONObject a = act != null && i < act.length() ? act.optJSONObject(i) : null;
            String t = a != null ? activeLine(a) : (i == 0 ? whenEmpty : null);
            if (t == null) {
                v.setViewVisibility(ids[i], View.GONE);
            } else {
                v.setViewVisibility(ids[i], View.VISIBLE);
                v.setTextViewText(ids[i], t);
            }
        }
    }
}
