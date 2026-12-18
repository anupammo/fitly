package app.fitly.android

import android.content.Intent
import androidx.core.net.toUri
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.core.content.edit
import androidx.activity.result.ActivityResultLauncher
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.lifecycle.lifecycleScope
import kotlinx.coroutines.launch

/**
 * The app's front door. It never shows a screen of its own: it reads today's steps from
 * Health Connect (asking for permission the first time), then opens Fitly's web app full
 * screen with the totals in the URL fragment, which stays on the phone.
 *
 * The web app links back here with fitly-health://sync ("Sync now") and
 * fitly-health://connect ("Allow steps").
 */
class MainActivity : ComponentActivity() {
    private lateinit var ask: ActivityResultLauncher<Set<String>>

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        ask = registerForActivityResult(PermissionController.createRequestPermissionResultContract()) { granted ->
            prefs().edit { putBoolean(ASKED, true) }
            lifecycleScope.launch {
                if (granted.containsAll(HealthSteps.PERMISSIONS)) openWeb(readOrError()) else openWeb("hc=denied")
            }
        }
        if (savedInstanceState == null) lifecycleScope.launch { start() }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        lifecycleScope.launch { start() }
    }

    private suspend fun start() {
        val connect = intent?.data?.host == "connect"
        when (HealthSteps.availability(this)) {
            HealthSteps.Availability.UNAVAILABLE -> return openWeb("hc=unavailable")
            HealthSteps.Availability.UPDATE -> return openWeb("hc=update")
            HealthSteps.Availability.READY -> Unit
        }
        val client = HealthConnectClient.getOrCreate(this)
        when {
            HealthSteps.granted(client) -> openWeb(readOrError())
            // Ask once on first open, and again when the person taps "Allow steps".
            !prefs().getBoolean(ASKED, false) -> ask.launch(HealthSteps.PERMISSIONS)
            connect && !prefs().getBoolean(ASKED_TWICE, false) -> {
                prefs().edit { putBoolean(ASKED_TWICE, true) }
                ask.launch(HealthSteps.PERMISSIONS)
            }
            // After two refusals Android stops showing the dialog; Health Connect's own screen still works.
            connect -> openHealthConnectSettings()
            else -> openWeb("hc=denied")
        }
    }

    private suspend fun readOrError(): String =
        try {
            HealthSteps.read(HealthConnectClient.getOrCreate(this))
        } catch (e: Exception) {
            // A read can fail if permission was withdrawn in between, or Health Connect is busy.
            "hc=denied"
        }

    private fun openHealthConnectSettings() {
        try {
            startActivity(Intent(HealthConnectClient.ACTION_HEALTH_CONNECT_SETTINGS))
        } catch (e: Exception) {
            openWeb("hc=denied")
            return
        }
        finish()
    }

    private fun openWeb(handoff: String) {
        val page = intent?.data?.takeIf { it.scheme == "https" && it.host == BuildConfig.FITLY_HOST }
        val base = page?.buildUpon()?.fragment(null)?.build()
            ?: ("https://${BuildConfig.FITLY_HOST}/today?source=android").toUri()
        val url = base.buildUpon().encodedFragment(handoff).build()
        startActivity(
            Intent(this, WebLauncherActivity::class.java)
                .setData(url)
                .addFlags(Intent.FLAG_ACTIVITY_NO_ANIMATION),
        )
        finish()
        overridePendingTransition(0, 0)
    }

    private fun prefs() = getSharedPreferences("fitly", MODE_PRIVATE)

    private companion object {
        const val ASKED = "hc_asked"
        const val ASKED_TWICE = "hc_asked_twice"
    }
}
