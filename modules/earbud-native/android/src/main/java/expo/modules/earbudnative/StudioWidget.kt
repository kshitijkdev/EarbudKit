package expo.modules.earbudnative

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.RemoteViews
import java.text.DateFormat
import java.util.Date

class StudioWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        val prefs = context.getSharedPreferences("studio_widget", Context.MODE_PRIVATE)
        val at = prefs.getLong("at", 0)
        val views = RemoteViews(context.packageName,R.layout.earbud_status)
        val title = if(at == 0L) "Open EarbudKit" else "Last update " + DateFormat.getDateTimeInstance(DateFormat.SHORT,DateFormat.SHORT).format(Date(at))
        views.setTextViewText(R.id.updated,title)
        views.setTextViewText(R.id.devices,prefs.getString("summary","Tap to start"))
        val intent = Intent(Intent.ACTION_VIEW,Uri.parse("earbudkit:///studio")).setPackage(context.packageName)
        views.setOnClickPendingIntent(R.id.panel,PendingIntent.getActivity(context,20,intent,PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
        manager.updateAppWidget(ids,views)
    }

    companion object {
        fun publish(context: Context, summary: String) {
            val manager = AppWidgetManager.getInstance(context)
            val ids = manager.getAppWidgetIds(ComponentName(context, StudioWidget::class.java))
            if (ids.isEmpty()) return
            context.getSharedPreferences("studio_widget",Context.MODE_PRIVATE).edit()
                .putLong("at",System.currentTimeMillis()).putString("summary",summary.take(300)).apply()
            StudioWidget().onUpdate(context,manager,ids)
        }
    }

    override fun onDisabled(context: Context) {
        context.getSharedPreferences("studio_widget",Context.MODE_PRIVATE).edit().clear().apply()
    }
}
