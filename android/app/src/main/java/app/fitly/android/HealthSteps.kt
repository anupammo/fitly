package app.fitly.android

import android.content.Context
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.request.AggregateGroupByPeriodRequest
import androidx.health.connect.client.time.TimeRangeFilter
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.Period

/**
 * Reads daily step totals from Health Connect and turns them into the hand-off the web app
 * understands (see src/lib/phoneSteps.ts): "hc=ok&d=2026-12-17.5234~2026-12-16.8120".
 * Health Connect already combines the phone's own counter with watches (Mi, Noise, boAt,
 * Samsung, Fitbit…) and removes duplicates, so one total per day is all Fitly needs.
 */
object HealthSteps {
    /** Days sent on each open. Fitly keeps 45 days; a week covers days the app was not opened. */
    const val DAYS = 7

    val PERMISSIONS = setOf(HealthPermission.getReadPermission(StepsRecord::class))

    enum class Availability { READY, UNAVAILABLE, UPDATE }

    /**
     * READY, UPDATE (on Android 9 to 13 this also means "not installed yet": the web app offers
     * "Get Health Connect" for both) or UNAVAILABLE (Android 8, or a phone or work profile that
     * cannot run Health Connect: nothing to install, steps are added by hand).
     */
    fun availability(context: Context): Availability =
        when (HealthConnectClient.getSdkStatus(context)) {
            HealthConnectClient.SDK_AVAILABLE -> Availability.READY
            HealthConnectClient.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED -> Availability.UPDATE
            else -> Availability.UNAVAILABLE
        }

    suspend fun granted(client: HealthConnectClient): Boolean =
        client.permissionController.getGrantedPermissions().containsAll(PERMISSIONS)

    /** "ok" hand-off with one total per day, oldest first, today last. */
    suspend fun read(client: HealthConnectClient, today: LocalDate = LocalDate.now()): String {
        val start = today.minusDays((DAYS - 1).toLong()).atStartOfDay()
        val end = LocalDateTime.now().coerceAtLeast(today.atStartOfDay().plusMinutes(1))
        val groups = client.aggregateGroupByPeriod(
            AggregateGroupByPeriodRequest(
                metrics = setOf(StepsRecord.COUNT_TOTAL),
                timeRangeFilter = TimeRangeFilter.between(start, end),
                timeRangeSlicer = Period.ofDays(1),
            ),
        )
        val totals = groups.mapNotNull { g -> g.result[StepsRecord.COUNT_TOTAL]?.let { g.startTime.toLocalDate() to it } }.toMap()
        return handoff(week(today, totals))
    }

    /**
     * Every day of the last week, oldest first, with 0 where Health Connect has no steps. Sending
     * the 0 matters: if steps were deleted in Health Connect, Fitly drops the old phone reading too.
     */
    fun week(today: LocalDate, totals: Map<LocalDate, Long>): List<Pair<LocalDate, Long>> =
        (DAYS - 1 downTo 0).map { back -> today.minusDays(back.toLong()).let { it to (totals[it] ?: 0L) } }

    /** The URL fragment for a list of (day, steps). Steps are capped like the web app caps them. */
    fun handoff(days: List<Pair<LocalDate, Long>>): String =
        "hc=ok&d=" + days.joinToString("~") { (day, n) -> "$day.${n.coerceIn(0L, 100_000L)}" }
}
