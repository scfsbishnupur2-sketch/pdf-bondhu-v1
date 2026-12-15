package com.nayak.pdfbondhu

import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import androidx.core.app.NotificationCompat
import org.json.JSONObject
import java.util.Calendar

class ReminderReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        val id = intent.getStringExtra(EXTRA_ID) ?: return
        val title = intent.getStringExtra(EXTRA_TITLE) ?: "ONEORA Reminder"
        val body = intent.getStringExtra(EXTRA_BODY) ?: "Scheduled reminder from ONEORA"
        val repeat = intent.getStringExtra(EXTRA_REPEAT) ?: "none"

        val wakeLock = runCatching {
            val pm = context.getSystemService(Context.POWER_SERVICE) as PowerManager
            pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "oneora:reminder_alert").apply {
                setReferenceCounted(false)
                acquire(5_000L)
            }
        }.getOrNull()

        try {
            showNotification(context, id, title, body)

            val nextTrigger = computeNextRepeatTrigger(repeat)
            if (nextTrigger != null) {
                scheduleReminder(context, id, title, body, nextTrigger, repeat)
            } else {
                removeStoredReminder(context, id)
            }
        } finally {
            runCatching {
                if (wakeLock?.isHeld == true) wakeLock.release()
            }
        }
    }

    companion object {
        const val PREFS_NAME = "oneora_reminders_store"
        const val CHANNEL_ID = "oneora_reminders_v3"
        const val EXTRA_ID = "reminder_id"
        const val EXTRA_TITLE = "reminder_title"
        const val EXTRA_BODY = "reminder_body"
        const val EXTRA_REPEAT = "reminder_repeat"

        private fun reminderAction(context: Context): String = "${context.packageName}.ACTION_REMINDER"
        private fun shortcutAction(context: Context): String = "${context.packageName}.ACTION_SHORTCUT"

        fun ensureNotificationChannel(context: Context) {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
            val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            val soundUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
            val audioAttrs = AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build()
            val channel = NotificationChannel(
                CHANNEL_ID,
                "ONEORA Reminders & Alarms",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Daily planner, medicine, bill, and document expiry reminders"
                enableLights(true)
                enableVibration(true)
                vibrationPattern = longArrayOf(0L, 350L, 180L, 350L)
                setSound(soundUri, audioAttrs)
                setShowBadge(true)
                lockscreenVisibility = NotificationCompat.VISIBILITY_PUBLIC
            }
            manager.createNotificationChannel(channel)
        }

        fun canScheduleExactAlarms(context: Context): Boolean {
            val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
            return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                runCatching { alarmManager.canScheduleExactAlarms() }.getOrDefault(false)
            } else {
                true
            }
        }

        fun showNotification(context: Context, id: String, title: String, body: String) {
            ensureNotificationChannel(context)
            val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            val soundUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)

            val openIntent = Intent(context, MainActivity::class.java).apply {
                action = shortcutAction(context)
                putExtra("shortcut_tool", "oneoraPlannerTab")
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val contentPending = PendingIntent.getActivity(
                context,
                id.hashCode(),
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )

            val notification = NotificationCompat.Builder(context, CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_notification_bell)
                .setColor(0xFF5B3FD0.toInt())
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(NotificationCompat.BigTextStyle().bigText(body))
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setDefaults(NotificationCompat.DEFAULT_ALL)
                .setSound(soundUri)
                .setVibrate(longArrayOf(0L, 350L, 180L, 350L))
                .setAutoCancel(true)
                .setContentIntent(contentPending)
                .build()

            runCatching {
                manager.notify(id.hashCode(), notification)
            }
        }

        fun showTestNotification(context: Context) {
            showNotification(
                context,
                "oneora_test_alert_${System.currentTimeMillis()}",
                "ONEORA Reminder Working!",
                "Notifications are active on this phone. Your scheduled reminders will ring on time."
            )
        }

        fun scheduleTestIn10Seconds(context: Context) {
            val triggerAt = System.currentTimeMillis() + 10_000L
            scheduleReminder(
                context,
                "oneora_test_10s",
                "ONEORA 10s Alarm Working!",
                "Your background reminder alarm works reliably on this phone even when closed.",
                triggerAt,
                "none"
            )
        }

        private fun buildAlarmIntent(
            context: Context,
            id: String,
            title: String = "",
            body: String = "",
            repeat: String = "none"
        ): Intent {
            return Intent(context, ReminderReceiver::class.java).apply {
                action = reminderAction(context)
                data = Uri.parse("oneora://reminder/${Uri.encode(id)}")
                putExtra(EXTRA_ID, id)
                if (title.isNotEmpty()) putExtra(EXTRA_TITLE, title)
                if (body.isNotEmpty()) putExtra(EXTRA_BODY, body)
                putExtra(EXTRA_REPEAT, repeat)
            }
        }

        fun scheduleReminder(
            context: Context,
            id: String,
            title: String,
            body: String,
            triggerAtMillis: Long,
            repeat: String
        ) {
            ensureNotificationChannel(context)
            val now = System.currentTimeMillis()
            val safeTrigger = if (triggerAtMillis <= now) now + 5_000L else triggerAtMillis
            val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager

            val alarmIntent = buildAlarmIntent(context, id, title, body, repeat)
            val pending = PendingIntent.getBroadcast(
                context,
                id.hashCode(),
                alarmIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )

            val showIntent = Intent(context, MainActivity::class.java).apply {
                action = shortcutAction(context)
                putExtra("shortcut_tool", "oneoraPlannerTab")
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val showPending = PendingIntent.getActivity(
                context,
                (id.hashCode() xor 0x5A5A),
                showIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )

            val exactAllowed = canScheduleExactAlarms(context)
            var scheduled = false

            if (exactAllowed) {
                // 1. Primary (when user granted exact alarms): setAlarmClock for timely user reminders
                scheduled = runCatching {
                    val info = AlarmManager.AlarmClockInfo(safeTrigger, showPending)
                    alarmManager.setAlarmClock(info, pending)
                    true
                }.getOrDefault(false)

                // 2. Fallback exact alarm
                if (!scheduled) {
                    scheduled = runCatching {
                        alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, safeTrigger, pending)
                        true
                    }.getOrDefault(false)
                }
            }

            // 3. Policy-compliant inexact fallback when exact alarm permission is not granted
            if (!scheduled) {
                runCatching {
                    alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, safeTrigger, pending)
                }
            }

            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            val record = JSONObject()
                .put("id", id)
                .put("title", title)
                .put("body", body)
                .put("triggerAtMillis", safeTrigger)
                .put("repeat", repeat)
                .toString()
            prefs.edit().putString(id, record).apply()
        }

        fun cancelReminder(context: Context, id: String) {
            val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
            val alarmIntent = buildAlarmIntent(context, id)
            val pending = PendingIntent.getBroadcast(
                context,
                id.hashCode(),
                alarmIntent,
                PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
            )
            if (pending != null) {
                alarmManager.cancel(pending)
                pending.cancel()
            }
            removeStoredReminder(context, id)
        }

        fun rescheduleAllStored(context: Context) {
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            val now = System.currentTimeMillis()
            for ((key, raw) in prefs.all) {
                val jsonStr = raw as? String ?: continue
                runCatching {
                    val obj = JSONObject(jsonStr)
                    val id = obj.optString("id", key)
                    val title = obj.optString("title", "ONEORA Reminder")
                    val body = obj.optString("body", "Scheduled reminder from ONEORA")
                    val trigger = obj.optLong("triggerAtMillis", 0L)
                    val repeat = obj.optString("repeat", "none")
                    if (trigger > now) {
                        scheduleReminder(context, id, title, body, trigger, repeat)
                    } else {
                        val next = computeNextRepeatTrigger(repeat)
                        if (next != null) {
                            scheduleReminder(context, id, title, body, next, repeat)
                        } else {
                            prefs.edit().remove(key).apply()
                        }
                    }
                }
            }
        }

        private fun removeStoredReminder(context: Context, id: String) {
            context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .edit()
                .remove(id)
                .apply()
        }

        private fun computeNextRepeatTrigger(repeat: String): Long? {
            val cal = Calendar.getInstance()
            return when (repeat.lowercase()) {
                "daily" -> {
                    cal.add(Calendar.DAY_OF_YEAR, 1)
                    cal.timeInMillis
                }
                "weekly" -> {
                    cal.add(Calendar.WEEK_OF_YEAR, 1)
                    cal.timeInMillis
                }
                "monthly" -> {
                    cal.add(Calendar.MONTH, 1)
                    cal.timeInMillis
                }
                "yearly" -> {
                    cal.add(Calendar.YEAR, 1)
                    cal.timeInMillis
                }
                else -> null
            }
        }
    }
}
