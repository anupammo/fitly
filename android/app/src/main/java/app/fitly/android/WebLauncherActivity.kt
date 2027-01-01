package app.fitly.android

import android.net.Uri
import com.google.androidbrowserhelper.trusted.LauncherActivity

/**
 * Opens the web app as a Trusted Web Activity (full screen in Chrome, or another browser that
 * supports it; a WebView if none does). The URL comes from MainActivity, with the step hand-off.
 */
class WebLauncherActivity : LauncherActivity() {
    override fun getLaunchingUrl(): Uri = intent?.data ?: super.getLaunchingUrl()
}
