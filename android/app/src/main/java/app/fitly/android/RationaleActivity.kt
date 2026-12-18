package app.fitly.android

import android.app.Activity
import android.content.Intent
import androidx.core.net.toUri
import android.os.Bundle

/**
 * Health Connect shows this when someone asks why Fitly wants their steps: it opens the
 * privacy policy section on health data.
 */
class RationaleActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        startActivity(Intent(Intent.ACTION_VIEW, ("https://${BuildConfig.FITLY_HOST}/privacy#health-connect".toUri())))
        finish()
    }
}
