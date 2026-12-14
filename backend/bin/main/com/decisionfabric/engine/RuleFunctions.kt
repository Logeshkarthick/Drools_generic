package com.decisionfabric.engine

import java.math.BigDecimal
import java.time.LocalDate

object RuleFunctions {
    @JvmStatic
    fun test(data: Map<String, Any?>, field: String, dataType: String, operator: String, expected: String?): Boolean {
        val actual = readPath(data, field)
        if (operator == "EXISTS") return actual != null
        if (actual == null || expected == null) return false
        return when (dataType) {
            "NUMBER" -> compareNumbers(actual, expected, operator)
            "BOOLEAN" -> compareValues(actual.toString().toBooleanStrictOrNull(), expected.toBooleanStrictOrNull(), operator)
            "DATE" -> compareComparable(LocalDate.parse(actual.toString()), LocalDate.parse(expected), operator)
            else -> compareStrings(actual.toString(), expected, operator)
        }
    }

    @JvmStatic
    fun coerce(dataType: String, value: String): Any = when (dataType) {
        "NUMBER" -> BigDecimal(value)
        "BOOLEAN" -> value.toBooleanStrict()
        "DATE" -> LocalDate.parse(value).toString()
        else -> value
    }

    private fun readPath(data: Map<String, Any?>, path: String): Any? {
        var current: Any? = data
        for (part in path.split('.')) {
            current = (current as? Map<*, *>)?.get(part) ?: return null
        }
        return current
    }

    private fun compareNumbers(actual: Any, expected: String, operator: String): Boolean =
        compareComparable(BigDecimal(actual.toString()), BigDecimal(expected), operator)

    private fun compareStrings(actual: String, expected: String, operator: String): Boolean = when (operator) {
        "CONTAINS" -> actual.contains(expected, ignoreCase = true)
        "STARTS_WITH" -> actual.startsWith(expected, ignoreCase = true)
        "ENDS_WITH" -> actual.endsWith(expected, ignoreCase = true)
        "IN" -> expected.split(',').map { it.trim() }.any { it.equals(actual, ignoreCase = true) }
        "EQ" -> actual.equals(expected, ignoreCase = true)
        "NE" -> !actual.equals(expected, ignoreCase = true)
        else -> compareComparable(actual, expected, operator)
    }

    private fun <T : Comparable<T>> compareComparable(actual: T, expected: T, operator: String): Boolean = when (operator) {
        "EQ" -> actual == expected
        "NE" -> actual != expected
        "GT" -> actual > expected
        "GTE" -> actual >= expected
        "LT" -> actual < expected
        "LTE" -> actual <= expected
        else -> false
    }

    private fun compareValues(actual: Boolean?, expected: Boolean?, operator: String): Boolean = when (operator) {
        "EQ" -> actual == expected
        "NE" -> actual != expected
        else -> false
    }
}
