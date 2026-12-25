package app.fitly.android

import android.app.Activity
import android.content.Intent
import android.os.Bundle
import androidx.browser.customtabs.CustomTabsClient
import androidx.browser.customtabs.CustomTabsIntent
import androidx.core.net.toUri

/**
 * Health Connect shows this when someone asks why Fitly wants their steps: it opens the
 * privacy policy section on health data.
 *
 * The page is opened in a Custom Tab of a named browser, never with a plain https VIEW intent:
 * Fitly's own verified link filter would catch that, run the step bridge again and lose the
 * #health-connect anchor.
 */
class RationaleActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val url = "https://${BuildConfig.FITLY_HOST}/privacy#health-connect".toUri()
        val browser = CustomTabsClient.getPackageName(this, null)
        try {
            if (browser == null) throw IllegalStateException("no Custom Tabs browser")
            CustomTabsIntent.Builder().build().apply { intent.setPackage(browser) }.launchUrl(this, url)
        } catch (e: Exception) {
            // No browser with Custom Tabs: show the page in the app's own web view.
            startActivity(Intent(this, WebLauncherActivity::class.java).setData(url))
        }
        finish()
    }
}
