package app.fitly.android

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.edit
import androidx.core.net.toUri
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.lifecycle.lifecycleScope
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

/**
 * The app's front door. It never shows a screen of its own: it reads the last week's steps from
 * Health Connect (asking for permission the first time), then opens Fitly's web app full screen
 * with the totals in the URL fragment. The fragment never reaches a server in the URL; the page
 * writes the totals into the family diary, which is backed up and shared like the rest of the
 * diary when the person has signed in (see the privacy policy, #health-connect).
 *
 * The web app links back here with fitly-health://sync ("Sync now") and
 * fitly-health://connect ("Allow steps"), each with ?to=/the/current/page so the person lands
 * back where they were.
 */
class MainActivity : ComponentActivity() {
    private lateinit var ask: ActivityResultLauncher<Set<String>>
    private lateinit var settings: ActivityResultLauncher<Intent>

    /** True while the permission dialog or Health Connect's settings are open; survives a recreate. */
    private var waiting = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        ask = registerForActivityResult(PermissionController.createRequestPermissionResultContract()) { granted ->
            waiting = false
            prefs().edit { putBoolean(ASKED, true) }
            lifecycleScope.launch {
                if (granted.containsAll(HealthSteps.PERMISSIONS)) openWeb(readOrError()) else openWeb("hc=denied")
            }
        }
        settings = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) {
            waiting = false
            // Back from Health Connect's own screen: steps may have just been allowed.
            lifecycleScope.launch { afterSettings() }
        }
        waiting = savedInstanceState?.getBoolean(WAITING) ?: false
        // After a recreate (rotation, dark mode, process death) the pending result is delivered to
        // the callbacks above; otherwise this is a fresh open and the flow starts here.
        if (!waiting) lifecycleScope.launch { start() }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        outState.putBoolean(WAITING, waiting)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        if (!waiting) lifecycleScope.launch { start() }
    }

    private suspend fun start() {
        val link = intent?.data?.takeIf { it.scheme == SCHEME }
        // The icon tapped while Fitly is already open: show it as it was. Navigating would reload the
        // page and lose anything half typed; "Sync now" on the page reads the steps again.
        if (link == null && intent?.data == null && !isTaskRoot) return finishQuietly()
        val connect = link?.host == "connect"
        when (HealthSteps.availability(this)) {
            HealthSteps.Availability.UNAVAILABLE -> return openWeb("hc=unavailable")
            HealthSteps.Availability.UPDATE -> return openWeb("hc=update")
            HealthSteps.Availability.READY -> Unit
        }
        val client = HealthConnectClient.getOrCreate(this)
        val granted = try {
            HealthSteps.granted(client)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            return openWeb("hc=error")
        }
        when {
            granted -> openWeb(readOrError())
            // Ask once on first open, and again when the person taps "Allow steps".
            !prefs().getBoolean(ASKED, false) -> askForSteps()
            connect && !prefs().getBoolean(ASKED_TWICE, false) -> {
                prefs().edit { putBoolean(ASKED_TWICE, true) }
                askForSteps()
            }
            // After two refusals Android stops showing the dialog; Health Connect's own screen still works.
            connect -> openHealthConnectSettings()
            else -> openWeb("hc=denied")
        }
    }

    private fun askForSteps() {
        waiting = true
        ask.launch(HealthSteps.PERMISSIONS)
    }

    private suspend fun afterSettings() {
        val client = HealthConnectClient.getOrCreate(this)
        val granted = try {
            HealthSteps.granted(client)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            false
        }
        openWeb(if (granted) readOrError() else "hc=denied")
    }

    /** The steps, or "hc=error" (with "Try again" on the page) when Health Connect fails. */
    private suspend fun readOrError(): String =
        try {
            HealthSteps.read(HealthConnectClient.getOrCreate(this))
        } catch (e: CancellationException) {
            throw e
        } catch (e: SecurityException) {
            // Permission was withdrawn between the check and the read.
            "hc=denied"
        } catch (e: Exception) {
            // Health Connect busy, rate limited or updating.
            "hc=error"
        }

    private fun openHealthConnectSettings() {
        try {
            waiting = true
            settings.launch(Intent(HealthConnectClient.ACTION_HEALTH_CONNECT_SETTINGS))
        } catch (e: Exception) {
            waiting = false
            openWeb("hc=denied")
        }
    }

    /** The page to open: the one the web app asked to come back to, or Today. Same site only. */
    private fun page(): Uri {
        val data = intent?.data
        val fallback = "https://${BuildConfig.FITLY_HOST}/today?source=android".toUri()
        if (data == null) return fallback
        if (data.scheme == "https" && data.host == BuildConfig.FITLY_HOST) return data.buildUpon().fragment(null).build()
        if (data.scheme == SCHEME) {
            val to = data.getQueryParameter("to")
            if (to != null && to.startsWith("/") && !to.startsWith("//") && !to.contains('\\') && !to.contains('#')) {
                return "https://${BuildConfig.FITLY_HOST}$to".toUri()
            }
        }
        return fallback
    }

    private fun openWeb(handoff: String) {
        val url = page().buildUpon().encodedFragment(handoff).build()
        startActivity(
            Intent(this, WebLauncherActivity::class.java)
                .setData(url)
                .addFlags(Intent.FLAG_ACTIVITY_NO_ANIMATION),
        )
        finishQuietly()
    }

    private fun finishQuietly() {
        finish()
        @Suppress("DEPRECATION")
        overridePendingTransition(0, 0)
    }

    private fun prefs() = getSharedPreferences("fitly", MODE_PRIVATE)

    private companion object {
        const val SCHEME = "fitly-health"
        const val ASKED = "hc_asked"
        const val ASKED_TWICE = "hc_asked_twice"
        const val WAITING = "waiting"
    }
}
