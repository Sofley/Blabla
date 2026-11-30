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

/** Shared code for the three home-screen widgets (4×1, 4×2, 2×3). Data comes from the app as JSON. */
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
            if (ids.length == 0) continue;
            for (int id : ids) m.updateAppWidget(id, build(c, k));
        }
    }

    static RemoteViews build(Context c, Class<?> kind) {
        JSONObject d = data(c);
        boolean empty = d.length() == 0;
        String uzs = d.optString("uzs", "—"), usd = d.optString("usd", "—");
        String spent = d.optString("spent", "0"), got = d.optString("got", "0");
        JSONArray tasks = d.optJSONArray("tasks");
        RemoteViews v;
        if (kind == Widget41.class) {
            v = new RemoteViews(c.getPackageName(), R.layout.widget_41);
            v.setTextViewText(R.id.w_cash, empty ? "Откройте приложение" : d.optString("uzsShort", uzs) + " · " + d.optString("usdShort", usd) + " $");
            v.setTextViewText(R.id.w_spent, spent);
        } else if (kind == Widget42.class) {
            v = new RemoteViews(c.getPackageName(), R.layout.widget_42);
            v.setTextViewText(R.id.w_uzs, uzs);
            v.setTextViewText(R.id.w_usd, usd);
            v.setTextViewText(R.id.w_spent, spent);
            v.setTextViewText(R.id.w_got, got);
            setTasks(v, tasks, new int[]{R.id.w_t1, R.id.w_t2}, "Задач нет");
        } else {
            v = new RemoteViews(c.getPackageName(), R.layout.widget_23);
            v.setTextViewText(R.id.w_uzs, d.optString("uzsShort", uzs) + " сум");
            v.setTextViewText(R.id.w_usd, usd + " $");
            v.setTextViewText(R.id.w_spent, spent);
            v.setTextViewText(R.id.w_tasks_title, "Задачи · " + d.optInt("pending", 0));
            setTasks(v, tasks, new int[]{R.id.w_t1, R.id.w_t2, R.id.w_t3}, "Задач нет");
        }
        v.setOnClickPendingIntent(R.id.w_root, open(c, "life", 1));
        v.setOnClickPendingIntent(R.id.w_plus, open(c, "add", 2));
        return v;
    }

    private static void setTasks(RemoteViews v, JSONArray tasks, int[] ids, String none) {
        for (int i = 0; i < ids.length; i++) {
            String t = tasks != null && i < tasks.length() ? tasks.optString(i) : null;
            if (t == null && i == 0) t = none;
            if (t == null) {
                v.setViewVisibility(ids[i], View.GONE);
            } else {
                v.setViewVisibility(ids[i], View.VISIBLE);
                v.setTextViewText(ids[i], (tasks != null && i < tasks.length() ? "☐ " : "") + t);
            }
        }
    }
}
