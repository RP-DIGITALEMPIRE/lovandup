package com.lovandup.android.util

import java.time.Instant
import java.time.LocalDate
import java.time.ZoneOffset
import java.time.format.DateTimeFormatter
import java.util.Locale

/** Formatage homogène des dates en français pour l'application Android lov&Up. */
object DateFormatters {
    private val frenchLocale = Locale.FRENCH
    private val longFmt = DateTimeFormatter.ofPattern("d MMMM yyyy", frenchLocale)
    private val shortFmt = DateTimeFormatter.ofPattern("d MMM yyyy", frenchLocale)
    private val dayMonthFmt = DateTimeFormatter.ofPattern("d MMM", frenchLocale)

    fun todayIso(): String = LocalDate.now().toString()

    fun plusDaysIso(days: Long): String = LocalDate.now().plusDays(days).toString()

    fun formatLong(iso: String?): String {
        if (iso.isNullOrBlank()) return "-"
        return runCatching { LocalDate.parse(iso.take(10)).format(longFmt) }.getOrDefault(iso)
    }

    fun formatShort(iso: String?): String {
        if (iso.isNullOrBlank()) return "-"
        return runCatching { LocalDate.parse(iso.take(10)).format(shortFmt) }.getOrDefault(iso)
    }

    fun formatDayMonth(iso: String?): String {
        if (iso.isNullOrBlank()) return "-"
        return runCatching { LocalDate.parse(iso.take(10)).format(dayMonthFmt) }.getOrDefault(iso)
    }

    fun isoToUtcMillis(iso: String?): Long? {
        if (iso.isNullOrBlank()) return null
        return runCatching {
            LocalDate.parse(iso.take(10)).atStartOfDay(ZoneOffset.UTC).toInstant().toEpochMilli()
        }.getOrNull()
    }

    fun utcMillisToIso(millis: Long): String =
        Instant.ofEpochMilli(millis).atZone(ZoneOffset.UTC).toLocalDate().toString()
}
