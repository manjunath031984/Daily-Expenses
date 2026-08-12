package com.dailyexpenses.app.services

import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import android.util.Log
import com.dailyexpenses.app.network.ApiClient

/**
 * Android NotificationListenerService to detect UPI payment notifications
 * from supported bank and UPI apps (Google Pay, PhonePe, Paytm, CRED, HDFC, SBI, ICICI, Axis).
 */
class UpiNotificationListenerService : NotificationListenerService() {

    companion object {
        private const val TAG = "UpiNotifListener"
        private val SUPPORTED_PACKAGES = setOf(
            "com.google.android.apps.nbu.paisa.user", // Google Pay
            "com.phonepe.app",                       // PhonePe
            "net.one97.paytm",                        // Paytm
            "com.cred.club",                          // CRED
            "com.snapwork.hdfc",                      // HDFC Bank
            "com.sbi.lotusintouch",                   // SBI YONO
            "com.csam.icici.bank.imobile",            // ICICI iMobile
            "com.axis.mobile"                         // Axis Bank
        )
    }

    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        super.onNotificationPosted(sbn)
        if (sbn == null) return

        val packageName = sbn.packageName
        if (!SUPPORTED_PACKAGES.contains(packageName)) return

        val extras = sbn.notification.extras
        val title = extras.getCharSequence("android.title")?.toString() ?: ""
        val text = extras.getCharSequence("android.text")?.toString() ?: ""
        const fullText = "$title $text"

        Log.d(TAG, "Notification received from $packageName: $fullText")

        // Only parse debit/payment confirmation messages
        if (isDebitTransaction(fullText)) {
            ApiClient.sendParsedNotificationToBackend(fullText)
        }
    }

    private fun isDebitTransaction(text: String): Boolean {
        val lower = text.lowercase()
        return (lower.contains("debited") || lower.contains("paid") || lower.contains("sent") || lower.contains("spent")) &&
               (lower.contains("rs") || lower.contains("inr") || lower.contains("₹"))
    }
}
