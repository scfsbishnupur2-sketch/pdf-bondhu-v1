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
        val noteId = intent.getStringExtra(EXTRA_NOTE_ID) ?: ""
        val scheduledMs = intent.getLongExtra(EXTRA_TRIGGER_MS, System.currentTimeMillis())

        val wakeLock = runCatching {
            val pm = context.getSystemService(Context.POWER_SERVICE) as PowerManager
            pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "oneora:reminder_alert").apply {
                setReferenceCounted(false)
                acquire(5_000L)
            }
        }.getOrNull()

        try {
            if (intent.action == snoozeAction(context)) {
                val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
                runCatching { manager.cancel(id.hashCode()) }
                val snoozeAt = System.currentTimeMillis() + 15 * 60_000L
                val isBaseRepeating = repeat.lowercase() != "none"
                val snoozeId = if (isBaseRepeating) "${id}__snooze" else id
                scheduleReminder(context, snoozeId, title, body, snoozeAt, "none", noteId)
                return
            }

            showNotification(context, id, title, body, noteId, repeat)

            val nextTrigger = computeNextRepeatTrigger(repeat, scheduledMs)
            if (nextTrigger != null) {
                scheduleReminder(context, id, title, body, nextTrigger, repeat, noteId)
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
        const val EXTRA_NOTE_ID = "reminder_note_id"
        const val EXTRA_TRIGGER_MS = "reminder_trigger_ms"

        private fun reminderAction(context: Context): String = "${context.packageName}.ACTION_REMINDER"
        private fun snoozeAction(context: Context): String = "${context.packageName}.ACTION_SNOOZE_REMINDER"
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
                description = "Notes, daily digest, medicine, bill, and document expiry reminders"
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

        fun showNotification(
            context: Context,
            id: String,
            title: String,
            body: String,
            noteId: String = "",
            repeat: String = "none"
        ) {
            ensureNotificationChannel(context)
            val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            val soundUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)

            val targetTool = when {
                noteId == "__digest__" -> "oneoraDigest"
                noteId.isNotBlank() -> "oneoraNote"
                else -> "oneoraPlannerTab"
            }
            val openIntent = Intent(context, MainActivity::class.java).apply {
                action = shortcutAction(context)
                putExtra("shortcut_tool", targetTool)
                if (noteId.isNotBlank()) {
                    putExtra("shortcut_note_id", noteId)
                }
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
            }
            val contentPending = PendingIntent.getActivity(
                context,
                id.hashCode(),
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )

            val snoozeIntent = Intent(context, ReminderReceiver::class.java).apply {
                action = snoozeAction(context)
                data = Uri.parse("oneora://snooze/${Uri.encode(id)}")
                putExtra(EXTRA_ID, id)
                putExtra(EXTRA_TITLE, title)
                putExtra(EXTRA_BODY, body)
                putExtra(EXTRA_REPEAT, repeat)
                if (noteId.isNotBlank()) putExtra(EXTRA_NOTE_ID, noteId)
            }
            val snoozePending = PendingIntent.getBroadcast(
                context,
                (id.hashCode() xor 0x3C3C),
                snoozeIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )

            val builder = NotificationCompat.Builder(context, CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_notification_bell)
                .setColor(0xFF5B3FD0.toInt())
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(NotificationCompat.BigTextStyle().bigText(body))
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setCategory(NotificationCompat.CATEGORY_REMINDER)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setDefaults(NotificationCompat.DEFAULT_ALL)
                .setSound(soundUri)
                .setVibrate(longArrayOf(0L, 350L, 180L, 350L))
                .setAutoCancel(true)
                .setContentIntent(contentPending)
                .addAction(R.drawable.ic_notification_bell, "Snooze 15m", snoozePending)

            runCatching {
                manager.notify(id.hashCode(), builder.build())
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
            repeat: String = "none",
            noteId: String = "",
            triggerAtMillis: Long = 0L
        ): Intent {
            return Intent(context, ReminderReceiver::class.java).apply {
                action = reminderAction(context)
                data = Uri.parse("oneora://reminder/${Uri.encode(id)}")
                putExtra(EXTRA_ID, id)
                if (title.isNotEmpty()) putExtra(EXTRA_TITLE, title)
                if (body.isNotEmpty()) putExtra(EXTRA_BODY, body)
                putExtra(EXTRA_REPEAT, repeat)
                if (noteId.isNotEmpty()) putExtra(EXTRA_NOTE_ID, noteId)
                if (triggerAtMillis > 0L) putExtra(EXTRA_TRIGGER_MS, triggerAtMillis)
            }
        }

        fun scheduleReminder(
            context: Context,
            id: String,
            title: String,
            body: String,
            triggerAtMillis: Long,
            repeat: String,
            noteId: String = ""
        ) {
            ensureNotificationChannel(context)
            val now = System.currentTimeMillis()
            val safeTrigger = if (triggerAtMillis <= now) now + 5_000L else triggerAtMillis
            val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager

            val alarmIntent = buildAlarmIntent(context, id, title, body, repeat, noteId, safeTrigger)
            val pending = PendingIntent.getBroadcast(
                context,
                id.hashCode(),
                alarmIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )

            val targetTool = when {
                noteId == "__digest__" -> "oneoraDigest"
                noteId.isNotBlank() -> "oneoraNote"
                else -> "oneoraPlannerTab"
            }
            val showIntent = Intent(context, MainActivity::class.java).apply {
                action = shortcutAction(context)
                putExtra("shortcut_tool", targetTool)
                if (noteId.isNotBlank()) putExtra("shortcut_note_id", noteId)
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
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
                .put("noteId", noteId)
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
                    val noteId = obj.optString("noteId", "")
                    if (trigger > now) {
                        scheduleReminder(context, id, title, body, trigger, repeat, noteId)
                    } else {
                        val next = computeNextRepeatTrigger(repeat, trigger)
                        if (next != null) {
                            scheduleReminder(context, id, title, body, next, repeat, noteId)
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

        private fun computeNextRepeatTrigger(repeat: String, baseTriggerMillis: Long = System.currentTimeMillis()): Long? {
            val field = when (repeat.lowercase()) {
                "daily" -> Calendar.DAY_OF_YEAR
                "weekly" -> Calendar.WEEK_OF_YEAR
                "monthly" -> Calendar.MONTH
                "yearly" -> Calendar.YEAR
                else -> return null
            }
            val now = System.currentTimeMillis()
            val cal = Calendar.getInstance().apply {
                timeInMillis = if (baseTriggerMillis > 0L) baseTriggerMillis else now
            }
            var guard = 0
            while (cal.timeInMillis <= now + 10_000L && guard < 1000) {
                cal.add(field, 1)
                guard++
            }
            return cal.timeInMillis
        }
    }
}
