package app.fitly.android

import org.junit.Assert.assertEquals
import org.junit.Test
import java.time.LocalDate

/** The fragment must match what src/lib/phoneSteps.ts parses on the web side. */
class HealthStepsTest {
    @Test
    fun formatsDaysOldestFirstAndCapsSteps() {
        val out = HealthSteps.handoff(
            listOf(
                LocalDate.of(2026, 12, 16) to 8120L,
                LocalDate.of(2026, 12, 17) to 250_000L,
            ),
        )
        assertEquals("hc=ok&d=2026-12-16.8120~2026-12-17.100000", out)
    }

    @Test
    fun emptyWhenNoSteps() {
        assertEquals("hc=ok&d=", HealthSteps.handoff(emptyList()))
    }

    @Test
    fun weekFillsMissingDaysWithZero() {
        val today = LocalDate.of(2026, 12, 17)
        val out = HealthSteps.week(today, mapOf(today to 500L, LocalDate.of(2026, 12, 12) to 9000L))
        assertEquals(7, out.size)
        assertEquals(LocalDate.of(2026, 12, 11) to 0L, out.first())
        assertEquals(LocalDate.of(2026, 12, 12) to 9000L, out[1])
        assertEquals(today to 500L, out.last())
    }
}
